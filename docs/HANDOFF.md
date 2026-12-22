# Handoff

> Rewrite at the close of every slice, under 60 lines. Volatile facts only. Committed since ADR 022 and this repository is public: no private names, no vault note names, no home paths.

Terms:

- "The vault" is the owner's Obsidian folder, a private git repository of its own; its path is in the local-only `CLAUDE.md`. "This repo" is the workflow project you are in.
- A "record" is a decision file (`docs/decisions/NNN-*.md`), cited as "ADR NNN"; a "card" is the vault note a script makes from it.
- A "gate" is one line of `scripts/gates.conf`, run by `scripts/gates`. A "slice" is one shippable step, closed by `docs/CLOSING_A_SLICE.md`. A "round" is the slices between two walks by the owner, on its own `round/...` branch. The "light close" ends a slice and the "full close" ends a round (`docs/sop/handoff.md`). A "mod" is a plugin that changes Claude Code's own interface.

## Now

- **Last active:** 2026-12-23 06:52; doing: nothing, slice closed: REVIEW-1 is done, and three proposals wait for the owner; next: step 1 below.
- **Active branch:** `round/live-copy` until it is merged, then none.
- **Working on:** the round of four criteria the owner asked for on 2026-12-23: LIVE-1, REVIEW-1, MODTEST-1, MEASURE-1. No setting on the machine has changed, and nothing of the three proposals is built.
- **Full gates:** last run in full before this round (2026-12-23, 30 to 50 s with the three slow gates run side by side). This slice ran the fast tier only. The live hook and the live mod still load from this checkout, so this branch's hook is the one in use.

## Next, in order

1. Get the owner's answers under "Waiting on the owner", then build each yes as its own slice, in the order LIVE-1, MODTEST-1, MEASURE-1. The steps and the Check of each are in ADR 030, 031 and 032. Mark a record accepted, with the date, once the owner says so.
2. When the owner asks for it, `/handoff full`, then the walk. Its two reviews still have to read this round's own changes to `template/hooks/git_safety.py`: no independent reader has seen them. Do not merge before the walk.
3. Bring each project from its template version to 23 when the owner next works in it: `docs/sop/adopt-the-template.md`, "Later". From version 21, update `scripts/gates` first.

## Waiting on the owner

- LIVE-1 (ADR 030): a yes to create the second checkout, move the links to it and change the mod setting. Recommendation: yes.
- MODTEST-1 (ADR 031): a yes to install the `claude` program in CI, a new dependency there. Recommendation: yes; if it does not run on the CI machine, fall back to a step of the full close.
- MEASURE-1 (ADR 032): accept the two new columns, or not. Recommendation: yes.
- A one-line pointer to ADR 029 at the top of ADR 005 and ADR 022, which still say that every push asks. They are accepted records. Recommendation: yes.

## Decisions made

- The hook now asks about a round push when the same command also runs `git remote` or `git config` or sets a `GIT_` variable, because each can change where the push goes. The alternative was only to write the gap down. A change made by an earlier, separate command stays unseen.
- The split test lines of the gates template stay, with a note to leave a line out until it has a test to run. The alternative, going back to running every test twice, reverses a trim the owner agreed to.
- Three copies of the full close's details went (`docs/SPEC.md` §7, the `/handoff` skill and the Gemini command); the procedure file holds them.
- Declined from the over-engineering review: a shorter form of one line in the hook (same behaviour, no gain), allowing only one branch per push (needs a change to ADR 029 and saves nothing), and shortening who does what in `docs/SPEC.md` §7 (it is the design, not a step list).
- LOOP-2 is settled: the owner saw the hook's question in the app and approved it, so a push to main inside an `if` is confirmed there.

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
