# Handoff

> Rewrite at the close of every slice, under 60 lines. Volatile facts only. Committed since ADR 022 and this repository is public: no private names, no vault note names, no home paths.

Terms:

- "The vault" is the owner's Obsidian folder, a private git repository of its own; its path is in the local-only `CLAUDE.md`. "This repo" is the workflow project you are in.
- A "record" is a decision file (`docs/decisions/NNN-*.md`), cited as "ADR NNN"; a "card" is the vault note a script makes from it.
- A "gate" is one line of `scripts/gates.conf`, run by `scripts/gates`. A "slice" is one shippable step, closed by `docs/CLOSING_A_SLICE.md`. A "round" is the slices between two walks by the owner, on its own `round/...` branch. The "light close" ends a slice and the "full close" ends a round (`docs/sop/handoff.md`). A "mod" is a plugin that changes Claude Code's own interface.

## Now

- **Last active:** 2026-12-23 06:43; doing: nothing, slice closed: the owner approved the merge of `round/hook-redirections` on 2026-12-23; next: step 1 below.
- **Active branch:** none once `round/hook-redirections` is merged; the next work starts a new `round/<name>` from main.
- **Working on:** nothing. The last round, `round/hook-redirections`, made the git-safety hook read a git command beside a redirection and one inside an `if` or a loop. The template stays on version 23, because projects use the hook through a link.
- **Full gates:** every one passes (2026-12-23): 30 to 50 s with `vault-sync-test`, `stats-line-test` and `close-slice-test` each started beside `scripts/gates --fast`. The live hook and the live mod load from this checkout, so whatever branch it is on is the one in use.

## Next, in order

1. If `git branch -a --no-merged origin/main --list '*round/*'` still lists `round/hook-redirections`, finish its merge: a merge commit, push main, delete the branch. The owner said yes on 2026-12-23.
2. Start a new round with the four criteria below, which the owner asked for on 2026-12-23. Follow `docs/CLOSING_A_SLICE.md`, write a decision record first where one is needed, push the round's branch, do not merge (the owner walks it first), and change nothing in the workflow beyond these four. Explain in plain words: the owner does not read code.
3. Bring each project from its template version to 23 when the owner next works in it: `docs/sop/adopt-the-template.md`, "Later". From version 21, update `scripts/gates` first.

## The next round's criteria

- **LIVE-1.** The hook and the `ctx` mod that run on the owner's machine are never work in progress. A second checkout, a git worktree beside this folder, always stays on main; the hook links and the mod setting point at it; the merge procedure gets one step that updates it after each merge. It changes the owner's Claude settings: show the plan and wait for a yes. Check: switch this folder to another branch, open a new session, and the status line and the hook still work.
- **REVIEW-1.** `round/quiet-push` loosened the hook and was merged before its walk. Run both reviews of the checklist (correctness, over-engineering) on that round's whole diff, with readers who did not write it. Fix real findings in the round; decline the rest with one line each. Check: the report lists every finding, in plain words, and what was done about it. Its full close has run since. Two findings on it are open: `docs/SPEC.md` §7 names steps "marked *check*", marks that no longer exist; and the `test-rest` and `browser` lines of `template/scripts/gates.conf.template` can fail on a project that has only fast tests.
- **MODTEST-1.** A change to `adapters/claude/ctx` cannot reach main unless the mod's tests ran. CI has no `claude` program, and a check that skips itself does not count (ADR 027). Propose the smallest honest way, for example a step of the full close that fails loudly when they were not run, and build it after the owner agrees. Check: break one line of the mod so that a test fails, and show that the close refuses to go on.
- **MEASURE-1.** Propose, as a decision record for the owner to accept, the smallest addition to the stats row that uses git alone: the time from a round's first commit to its merge, and the number of commits after the handoff for the walk (a rough count of rework). Build nothing until it is accepted. Check: the record shows one example row.

## Waiting on the owner

- Whether a question appeared for LOOP-2, `if true; then git push --dry-run origin main; fi`. The hook answers "ask", but the command ran in the app. If no question appeared, the app's permission mode passes over the hook's questions, and a push to main is not confirmed there. RED-1 and LOOP-1 were blocked as expected.

## Decisions made

- The hook reads each command a third time, with its redirections taken out. The alternative was to change the two readings it had; an added reading can only make it stricter, so a push with a redirection still asks (ADR 029).
- The hook still reads the body of a heredoc as commands, so a text that quotes a forbidden command can be blocked. The alternative was to skip heredoc bodies, but some are run by a shell.
- A `case` branch, and the body of a function on the line that opens it, stay unread. The alternative needs more shell grammar than a guard against accidents earns.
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
