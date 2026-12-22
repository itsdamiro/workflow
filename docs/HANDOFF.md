# Handoff

> Rewrite at the close of every slice, under 60 lines. Volatile facts only. Committed since ADR 022 and this repository is public: no private names, no vault note names, no home paths.

Terms:

- "The vault" is the owner's Obsidian folder, a private git repository of its own; its path is in the local-only `CLAUDE.md`. "This repo" is the workflow project you are in.
- A "record" is a decision file (`docs/decisions/NNN-*.md`), cited as "ADR NNN"; a "card" is the vault note a script makes from it.
- A "gate" is one line of `scripts/gates.conf`, run by `scripts/gates`. A "slice" is one shippable step, closed by `docs/CLOSING_A_SLICE.md`. A "round" is the slices between two walks by the owner, on its own `round/...` branch. The "light close" ends a slice and the "full close" ends a round (`docs/sop/handoff.md`). A "mod" is a plugin that changes Claude Code's own interface.

## Now

- **Last active:** 2026-12-23 05:15; doing: nothing, slice closed: the full close of `round/clear-button` (ADR 028) is done, and the owner approved the merge of `round/close-clear-button`; next: step 1 below.
- **Active branch:** `round/close-clear-button` until it is merged, then none; the next work starts a new `round/<name>` from main.
- **Working on:** nothing. `round/close-clear-button` holds what the full close left: a tidier test file and one corrected comment in the `ctx` mod, `adapters/claude/ctx`, and this handoff. The button itself, **Clear and continue**, is on main and behaves the same.
- **Full gates:** about 60 s in one run (2026-12-23); `close-slice-test` and `vault-sync-test` are the slowest. The live mod loads from this checkout, so whatever branch it is on is the button in use.

## Next, in order

1. The owner answers the questions under "Waiting on the owner". Each yes that changes files is its own slice on a new `round/<name>` branch, and the hook change is a full slice (`docs/CLOSING_A_SLICE.md`); deleting the merged branches needs no slice. Done when each question has an answer and each yes is carried out (merged, where it is a slice). If `git branch -a --no-merged origin/main --list '*round/*'` still lists `round/close-clear-button`, first merge it with a merge commit and push main: the owner said yes on 2026-12-23.
2. Bring each project from template version 21 to 22 when the owner next works in it: `docs/sop/adopt-the-template.md`, "From version 21 to 22". Update `scripts/gates` first.

## Your walk

Nothing to walk: the last branch changed no behaviour. On 2026-12-23 the owner pressed the button and it worked (BTN-1 of ADR 028). Not seen in the app: a press refused after a file changed (BTN-2, covered by the mod's tests) and no button in a new session (BTN-3).

## Waiting on the owner

- Whether to delete the merged round branches, locally and on GitHub (`CONTRIBUTING.md` says a merged branch is deleted). Recommendation: yes.
- Whether the git-safety hook should let a plain push to a `round/...` branch through without a prompt. Recommendation: yes, for a push that names such a branch as its destination, as its own slice with tests; it loosens a safety hook, so it was left alone.
- Whether ADR 005 and ADR 021 get a one-line amendment pointing at ADR 022 and 023, which replace their wording on commit, push and the two closes. Recommendation: yes.
- Whether to trim repeated prose, from the over-engineering review of template version 22: the steps of the full close are listed again in `docs/SPEC.md` §7 and both READMEs, the vault-path lookup is in both `/handoff` adapters and `docs/sop/handoff-gemini.md`, and `template/scripts/gates.conf.template` runs the unit and smoke tests twice in a full run. Recommendation: yes, as one slice.

## Decisions made

- The full close reviewed only the fixes made after the round's first reviews; the alternative was to read the whole round again, which the procedure does not ask for.
- Declined from the over-engineering review of this full close: removing the test "a subagent started after the button was drawn" (it pins a safety rule directly), and shortening the Check of BTN-2 in ADR 028 (changing an accepted record is the owner's call, and the text is right).
- Declined from the over-engineering review of `round/clear-button`: the second guard on `git log` (it protects a clear), the type alias (validation fails without it), and stating the round's diff once in `docs/sop/handoff-full.md` (the command is useful where it is used).
- `adopt.sh` leaves a project's version number alone while its `scripts/gates` does not know `--fast`; the alternative was a note only. A full close after the merge reads the diff since the last full close and commits on a new branch; the alternative was to forbid it.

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
