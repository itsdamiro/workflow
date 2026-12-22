# Handoff

> Rewrite at the close of every slice, under 60 lines. Volatile facts only. Committed since ADR 022 and this repository is public: no private names, no vault note names, no home paths.

Terms:

- "The vault" is the owner's Obsidian folder, a private git repository of its own; its path is in the local-only `CLAUDE.md`. "This repo" is the workflow project you are in.
- A "record" is a decision file (`docs/decisions/NNN-*.md`), cited as "ADR NNN"; a "card" is the vault note a script makes from it.
- A "gate" is one line of `scripts/gates.conf`, run by `scripts/gates`. A "slice" is one shippable step, closed by `docs/CLOSING_A_SLICE.md`. A "round" is the slices between two walks by the owner, on its own `round/...` branch. The "light close" ends a slice and the "full close" ends a round (`docs/sop/handoff.md`). A "mod" is a plugin that changes Claude Code's own interface.

## Now

- **Last active:** 2026-12-23 05:03; doing: nothing, slice closed: the button (ADR 028) was pressed in the desktop app and worked: the session's transcript marks both the `/clear` and the prompt as sent by the `ctx` mod; the round is not merged; next: step 1 below, the owner's word on the merge.
- **Active branch:** `round/clear-button` until it is merged, then none.
- **Working on:** the **Clear and continue** button of the `ctx` mod, `adapters/claude/ctx` (ADR 028), and two fixes from the review of template version 22: `template/adopt.sh` and `docs/sop/handoff-full.md`. Both reviews are done. BTN-1 is seen to work; done when the round is merged.
- **Full gates:** 45 to 70 s in one run, about 30 s with the three slow ones side by side; `close-slice-test` and `vault-sync-test` are the slowest (2026-12-23). The live mod loads from this checkout, so keep it on this branch while the button is tried. Try it in a new session: one opened before the review's fixes may run the older button.

## Next, in order

1. The owner says whether to merge the round into main; every gate passed on 2026-12-23.
2. After that merge, the owner types `/handoff full` on a new branch (`docs/sop/handoff-full.md`, "If the round is already merged"), which brings the card of ADR 028 into the vault. The cards up to ADR 027 are there.
3. Bring each project from version 21 to 22 when the owner next works in it: `docs/sop/adopt-the-template.md`, "From version 21 to 22". Update `scripts/gates` first.

## Your walk

Done on 2026-12-23: the owner pressed the button and said "I think its all good". The refusal of a press after a file changed (BTN-2) is covered by the mod's tests, and no button in a new session (BTN-3) was not reported separately; neither has been seen in the app by the assistant.

## Waiting on the owner

- Whether to accept ADR 028, which is `proposed`, and merge the round into main. Recommendation: yes to both.
- Whether the git-safety hook should let a plain push to a `round/...` branch through without a prompt. Recommendation: yes, for a push that names such a branch as its destination, as its own slice with tests; it loosens a safety hook, so it was left alone.
- Whether ADR 005 and ADR 021 get a one-line amendment pointing at ADR 022 and 023, which replace their wording on commit, push and the two closes. Recommendation: yes.
- Whether to trim repeated prose, from the over-engineering review of version 22: the steps of the full close are listed again in `docs/SPEC.md` §7 and both READMEs, the vault-path lookup is in both `/handoff` adapters and `docs/sop/handoff-gemini.md`, and `template/scripts/gates.conf.template` runs the unit and smoke tests twice in a full run. Recommendation: yes, as one small slice.

## Decisions made

- In ADR 028: the button needs a handoff committed during the session, where ADR 027 proposed any committed handoff; it shows at any size, where the alternative was only from the yellow limit.
- In ADR 028, from the review: the button also waits for running subagents, and a press stops if a turn started while it was checking. `/clear` is queued by Claude Code, so a message sent in the last moment can still be cleared with it; the alternative was not to offer the button at all.
- Declined from the over-engineering review: the second guard on `git log` (it protects a clear), the type alias (validation fails without it), and stating the round's diff once in `docs/sop/handoff-full.md` (the command is useful where it is used).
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
