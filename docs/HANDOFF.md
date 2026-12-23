# Handoff

> Rewrite at the close of every slice, under 60 lines. Volatile facts only. Committed since ADR 022 and this repository is public: no private names, no vault note names, no home paths.

Terms:

- "The vault" is the owner's Obsidian folder, a private git repository of its own; its path is in the local-only `CLAUDE.md`. "This repo" is the workflow project you are in.
- A "record" is a decision file (`docs/decisions/NNN-*.md`), cited as "ADR NNN"; a "card" is the vault note a script makes from it.
- A "gate" is one line of `scripts/gates.conf`, run by `scripts/gates`. A "slice" is one shippable step, closed by `docs/CLOSING_A_SLICE.md`. A "round" is the slices between two walks by the owner, on its own `round/...` branch. The "light close" ends a slice and the "full close" ends a round (`docs/sop/handoff.md`). A "mod" is a plugin that changes Claude Code's own interface.

## Now

- **Last active:** 2026-12-23 16:22; doing: the owner's walk. MODTEST-1 and MEASURE-1 printed what the walk expects. LIVE-1: the live hook answers "ask" to `git push --dry-run origin main`, but the command ran in the walk session, and the assistant cannot see whether the question was shown; next: the owner says whether it was, looks at the status line, reads the REVIEW-1 lines and decides on the merge.
- **Active branch:** `round/live-copy` until it is merged, then none. It holds the four criteria the owner asked for on 2026-12-23, LIVE-1, REVIEW-1, MODTEST-1 and MEASURE-1, all built and reviewed.
- **Full gates:** all of them pass, locally and in CI; the slowest takes about 18 s and they run side by side. CI runs them on each push, the mod's tests included.
- **The live copy:** the hook, the skills, the mod and the Gemini command now load from `../workflow-live`, a worktree on main (ADR 030). This round's changes to the hook, the skills and the scripts behind `/handoff` are therefore not in use until the merge and the step after it. The settings backup is `settings.json.bak-1797980209`, beside the user settings.

## Next, in order

1. The owner walks the round ("Your walk") and says whether to merge it. The merge is a merge commit; it is done when main is pushed and the branch is deleted locally and on GitHub (`CONTRIBUTING.md`, "Branching"). Do not merge before that word.
2. After the merge, move the live copy: `CONTRIBUTING.md`, "Branching", last item.
3. Bring each project from its template version to 23 when the owner next works in it: `docs/sop/adopt-the-template.md`, "Later". From version 21, update `scripts/gates` first.

## Your walk

Start in a new Claude Code session in this folder. None of these can change or send anything. Ask the assistant to run the commands.

- LIVE-1: look at the status line; expect the context size in it. Then ask for `git push --dry-run origin main`; expect a question that says to confirm the push; answer no.
- MODTEST-1: `scripts/gates mod-test`. Expect `PASS`. Then `env PATH=/usr/bin:/bin HOME=/nonexistent bash adapters/claude/ctx/run_tests.sh`, which hides the `claude` program. Expect "no claude program" and exit code 1, so a missing program fails the gate. The other half of the check, a broken line in the mod, was run on a scratch copy at the full close: 3 tests failed and it exited 1.
- MEASURE-1: ask the assistant to copy the vault's stats note for this project to the same relative path (`Projects/<project>/`, same file name) in an empty temporary folder, cut the row of `64fcfd3d` and every row after it from the copy, and run `python3 scripts/stats_line.py . <the temporary folder> --ref 64fcfd3d --dry-run`. A row that ends in dashes means the copy is in the wrong place. Expect the printed row to contain `clear-button 26 min | clear-button 4`.
- REVIEW-1, to read yourself: the lines about the hook, the gates template, the full close and the declined findings under "Decisions made". Expect each to say what was done and what the alternative was.

## Waiting on the owner

- The walk and the merge: step 1 above. Recommended: merge if the walk shows what it says. Also accept or reverse the lines under "Decisions made". Recommended: accept them all.

## Decisions made

- The full close ran `scripts/close_slice.py` from `../workflow-live`, so the vault's stats row still has the old columns. The alternative, this branch's copy, would have written an unmerged format to the vault. The new columns start at the first full close after the merge.
- MEASURE-1: a round's walk is found by comparing each commit's "Your walk" with its parent's, not with the one on main as ADR 032 words it. The alternative gave wrong numbers once main had been merged into the round; the eight past merges give the same numbers either way.
- MEASURE-1: a round is recognised by its merge subject ("Merge round/<name>", or as git and GitHub write it). The alternative, counting every merge, would list merges that are not rounds.
- MODTEST-1's open question is settled: the pinned package runs the mod's tests on the Linux runner, so ADR 031's decision 3 stays.
- The hook asks about a round push when the same command also runs `git remote` or `git config` or sets a `GIT_` variable, because each can change where the push goes. The alternative was only to write the gap down. A change made by an earlier, separate command stays unseen.
- The split test lines of the gates template stay, with a note to leave a line out until it has a test to run. The alternative, going back to running every test twice, reverses a trim the owner agreed to.
- Three copies of the full close's details went (`docs/SPEC.md` §7, the `/handoff` skill and the Gemini command); the procedure file holds them. The alternative, keeping the copies, means changing each one whenever a step changes; one already named marks that were gone.
- Declined from the over-engineering review, so all three stay as they are: a shorter form of one line in the hook (same behaviour, no gain), allowing only one branch per push (needs a change to ADR 029 and saves nothing), and shortening who does what in `docs/SPEC.md` §7 (it is the design, not a step list).

## How to pick this up cold

Never break: `CLAUDE.md`, "Never-break rules", is the full list, and `CONTRIBUTING.md` is the committed part of it (identity, trailers, branching). The ones that bite most: nothing reaches main without the owner's word; no attribution trailer, even if the tool adds one by default; stage named files only; no force-push; nothing private in this public repo; no `git checkout -- <file>`, `restore`, `reset --hard` or `clean -f` (copy a backup back instead).

```
scripts/gates --fast     # the fast gates, for each slice: one PASS or FAIL line per gate, exit 0 on pass; do not pipe it
scripts/gates            # every gate: before the owner's walk and before a merge
```

## Contents of the rest (read when the task needs it, one level down)

- Working rules: `docs/COLLABORATION_STANDARDS.md`, `docs/CODE_QUALITY_STANDARDS.md`. The process and its reasons: `docs/DEVELOPMENT_PROCESS.md`. Closing a slice: `docs/CLOSING_A_SLICE.md`. Procedures: `docs/sop/README.md`. Design: `docs/SPEC.md`. Decisions: `docs/decisions/README.md`. Traps and recipes: `docs/reference/GOTCHAS.md`
