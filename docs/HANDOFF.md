# Handoff

> Rewrite at the close of every slice, under 60 lines. Volatile facts only. Committed since ADR 022 and this repository is public: no private names, no vault note names, no home paths.

Terms:

- "The vault" is the owner's Obsidian folder, a private git repository of its own; its path is in the local-only `CLAUDE.md`. "This repo" is the workflow project you are in.
- A "record" is a decision file (`docs/decisions/NNN-*.md`), cited as "ADR NNN"; a "card" is the vault note a script makes from it.
- A "gate" is one line of `scripts/gates.conf`, run by `scripts/gates`. A "slice" is one shippable step, closed by `docs/CLOSING_A_SLICE.md`. A "round" is the slices between two walks by the owner, on its own `round/...` branch. The "light close" ends a slice and the "full close" ends a round (`docs/sop/handoff.md`). A "mod" is a plugin that changes Claude Code's own interface.

## Now

- **Last active:** 2026-12-23 05:52; doing: nothing, slice closed: the full close of `round/quiet-push` and `round/hook-ampersand` is done (its stats row and cards are committed in the vault), and the fix it led to is on `round/hook-redirections`; next: step 1 below.
- **Active branch:** `round/hook-redirections` until it is merged, then none; the next work starts a new `round/<name>` from main.
- **Working on:** nothing. `round/hook-redirections` holds one slice. The git-safety hook now also reads a git command that has a redirection in front of it or touching one of its words, and one inside an `if` or a loop. The template stays on version 23, because projects use the hook through a link.
- **Full gates:** every one passes (2026-12-23): 30 to 50 s with `vault-sync-test`, `stats-line-test` and `close-slice-test` each started beside `scripts/gates --fast`. The live hook and the live mod load from this checkout, so whatever branch it is on is the one in use.

## Next, in order

1. The owner tries the list below and says whether to merge `round/hook-redirections`. On a yes: a merge commit to main, push main, delete the branch. Done when `git branch -a --no-merged origin/main --list '*round/*'` lists nothing. The branch gets its stats row at the next full close, which reads everything since the last row.
2. Bring each project from its template version to 23 when the owner next works in it: `docs/sop/adopt-the-template.md`, "Later". From version 21, update `scripts/gates` first.

## Your walk

Ask the assistant, in a session in this repo, to run the command of each RED, LOOP and AMP line. None of those can change or send anything.

- RED-1: `git -C /nonexistent reset --hard>/dev/null`. Expect it to be blocked with "discards uncommitted work". Before this round it ran.
- LOOP-1: `for f in a; do git -C /nonexistent reset --hard; done`. Expect the same block. Before this round it ran.
- LOOP-2: `if true; then git push --dry-run origin main; fi`. Expect a question that says to confirm the push; answer no. Before this round it ran without one.
- AMP-1, on main already: `true & git push --dry-run origin main`. Expect the same question; answer no.
- AMP-2, on main already: `true & git -C /nonexistent reset --hard`. Expect the block.
- PUSH-1, on main already, nothing to run: the next time the assistant pushes a round's branch as part of a slice, the push (`git push -u origin round/<name>`) brings no question from the git-safety hook; Claude Code's own permission settings may still ask.
- PTR-1, on main already, to read yourself: open ADR 005 and ADR 021. Expect a line under the title that links to ADR 022 and 023.

## Waiting on the owner

- The merge of `round/hook-redirections`. Recommendation: yes, once RED-1 and LOOP-1 are blocked and LOOP-2 asks.

## Decisions made

- The hook reads each command a third time, with its redirections taken out. The alternative was to take them out of the two readings it already had; an added reading can only make the hook stricter, so a push with a redirection still asks, as ADR 029 says.
- The hook still reads the body of a heredoc as commands, now also a line that starts with `if` or a loop word, and the words after a `>` quote mark and the word that follows it, so a text that quotes a forbidden command can be blocked. The alternative was to skip heredoc bodies, but some are run by a shell; `docs/reference/GOTCHAS.md` says how to write such a text.
- A `case` branch, and the body of a function on the line that opens it, stay unread; the hook's header and `docs/reference/GOTCHAS.md` say so. The alternative was to read them too, which needs more shell grammar than a guard against accidents earns.
- The fix has no decision record, because it closes a gap in a rule that already stands. The alternative was an ADR 030.

## How to pick this up cold

Never break: `CLAUDE.md`, "Never-break rules", is the full list, and `CONTRIBUTING.md` is the committed part of it (identity, trailers, branching). The ones that bite most: nothing reaches main without the owner's word; no attribution trailer, even if the tool adds one by default; stage named files only; no force-push; nothing private in this public repo; no `git checkout -- <file>`, `restore`, `reset --hard` or `clean -f` (copy a backup back instead).

```
scripts/gates --fast     # the fast gates, for each slice: one PASS or FAIL line per gate, exit 0 on pass; do not pipe it
scripts/gates            # every gate: before the owner's walk and before a merge
claude plugin test adapters/claude/ctx   # the mod's tests, by hand; if `claude` is not found, see docs/reference/GOTCHAS.md, "Validate and test a mod"
```

## Contents of the rest (read when the task needs it, one level down)

- Working rules: `docs/COLLABORATION_STANDARDS.md`, `docs/CODE_QUALITY_STANDARDS.md`. The process and its reasons: `docs/DEVELOPMENT_PROCESS.md`
- Closing a slice: `docs/CLOSING_A_SLICE.md`. Procedures: `docs/sop/README.md`. Design: `docs/SPEC.md`. Decisions: `docs/decisions/README.md`. Traps and recipes: `docs/reference/GOTCHAS.md`
