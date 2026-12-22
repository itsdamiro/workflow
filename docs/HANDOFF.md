# Handoff

> Rewrite at the close of every slice, under 60 lines. Volatile facts only. Committed since ADR 022 and this repository is public: no private names, no vault note names, no home paths.

Terms:

- "The vault" is the owner's Obsidian folder, a private git repository of its own; its path is in the local-only `CLAUDE.md`. "This repo" is the workflow project you are in.
- A "record" is a decision file (`docs/decisions/NNN-*.md`), cited as "ADR NNN"; a "card" is the vault note a script makes from it.
- A "gate" is one line of `scripts/gates.conf`, run by `scripts/gates`. A "slice" is one shippable step, closed by `docs/CLOSING_A_SLICE.md`. A "round" is the slices between two walks by the owner, on its own `round/...` branch. The "light close" ends a slice and the "full close" ends a round (`docs/sop/handoff.md`). A "mod" is a plugin that changes Claude Code's own interface.

## Now

- **Last active:** 2026-12-23 04:41; doing: nothing, the button (ADR 028) is built and tested, not yet reviewed or pressed in the app; next: step 1 below.
- **Active branch:** `round/clear-button` until it is merged, then none.
- **Working on:** the **Clear and continue** button of the `ctx` mod, `adapters/claude/ctx` (ADR 028), and two fixes from the review of template version 22: `template/adopt.sh` and `docs/sop/handoff-full.md`. Done when the owner has pressed the button in the desktop app (BTN-1), the review is done, and the round is merged.
- **Full gates:** 45 to 70 s in one run, about 30 s with the three slow ones side by side; `close-slice-test` and `vault-sync-test` are the slowest (2026-12-23). CI has not run on this branch until its first push. The live mod loads from this checkout, so keep it on this branch while the button is tried. A session opened before the button was built may not show it.

## Next, in order

1. Run both reviews of `docs/CLOSING_A_SLICE.md`, step 5, on `git diff origin/main...HEAD`: no fresh reviewer has read the button's code. Done when each finding is fixed or declined, `scripts/gates` and the mod's tests pass, the light close is pushed and CI is green. The button should then appear in that session.
2. The owner does "Your walk" and merges, or says what to change.
3. After that merge, finish the full close that stopped on 2026-12-23, on a new branch (`docs/sop/handoff-full.md`, "If the round is already merged"). The cards of ADR 021, 022, 023 and 027 are written in the vault but not committed there, because the vault lint found errors in notes the owner wrote. Once the owner has settled those, type `/handoff full` again.
4. Bring each project from version 21 to 22 when the owner next works in it: `docs/sop/adopt-the-template.md`, "From version 21 to 22". Update `scripts/gates` first.

## Your walk

1. Open a new session in this folder → no button above the prompt. (BTN-3)
2. Ask it to rewrite the "Last active" line of `docs/HANDOFF.md` and commit → "The handoff is committed." and **Clear and continue** appear above the prompt. (BTN-1)
3. Create an empty file in the folder, then press the button → a message says it was not cleared, and the conversation is still there. Delete the file. (BTN-2)
4. Send any short message, so that the button comes back, and press it → the conversation empties and the assistant reads the handoff, and no button is left. (BTN-1, BTN-3)

## Waiting on the owner

- ADR 028 is `proposed`: accept or change it after the walk. Recommendation: accept if the walk passes.
- The vault lint's errors: which notes to fix, and whether the assistant may do it (`python3 scripts/vault_lint.py <vault-path>` lists them). Recommendation: let the assistant add the missing fields and show the changes first.
- Whether the git-safety hook should let a plain push to a `round/...` branch through without a prompt. Recommendation: yes, for a push that names such a branch as its destination, as its own slice with tests; it loosens a safety hook, so it was left alone.
- Whether ADR 005 and ADR 021 get a one-line amendment pointing at ADR 022 and 023, which replace their wording on commit, push and the two closes. Recommendation: yes.
- Whether to trim repeated prose, from the over-engineering review of version 22: the steps of the full close are listed again in `docs/SPEC.md` §7 and both READMEs, the vault-path lookup is in both `/handoff` adapters and `docs/sop/handoff-gemini.md`, and `template/scripts/gates.conf.template` runs the unit and smoke tests twice in a full run. Recommendation: yes, as one small slice.

## Decisions made

- In ADR 028: the button needs a handoff committed during the session, where ADR 027 proposed any committed handoff; it shows at any size, where the alternative was only from the yellow limit.
- `adopt.sh` leaves a project's version number alone while its `scripts/gates` does not know `--fast`; the alternative was a note only. A full close after the merge reads the diff since the last full close and commits on a new branch; the alternative was to forbid it.

## How to pick this up cold

Never break: `CLAUDE.md`, "Never-break rules", is the full list, and `CONTRIBUTING.md` is its committed half. The ones that bite most: nothing reaches main without the owner's word; no attribution trailer, even if the tool adds one by default; stage named files only; nothing private in this public repo; no `git checkout -- <file>`, `restore`, `reset --hard` or `clean -f` (copy a backup back instead).

```
scripts/gates --fast     # the fast gates, for each slice: one PASS or FAIL line per gate, exit 0 on pass; do not pipe it
scripts/gates            # every gate: before the owner's walk and before a merge
claude plugin test adapters/claude/ctx   # the mod's tests, by hand; if `claude` is not found, see docs/reference/GOTCHAS.md, "Validate and test a mod"
```

## Contents of the rest (read when the task needs it, one level down)

- Working rules: `docs/COLLABORATION_STANDARDS.md`, `docs/CODE_QUALITY_STANDARDS.md`. The process and its reasons: `docs/DEVELOPMENT_PROCESS.md`
- Closing a slice: `docs/CLOSING_A_SLICE.md`. Procedures: `docs/sop/README.md`. Design: `docs/SPEC.md`. Decisions: `docs/decisions/README.md`. Traps and recipes: `docs/reference/GOTCHAS.md`
