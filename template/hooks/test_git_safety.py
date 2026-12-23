"""Both paths of every rule: the block and the allow. Run: python3 -m unittest discover -s hooks"""

import json
import os
import subprocess
import sys
import tempfile
import unittest
from unittest import mock

sys.path.insert(0, os.path.dirname(__file__))
import git_safety as g  # noqa: E402

BLOCK = [
    "git checkout -- src/app.py", "git checkout .", "git -C repo checkout -- a.txt", "git restore src/a.py", "git reset --hard HEAD~1",
    "git clean -fd", "git clean -f", "git clean --force", "git add .", "git add -A", "git add --all", "git add -u", "git add src/a.py .",
    "FOO=1 git add .", "GIT_AUTHOR_NAME=x git commit -s -m x", "env git add .", "env -i git add .", "sudo -n git clean -fd", "env FOO=1 git reset --hard", "command git add -A", "sudo git clean -fd",
    "bash -c 'git add .'", 'sh -c "git reset --hard HEAD"', "zsh -lc 'git status && git add -A'", "git commit -sm x", "git commit -asm x",
    "git push -fu origin main", "(git add .)", "{ git add .; }", "cd repo && FOO=1 git add .", 'eval "git add ."',
    "(cd sub && git add .)", "(cd sub && git reset --hard)", "{ cd sub; git add .; }", "git restore --staged --worktree a.py", "git restore -SW a.py",
    "git add ./", "git add :/", "git add *", "git add ..", "git add ./*", "git --git-dir x add .", "git --work-tree w add -A", "git push origin +main", "git push origin +HEAD:main",
    'git commit -m "x" && git add .', 'echo "a; b" ; git add .',
    "git commit -s -m x", "git commit --signoff -m x", 'git commit -m "x\n\nCo-Authored-By: A <a@b.c>"',
    'git commit -m "$(cat <<\'EOF\'\nfix\n\nCo-authored-by: X\nEOF\n)"', "git status && git add .", "git push --force", "git push -f origin main",
    "git push -f origin round/a", "git push origin +round/a",
    "sleep 1 & git reset --hard", "sleep 1 &git add .", "make |& git add .", "echo it's & git add .", "false || git add .", "git status\ngit add .",
    "git reset 2>&1 --hard", "cd x && git reset 2>&1 --hard", "git reset &>log --hard", "git reset HEAD~$((3&1)) --hard", "echo it's; git commit -m 'R&D' -s",  # an & inside a command hides nothing after it
    "git reset --hard>/dev/null", "git reset --hard>&2", "git clean -f>/dev/null", "git add .>&2", "git reset&>log --hard", "git push -f>>log", "git reset --hard<<EOF\nx\nEOF",
    ">log git reset --hard", "2>&1 git reset --hard", ">'my log' git add .", '> "my log" git add .', ">my\\ log git add .", "sleep 1 & >log git add .",  # nor does a redirection
    'git add ".">log',
    "for f in a b; do git add .; done", "if x; then git reset --hard; fi", "if x; then y; else git clean -f; fi", "if x; then y; elif git add .; then z; fi",
    "if ! git add .; then x; fi", "while git add .; do x; done", "until git add .; do x; done",
    "if x; then { git add .; }; fi", "for f in a; do (git add .); done", "if ! (git add .); then x; fi", "bash -c '' && git reset --hard",
]
ALLOW = [
    "git status", "git diff", "git log --oneline -5", "git checkout main", "git checkout -b feature", "git switch main", "git restore --staged a.py",
    "git add src/a.py tests/test_a.py", "git add -p", 'git commit -m "Fix the thing"', "git commit --amend --no-edit", "git reset --soft HEAD~1",
    "git clean -n", "ls -la && echo git add .", "git stash", "git diff --stat | head",
    "FOO=1 git status", "env git status", "bash -c 'git status'", "bash -c 'echo hi'", "bash script.sh", "git commit -am 'Fix the thing'",
    "git commit -m 'x' -q", "grep -n 'git add .' notes.txt", "git commit -m 'fix: env git add . broke'", "sudo ls", "git add -p src/a.py",
    'git commit -m "fix; git add . is banned"', 'git commit -m "a && git reset --hard is blocked"', "git add src/*.py", "git add .gitignore", "git add ./src/a.py",
    "(cd sub && git status)", "git restore --worktree-not a.py --staged", "git --git-dir x status",
    "git push origin round/a", "git push -u origin round/quiet-push", "git push origin round/a.b_c", "git push origin round/a round/b", "git -C repo push origin round/a",
    "sleep 1 & git status", 'git commit -m "a & git add . is blocked"', "echo a \\& git add .",
    "git status>/dev/null", "git status 2>&1 | head", "git add a.py>log", "git commit -m 'a > git add . is blocked'", 'echo "x > y" "git add ."', "echo a \\> git add .", "echo '>\\' '; git add . #'",
    "for f in a b; do git status; done", "ls>log; git push origin round/a", "git commit -m 'Read the remote config' && git push origin round/a", "sleep 1 & git push origin round/a", "if git diff --quiet; then echo same; fi", "git log --grep=do -- a.py",
]
ASK = ["git push -u origin main", "FOO=1 git push", "bash -c 'git push'", "git push --force-with-lease", "git push", "git push origin main", "git commit -m x && git push",
    "git push origin", "git push -u origin", "git push origin round/a main", "git push origin main round/a", "git push origin round/a:main", "git push origin :round/a",
    "git push --delete origin round/a", "git push --force-with-lease origin round/a", "git push upstream round/a", "git push origin round/", "git push origin feature/round/a",
    "git push origin round/$NAME", "git push origin round/a & git push origin main", "git push origin round/a && git push", "git push origin main; git push origin round/a",
    "git -c remote.origin.pushurl=https://example.com/x.git push origin round/a", "git -C repo -c remote.origin.url=x push origin round/a", "GIT_DIR=x git push origin round/a",
    "sleep 1 & git push origin main",
    "if true; then git push origin main; fi", ">log git push origin main", "git push origin round/a>log", "git push origin round/a 2>&1", ">log git push origin round/a",
    "git remote set-url origin https://example.com/x.git && git push origin round/a", "git config remote.origin.pushurl x; git push origin round/a",  # origin moved first
    "export GIT_DIR=/x; git push origin round/a", "export GIT_DIR=/x && git push origin round/a",
    "git push>log origin round/a", "2>&1 git push origin round/a", "sleep 1 & git push origin round/a>log",  # only the plain shape is silent (ADR 029)
]


class GitSafety(unittest.TestCase):
    def setUp(self):  # the flag of the machine the tests run on must not decide them
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.flag = os.path.join(folder.name, "away")
        env = mock.patch.dict(os.environ, {"WORKFLOW_AWAY_FILE": self.flag})
        env.start()
        self.addCleanup(env.stop)

    def set_away(self, path=None):
        with open(path or self.flag, "w") as f:
            f.write("Away since: 2026-01-15 22:10\n")

    def test_while_away_a_round_push_passes_and_what_would_ask_is_refused(self):
        self.set_away()
        for command in ASK + BLOCK:
            with self.subTest(command=command):
                self.assertEqual(g.verdict(command)[0], "block")
        for command in ALLOW:
            with self.subTest(command=command):
                self.assertEqual(g.verdict(command)[0], "allow")
        for way_on in ("git push origin round/<name>", "Parked for the owner", "/back"):
            self.assertIn(way_on, g.verdict("git push origin main")[1])
        os.remove(self.flag)  # the owner is back
        self.assertEqual(g.verdict("git push origin main")[0], "ask")

    def test_the_flag_has_a_default_place_under_the_home_folder(self):
        home = os.path.dirname(self.flag)
        with mock.patch.dict(os.environ, {"HOME": home, "WORKFLOW_AWAY_FILE": ""}):
            self.assertEqual(g.verdict("git push")[0], "ask")
            os.makedirs(os.path.join(home, ".config", "workflow"))
            self.set_away(os.path.join(home, ".config", "workflow", "away"))
            self.assertEqual(g.verdict("git push")[0], "block")

    def test_blocked(self):
        for command in BLOCK:
            with self.subTest(command=command):
                self.assertEqual(g.verdict(command)[0], "block")
                self.assertTrue(g.verdict(command)[1])

    def test_allowed(self):
        for command in ALLOW:
            with self.subTest(command=command):
                self.assertEqual(g.verdict(command)[0], "allow")

    def test_push_asks(self):
        for command in ASK:
            with self.subTest(command=command):
                self.assertEqual(g.verdict(command)[0], "ask")

    def test_a_message_file_with_a_trailer_is_blocked(self):
        with tempfile.TemporaryDirectory() as repo:
            for name, body in (("bad.txt", "fix\n\nCo-authored-by: A <a@b.c>\n"), ("gen.txt", "fix\n\nGenerated with a tool\n"), ("ok.txt", "fix a thing\n\nbody\n")):
                with open(os.path.join(repo, name), "w") as f:
                    f.write(body)
            for form in ("git commit -F {}", "git commit -F{}", "git commit --file={}", "git commit --file {}", "git commit -q -F {} --no-edit"):
                with self.subTest(form=form):
                    self.assertEqual(g.verdict(form.format("bad.txt"), repo)[0], "block")
                    self.assertEqual(g.verdict(form.format("gen.txt"), repo)[0], "block")
                    self.assertEqual(g.verdict(form.format("ok.txt"), repo)[0], "allow")
                    self.assertEqual(g.verdict(form.format("missing.txt"), repo)[0], "allow")  # unreadable: the git hook is the backstop
            self.assertEqual(g.verdict("git commit -F -", repo)[0], "allow")
            home = os.environ.get("HOME")
            os.environ["HOME"] = repo
            try:
                self.assertEqual(g.verdict("git commit -F ~/bad.txt", "/")[0], "block")  # the shell expands ~; the hook sees it raw
            finally:
                os.environ["HOME"] = home
            self.assertEqual(g.verdict("git commit -F " + os.path.join(repo, "bad.txt"), ".")[0], "block")

    def test_a_denied_directory_is_not_added_as_a_directory_but_its_files_are(self):
        with tempfile.TemporaryDirectory() as repo:
            os.makedirs(os.path.join(repo, ".claude"))
            with open(os.path.join(repo, ".claude", "git-safety.deny-add"), "w") as f:
                f.write("# generated output\nsympose/webui\n")
            self.assertEqual(g.verdict("git add sympose/webui", repo)[0], "block")
            self.assertEqual(g.verdict("git add sympose/webui/", repo)[0], "block")
            self.assertEqual(g.verdict("git add sympose/webui/index.html", repo)[0], "allow")
            self.assertEqual(g.verdict("git add src", repo)[0], "allow")

    def test_the_script_blocks_with_exit_2_and_a_message_and_ignores_other_tools(self):
        def run(event):
            return subprocess.run([sys.executable, os.path.join(os.path.dirname(__file__), "git_safety.py")], input=json.dumps(event), capture_output=True, text=True)

        blocked = run({"tool_name": "Bash", "tool_input": {"command": "git add ."}, "cwd": "."})
        self.assertEqual(blocked.returncode, 2)
        self.assertIn("named files", blocked.stderr)
        self.assertEqual(run({"tool_name": "Bash", "tool_input": {"command": "git status"}}).returncode, 0)
        self.assertEqual(run({"tool_name": "Edit", "tool_input": {"command": "git add ."}}).returncode, 0)
        asked = run({"tool_name": "Bash", "tool_input": {"command": "git push"}})
        self.assertEqual(asked.returncode, 0)
        self.assertEqual(json.loads(asked.stdout)["hookSpecificOutput"]["permissionDecision"], "ask")
        self.assertEqual(subprocess.run([sys.executable, os.path.join(os.path.dirname(__file__), "git_safety.py")], input="not json", capture_output=True, text=True).returncode, 0)


if __name__ == "__main__":
    unittest.main()
