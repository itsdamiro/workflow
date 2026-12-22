# Handoff

> Rewrite at the close of every slice, under 60 lines. Volatile facts only. Committed since ADR 022 and this repository is public: no private names, no vault note names, no home paths.

Terms:

- "The vault" is the owner's Obsidian folder, a private git repository of its own; its path is in the local-only `CLAUDE.md`. "This repo" is the workflow project you are in.
- A "record" is a decision file (`docs/decisions/NNN-*.md`), cited as "ADR NNN"; a "card" is the vault note a script makes from it.
- A "gate" is one line of `scripts/gates.conf`, run by `scripts/gates`. A "slice" is one shippable step, closed by `docs/CLOSING_A_SLICE.md`. A "round" is the slices between two walks by the owner, on its own `round/...` branch. The "light close" ends a slice and the "full close" ends a round (`docs/sop/handoff.md`). A "mod" is a plugin that changes Claude Code's own interface.

## Now

- **Last active:** 2026-12-23 07:08; doing: nothing, slice closed: LIVE-1, MODTEST-1 and MEASURE-1 are built and reviewed; next: step 1 below.
- **Active branch:** `round/live-copy` until it is merged, then none.
- **Working on:** the round of four criteria the owner asked for on 2026-12-23: LIVE-1, REVIEW-1, MODTEST-1, MEASURE-1. All four are built.
- **Full gates:** all 19 passed on the working tree of the last slice, about 35 s with the slow ones run side by side; a few tests were added after that, and the fast tier and the stats tests passed again. CI runs all of them on each push, the mod's tests included.
- **The live copy:** the hook, the skills, the mod and the Gemini command now load from `../workflow-live`, a worktree on main (ADR 030). This round's changes to the hook, the skills and the scripts behind `/handoff` are therefore not in use until the merge and the step after it. The settings backup is `settings.json.bak-1797980209`, beside the user settings.

## Next, in order

1. When the owner asks for it, `/handoff full`, then the walk. Its two reviews still have to read this round's changes to `template/hooks/git_safety.py`: no independent reader has seen them. LIVE-1's check needs a NEW session: the status line shows the size, and `git push --dry-run origin main` brings the hook's question. The hook was run by hand through its new link and asks; nobody has seen the status line from the new folder yet. Do not merge before the walk.
2. After the merge, move the live copy: `CONTRIBUTING.md`, "Branching", last item.
3. Bring each project from its template version to 23 when the owner next works in it: `docs/sop/adopt-the-template.md`, "Later". From version 21, update `scripts/gates` first.

## Waiting on the owner

None.

## Decisions made

- MEASURE-1: a round's walk is found by comparing each commit's "Your walk" with its parent's, not with the one on main as ADR 032 words it. The alternative gave wrong numbers once main had been merged into the round; the eight past merges give the same numbers either way.
- MEASURE-1: a round is recognised by its merge subject ("Merge round/<name>", or as git and GitHub write it). The alternative, counting every merge, would list merges that are not rounds.
- MODTEST-1: the script that finds `claude` has its own fast test with stand-in programs. The alternative, relying on the gate itself, would not show a missing program being reported.
- MODTEST-1's open question is settled: the pinned package runs the mod's tests on the Linux runner, so ADR 031's decision 3 stays.
- The hook asks about a round push when the same command also runs `git remote` or `git config` or sets a `GIT_` variable, because each can change where the push goes. The alternative was only to write the gap down. A change made by an earlier, separate command stays unseen.
- The split test lines of the gates template stay, with a note to leave a line out until it has a test to run. The alternative, going back to running every test twice, reverses a trim the owner agreed to.
- Three copies of the full close's details went (`docs/SPEC.md` §7, the `/handoff` skill and the Gemini command); the procedure file holds them.
- Declined from the earlier over-engineering review: a shorter form of one line in the hook, allowing only one branch per push (needs a change to ADR 029), and shortening who does what in `docs/SPEC.md` §7 (it is the design, not a step list).
- LOOP-2 is settled: the owner saw the hook's question in the app and approved it, so a push to main inside an `if` is confirmed there.

## How to pick this up cold

Never break: `CLAUDE.md`, "Never-break rules", is the full list, and `CONTRIBUTING.md` is the committed part of it (identity, trailers, branching). The ones that bite most: nothing reaches main without the owner's word; no attribution trailer, even if the tool adds one by default; stage named files only; no force-push; nothing private in this public repo; no `git checkout -- <file>`, `restore`, `reset --hard` or `clean -f` (copy a backup back instead).

```
scripts/gates --fast     # the fast gates, for each slice: one PASS or FAIL line per gate, exit 0 on pass; do not pipe it
scripts/gates            # every gate: before the owner's walk and before a merge
scripts/gates mod-test   # the mod's tests alone; needs the `claude` program and finds the desktop app's copy by itself
```

## Contents of the rest (read when the task needs it, one level down)

- Working rules: `docs/COLLABORATION_STANDARDS.md`, `docs/CODE_QUALITY_STANDARDS.md`. The process and its reasons: `docs/DEVELOPMENT_PROCESS.md`
- Closing a slice: `docs/CLOSING_A_SLICE.md`. Procedures: `docs/sop/README.md`. Design: `docs/SPEC.md`. Decisions: `docs/decisions/README.md`. Traps and recipes: `docs/reference/GOTCHAS.md`
