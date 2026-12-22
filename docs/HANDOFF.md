# Handoff

> Rewrite at the close of every slice, under 60 lines. Volatile facts only. Committed since ADR 022 and this repository is public: no private names, no vault note names, no home paths.

Terms:

- "The vault" is the owner's Obsidian folder, a private git repository of its own; its path is in the local-only `CLAUDE.md`. "This repo" is the workflow project you are in.
- A "record" is a decision file (`docs/decisions/NNN-*.md`), cited as "ADR NNN"; a "card" is the vault note a script makes from it.
- A "gate" is one line of `scripts/gates.conf`, run by `scripts/gates`. A "slice" is one shippable step, closed by `docs/CLOSING_A_SLICE.md`. A "round" is the slices between two walks by the owner, on its own `round/...` branch.

## Now

- **Last active:** 2026-12-23 03:23; doing: nothing, the setting now names this repository's folder; next: the owner opens a new session and says whether the status line shows.
- **Active branch:** `round/ctx-mod`, cut from main. `round/plain-words` (ADR 024 to 026, version 23) is also open, waiting for its own walk and merge.
- **Working on:** ADR 027: the context-size mod moved to `adapters/claude/ctx`, new yellow wording, a line for the assistant at red, and a spike on `/clear`.
- **Full gates:** about 45 s in one run, about 20 s with the three slow ones side by side; `vault-sync-test` is the slowest at 20 s (2026-12-23). CI was green on the round before its merge.

## Next, in order

1. Finish ADR 027, MOD-1: the setting is switched (a backup is beside it). Once the owner has seen the status line in a new session, move the old mod folder to the Trash. Keep this checkout on the round's branch until the merge, or new sessions lose the status line.
2. The owner types `/handoff full` for the open rounds: the vault then gets the cards of ADR 022 and 023, since the sync reads main.
3. Bring each project from version 21 to 22 when the owner next works in it: `docs/sop/adopt-the-template.md`, "From version 21 to 22". Update `scripts/gates` first.
4. Otherwise this project is in maintenance: open a session only if something breaks or a project adopts the template. New work starts on a new `round/<name>`.

## Waiting on the owner

- Whether the hook of ADR 026 (on `round/plain-words`, from 150k) stays once the mod's line (ADR 027, from 200k) is live. With both, the assistant gets two lines at red. Recommendation: keep the mod's line and leave the hook out when that round merges; the owner accepted ADR 026, so it was left alone.
- Whether to build the "Clear and continue" button proposed in ADR 027. The spike says a mod can run `/clear`.
- Whether the git-safety hook should let a push to a `round/...` branch through without a prompt. It asks on every push today, which stops an unattended slice at its last step. Recommendation: yes, for `round/...` only, as its own slice with tests; it loosens a safety hook, so it was left alone.
- Whether ADR 005 and ADR 021 get a one-line amendment pointing at ADR 022 and 023, which replace their wording on commit, push and the two closes. Changing accepted records needs a yes. Recommendation: yes.

## Decisions made

- In ADR 027: numbered after the unmerged ADR 026; the mod's tests are run by hand and are not a gate, because CI has no `claude` program; the setting names the repository folder, where the alternative was a link from the old path.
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
