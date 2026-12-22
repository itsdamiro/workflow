# Handoff

> Rewrite at the close of every slice, under 60 lines. Volatile facts only. Committed since ADR 022 and this repository is public: no private names, no vault note names, no home paths.

Terms:

- "The vault" is the owner's Obsidian folder, a private git repository of its own; its path is in the local-only `CLAUDE.md`. "This repo" is the workflow project you are in.
- A "record" is a decision file (`docs/decisions/NNN-*.md`), cited as "ADR NNN"; a "card" is the vault note a script makes from it.
- A "gate" is one line of `scripts/gates.conf`, run by `scripts/gates`. A "slice" is one shippable step, closed by `docs/CLOSING_A_SLICE.md`. A "round" is the slices between two walks by the owner, on its own `round/...` branch.

## Now

- **Last active:** 2026-12-23 01:50; doing: nothing, slice closed; next: the owner's word on the push.
- **Active branch:** `round/tiered-gates` until it is merged, then none.
- **Working on:** template version 22: ADR 022 (tiered gates, a branch per round) and ADR 023 (light and full close, heartbeat, worktrees, criteria, walk list), with `docs/DEVELOPMENT_PROCESS.md`.
- **Done when:** the owner has walked it, and the branch is pushed, green in CI and merged to main.
- **Full gates:** about 45 s in one run, about 20 s with the three slow ones side by side; `vault-sync-test` is the slowest at 20 s (2026-12-23). CI has not run on this branch yet.

## Next, in order

1. On the owner's word: `git push -u origin round/tiered-gates`, and check that the CI run is green.
2. The owner types `/handoff full`, walks the list below and merges with a merge commit. The vault gets the cards of ADR 022 and 023 at the first full close after that merge.
3. Bring each project from version 21 to 22 when the owner next works in it: `docs/sop/adopt-the-template.md`. Otherwise this project is in maintenance.

## Your walk

1. Read `docs/DEVELOPMENT_PROCESS.md` from the top → every step has a short "Why", and nothing in it surprises you. (022, 023)
2. Run `scripts/gates --fast` → 14 gates pass in a few seconds; then `scripts/gates nosuch` → it says no gate has that name and does not pass. (022)
3. Open `docs/sop/handoff.md`, then step 1 of `docs/CLOSING_A_SLICE.md` → the light close fits on one screen, and the five lines on criteria say what you meant. (023)
4. Run `template/adopt.sh <a project on 21> --check` → it lists what differs, and says what to do about the gates and the handoff; it changes nothing. (022)
5. Open `template/docs/HANDOFF.template.md` → the heartbeat, "Next round" and "Your walk" are where you would look for them. (023)

## Waiting on the owner

- The push of `round/tiered-gates`, then the walk and the merge. Recommendation: push, and merge once CI is green.
- Whether the git-safety hook should let a push to a `round/...` branch through without a prompt. It asks on every push today, which stops an unattended slice at its last step. Recommendation: yes, for `round/...` only, as its own slice with tests; it loosens a safety hook, so it was left alone.
- Whether ADR 005 and ADR 021 get a one-line amendment pointing at ADR 022 and 023, which replace their wording on commit, push and the two closes. Changing accepted records needs a yes. Recommendation: yes.

## Decisions made

- In ADR 022, to accept or reverse: a tier is written after the gate's name; a green CI run of the exact commit counts as the full gates; a name not in the gate list exits 2; the vault's path lives in the contents page.
- In ADR 023: only the owner starts the full close; the vault lags one round; the full steps are a separate file, so a slice does not read them.
- This repository follows its own template: its handoff is committed, and CONTRIBUTING says a branch per round where it said straight to main. The alternative was an exception. The slice checklist's step 4 gained the looking pass.

## How to pick this up cold

Never break: `CLAUDE.md`, "Never-break rules", is the full list, and `CONTRIBUTING.md` is its committed half. The ones that bite most: nothing reaches main without the owner's word; no attribution trailer, even if the tool adds one by default; stage named files only; nothing private in this public repo; no `git checkout -- <file>`, `restore`, `reset --hard` or `clean -f` (copy a backup back instead).

```
scripts/gates --fast     # the fast gates, for each slice: one PASS or FAIL line per gate, exit 0 on pass; do not pipe it
scripts/gates            # every gate: before the owner's walk and before a merge
git status -sb           # whether anything is uncommitted or unpushed
```

## Contents of the rest (read when the task needs it, one level down)

- Working rules: `docs/COLLABORATION_STANDARDS.md`, `docs/CODE_QUALITY_STANDARDS.md`. The process and its reasons: `docs/DEVELOPMENT_PROCESS.md`
- Closing a slice: `docs/CLOSING_A_SLICE.md`. Procedures: `docs/sop/README.md`
- Design: `docs/SPEC.md`. Decisions: `docs/decisions/README.md`. Traps and recipes: `docs/reference/GOTCHAS.md`
