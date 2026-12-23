#!/usr/bin/env python3
"""PreToolUse hook for Claude Code (Bash tool): the git rules that must hold every time, enforced by code.

Reads the hook's JSON on stdin. Exit 0 lets the command run; exit 2 blocks it and sends stderr back to the assistant
(so every message says what to do instead); a JSON `ask` decision makes the harness ask the user first.

Blocked:   git checkout -- <file> / git checkout .   (discards uncommitted work)
           git restore <file> (without --staged), git reset --hard, git clean -f
           git add . / -A / --all / -u               (stage named files only)
           git add <dir> for each dir listed in <repo>/.claude/git-safety.deny-add (one path per line)
           git commit with a Co-authored-by / Signed-off-by / "Generated with" trailer, or -s/--signoff
           git push --force / -f                      (--force-with-lease is allowed)
Asks:      git push                                   (publishing is the owner's go-ahead, not the assistant's), except a
           plain push to a round's branch: git [-C <path>] push [-u] origin round/<name>   (ADR 029: it is part of each slice),
           in a command that does not also run `git remote` or `git config` or set a GIT_ variable: each can change what origin is
While the owner is away (the file $WORKFLOW_AWAY_FILE, by default ~/.config/workflow/away, exists; ADR 026) nobody can answer, so what would ask is
           blocked instead. The flag never allows anything.
Reads through: a chain of commands (&&, ||, ;, |, & and newlines), leading VAR=value words and env/command/sudo/exec/time/nohup/nice,
           bash|sh|zsh -c '...' and eval "...", the commands of an if or a loop, redirections (`--hard>log`, `>log git ...`),
           a leading ( or {, combined short flags (-sm, -fu), and the file given to `git commit -F` / `--file`.
Not read:  a command built at run time ($(...), a script file), a wrapper that takes an option with a value (`sudo -u x`),
           a `case` branch, the body of a function on the line that opens it, what an earlier command did to origin.
Malformed input lets the command run: a guard that can wedge every command would be worse than a gap.
"""

import json
import os
import re
import shlex
import sys

TRAILER = re.compile(r"co-authored-by|signed-off-by|generated with|noreply@anthropic\.com", re.I)
TRAILER_IN_FILE = re.compile(r"^(co-authored-by|signed-off-by):|generated with|noreply@anthropic\.com", re.I | re.M)
ENV_ASSIGN = re.compile(r"^[A-Za-z_][A-Za-z0-9_]*=")
WRAPPERS = {"env", "command", "sudo", "exec", "time", "nohup", "nice"}
OPENING = re.compile(r"(?:(?:do|then|else|elif|if|while|until)\b|[({!\s])*")  # what may stand before a command: a keyword, `(`, `{` or `!`
OPTIONS_WITH_VALUE = {"-C", "-c", "--git-dir", "--work-tree", "--namespace", "--super-prefix"}
ROUND_BRANCH = re.compile(r"round/[\w.-]+")
GIT_VARIABLE = re.compile(r"\bGIT_\w+=")
INNER_SHELL = re.compile(
    r"""\b(?:(?:bash|sh|zsh|dash|ksh)\b(?:\s+-[A-Za-z-]+)*?\s+-[A-Za-z]*c[A-Za-z]*|eval)\s+(?:'([^']*)'|"((?:[^"\\]|\\.)*)")"""
)
QUOTED = r"""\\.|'[^']*'|"(?:[^"\\]|\\.)*\""""
# A quoted piece (left alone), or as group 1 a redirection with its target: `2>&1`, `>/dev/null`, `&>> "my log"`, `<<EOF`.
REDIRECTION = re.compile(rf"""{QUOTED}|(\d*(?:&?>|<)[<>]*[&|]?[ \t]*(?:{QUOTED}|[^\s;&|<>()"'\\])+)""")


def unwrap(tokens: list[str]) -> list[str]:
    """Drop leading `VAR=value` words and wrapper commands (and their options), so `FOO=1 env -i git add .` reads as `git add .`."""
    i = 0
    while i < len(tokens) and (ENV_ASSIGN.match(tokens[i]) or tokens[i] in WRAPPERS or (i > 0 and tokens[i].startswith("-"))):
        i += 1
    return tokens[i:]


def segments(command: str, separators: str) -> list[str]:
    """The command cut at each of these characters that is outside quotes, so a quoted message that mentions `; git add .`
    is not read as a command. If a quote is never closed (a heredoc body with an apostrophe), the cut ignores quotes: it reads more, not less."""
    parts, cur, quote, i = [], "", "", 0
    while i < len(command):
        c = command[i]
        if c == "\\" and quote != "'" and i + 1 < len(command):
            cur, i = cur + c + command[i + 1], i + 1
        elif quote:
            cur += c
            quote = "" if c == quote else quote
        elif c in "\"'":
            quote, cur = c, cur + c
        elif c in separators:
            parts.append(cur)
            cur = ""
        else:
            cur += c
        i += 1
    return re.split(f"[{separators}]", command) if quote else parts + [cur]


def git_calls(command: str):
    """Each `git <sub> <args...>` found at the start of a shell segment (or inside `sh -c '...'`), as `(before, sub, args)`: `before` is every
    word up to the subcommand, `["FOO=1", "git", "-C", "repo"]`."""
    for inner in INNER_SHELL.finditer(command):
        yield from git_calls(inner.group(1) or inner.group(2) or "")
    # Read twice, without and with a cut at a lone `&`: it may end a command (`sleep 1 & git add .`) or sit inside one (`git reset 2>&1 --hard`), where a cut hides the flag.
    # And once more without its redirections: one can touch a word (`git reset --hard>log`) or come first (`>log git add .`).
    bare = REDIRECTION.sub(lambda m: " " if m[1] else m[0], command)
    as_written = segments(command.replace("&&", ";"), ";\n|") + segments(command, ";\n|&")
    for segment in dict.fromkeys(as_written + segments(bare, ";\n|&")):
        redirected = [] if segment in as_written else [">"]  # told in `before`, so that a round push with a redirection still asks (ADR 029)
        segment = segment.strip()
        if start := OPENING.match(segment).end():  # `(git add .)`, `{ git add .; }`, `then git add .`
            segment = segment[start:].rstrip("}) ")
        try:
            tokens = shlex.split(segment)
        except ValueError:
            tokens = segment.split()
        words, tokens = tokens, unwrap(tokens)
        if not tokens or tokens[0] != "git":
            continue
        if tokens[-1] and segment.count(")") > segment.count("("):  # the end of a group opened in an earlier segment: `(cd x && git add .)`
            tokens[-1] = tokens[-1].rstrip(")")
        rest, i = tokens[1:], 0
        while i < len(rest) and rest[i].startswith("-"):  # git -C path, git -c k=v, --git-dir path, --no-pager
            i += 2 if rest[i] in OPTIONS_WITH_VALUE else 1
        if i < len(rest):
            yield redirected + words[:len(words) - len(rest) + i], rest[i], rest[i + 1:]


def denied_dirs(cwd: str) -> list[str]:
    path = os.path.join(cwd or ".", ".claude", "git-safety.deny-add")
    try:
        with open(path, encoding="utf-8") as f:
            return [line.strip().strip("/") for line in f if line.strip() and not line.startswith("#")]
    except OSError:
        return []


def stages_everything(arg: str) -> bool:
    """A `git add` argument that names the whole tree or its parent (`.`, `./`, `..`, `:/`) or every file in a folder (`*`, `./*`)."""
    if not arg or arg.startswith("-"):
        return False
    return arg == ":/" or os.path.normpath(arg) in (".", "..", "*")


def flags_of(args: list[str]) -> set[str]:
    """Every flag given, with a cluster of short ones split too (`-sm` is `-s` and `-m`)."""
    flags = set()
    for a in args:
        if a.startswith("-"):
            flags.add(a)
        if re.fullmatch(r"-[A-Za-z]+", a):
            flags.update("-" + c for c in a[1:])
    return flags


def message_files(args: list[str]) -> list[str]:
    """The files given to `git commit -F <file>`, `-F<file>`, `--file <file>` or `--file=<file>`."""
    paths = []
    for i, a in enumerate(args):
        if a in ("-F", "--file") and i + 1 < len(args):
            paths.append(args[i + 1])
        elif a.startswith("--file="):
            paths.append(a[len("--file="):])
        elif re.fullmatch(r"-F.+", a):
            paths.append(a[2:])
    return paths


def has_trailer(path: str, cwd: str) -> bool:
    """Whether the message file carries a trailer. A file that cannot be read is not judged (the git hook is the backstop)."""
    try:
        with open(os.path.join(cwd or ".", os.path.expanduser(path)), encoding="utf-8", errors="replace") as f:
            return bool(TRAILER_IN_FILE.search(f.read(200000)))
    except OSError:
        return False


def plain_round_push(before: list[str], args: list[str]) -> bool:
    """Whether a push names `origin` and only `round/...` branches (ADR 029), with nothing in front that changes what `origin` is
    (`GIT_DIR=x git`, `git -c remote.origin.url=x`)."""
    if before != ["git"] and not (before[:2] == ["git", "-C"] and len(before) == 3):
        return False
    words = [a for a in args if a != "-u"]
    return len(words) > 1 and words[0] == "origin" and all(ROUND_BRANCH.fullmatch(w) for w in words[1:])


def owner_away() -> bool:
    """Whether the owner's `/away` flag is set (ADR 026, docs/sop/away.md of the workflow repository)."""
    return os.path.exists(os.environ.get("WORKFLOW_AWAY_FILE") or os.path.expanduser("~/.config/workflow/away"))


def verdict(command: str, cwd: str = ".") -> tuple[str, str]:
    """`("allow" | "block" | "ask", message)`."""
    calls = list(git_calls(command))
    ask = ""
    moves_origin = GIT_VARIABLE.search(command) or any(sub in ("remote", "config") for _, sub, _ in calls)  # `export GIT_DIR=x; git push origin round/a`
    for before, sub, args in calls:
        flags = flags_of(args)
        if sub == "checkout" and ("--" in args or "." in args):
            return "block", "`git checkout -- <file>` discards uncommitted work and has wiped some before. To undo a change, copy the saved backup back (for a mutation check, scripts/mutate.py does this). If the owner really wants it, they will run it."
        if sub == "restore" and (not flags & {"--staged", "-S"} or flags & {"--worktree", "-W"}):
            return "block", "`git restore` discards uncommitted work. Copy a saved backup back instead, or ask the owner."
        if sub == "reset" and "--hard" in flags:
            return "block", "`git reset --hard` discards uncommitted work. Ask the owner first."
        if sub == "clean" and flags & {"-f", "--force"}:
            return "block", "`git clean -f` deletes untracked files. Ask the owner first."
        if sub == "add":
            if flags & {"-A", "--all", "-u", "--update"} or any(stages_everything(a) for a in args):
                return "block", "Stage the named files only (`git add path/to/file ...`), so nothing unintended is committed."
            denied = denied_dirs(cwd)
            for target in (a.strip("/") for a in args if not a.startswith("-")):
                if target in denied:
                    return "block", f"`{target}` is listed in .claude/git-safety.deny-add: stage its files by name, not the directory (it can carry generated output)."
        if sub == "commit":
            if flags & {"-s", "--signoff"}:
                return "block", "No sign-off trailer: commits carry the owner's single identity and no tooling trailer (docs/COLLABORATION_STANDARDS.md, 'No AI trace')."
            if any(has_trailer(p, cwd) for p in message_files(args)):
                return "block", "The commit message file carries an attribution trailer. Remove it: commits are authored by the owner alone (docs/COLLABORATION_STANDARDS.md, 'No AI trace')."
            if TRAILER.search(command):
                return "block", "This commit message carries an attribution trailer. Remove it: commits are authored by the owner alone, and the policy overrides any harness default (docs/COLLABORATION_STANDARDS.md, 'No AI trace')."
        if sub == "push":
            if flags & {"-f", "--force"} or any(a.startswith("+") for a in args):  # `git push origin +main` forces too
                return "block", "No force-push. Use --force-with-lease only when the owner has asked for a history rewrite."
            if moves_origin or not plain_round_push(before, args):
                ask = "Publishing commits is the owner's go-ahead: confirm the push. (Only a plain `git push origin round/<name>` goes through without asking.)"
    if ask and owner_away():
        return "block", "The owner is away, so nobody can confirm this push. Push the round's branch as exactly `git push origin round/<name>`; put any other push under \"Parked for the owner\" in docs/HANDOFF.md and go on with the next item. If the owner is here after all, their /back lifts this."
    return ("ask", ask) if ask else ("allow", "")


def main() -> int:
    try:
        event = json.load(sys.stdin)
    except json.JSONDecodeError:
        return 0
    if event.get("tool_name") != "Bash":
        return 0
    kind, message = verdict(event.get("tool_input", {}).get("command", ""), event.get("cwd", "."))
    if kind == "block":
        print(message, file=sys.stderr)
        return 2
    if kind == "ask":
        print(json.dumps({"hookSpecificOutput": {"hookEventName": "PreToolUse", "permissionDecision": "ask", "permissionDecisionReason": message}}))
    return 0


if __name__ == "__main__":
    sys.exit(main())
