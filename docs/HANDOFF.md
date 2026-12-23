# Handoff

> Rewrite at the close of every slice, under 60 lines. Volatile facts only. Committed since ADR 022 and this repository is public: no private names, no vault note names, no home paths.

Terms:

- "The vault" is the owner's Obsidian folder, a private git repository of its own; its path is in the local-only `CLAUDE.md`. "This repo" is the workflow project you are in.
- A "record" is a decision file (`docs/decisions/NNN-*.md`), cited as "ADR NNN"; a "card" is the vault note a script makes from it.
- A "gate" is one line of `scripts/gates.conf`, run by `scripts/gates`. A "slice" is one shippable step, closed by `docs/CLOSING_A_SLICE.md`. A "round" is the slices between two walks by the owner, on its own `round/...` branch. The "light close" ends a slice and the "full close" ends a round (`docs/sop/handoff.md`). A "mod" is a plugin that changes Claude Code's own interface.

## Now

- **Last active:** 2026-12-23 16:50; doing: nothing, round merged: the owner approved the merge of `round/button-waits` on 2026-12-23; next: step 1 below.
- **Active branch:** none. The next round starts from main, on its own branch. If `round/button-waits` still exists, its merge was interrupted: finish it (`CONTRIBUTING.md`, "Branching", the last item included).
- **The live copy:** the hook, the skills, the mod and the Gemini command load from `../workflow-live`, a worktree on main (ADR 030). The settings backup is `settings.json.bak-1797980209`, beside the user settings.
- **Full gates:** they run side by side and the slowest takes about 25 s. CI runs them on each push.

## Next, in order

1. The owner names the next round's criteria; none are waiting.
2. Bring each project from its template version to 23 when the owner next works in it: `docs/sop/adopt-the-template.md`, "Later". From version 21, update `scripts/gates` first.

## Your walk

- BTN-4, in the app, in a session started after the merge: when the assistant commits a handoff in the middle of work, no **Clear and continue** button shows; after the next close it does. Nobody has seen this in the app yet.

## Waiting on the owner

- The look at the button above, whenever it next comes up. Nothing else waits.

## Decisions made

- None since the merge. The choices of the button round are in ADR 028, "Amendment".

## How to pick this up cold

Never break: `CLAUDE.md`, "Never-break rules", is the full list, and `CONTRIBUTING.md` is the committed part of it (identity, trailers, branching). The ones that bite most: nothing reaches main without the owner's word; no attribution trailer, even if the tool adds one by default; stage named files only; no force-push; nothing private in this public repo; no `git checkout -- <file>`, `restore`, `reset --hard` or `clean -f` (copy a backup back instead).

```
scripts/gates --fast     # the fast gates, for each slice: one PASS or FAIL line per gate, exit 0 on pass; do not pipe it
scripts/gates            # every gate: before the owner's walk and before a merge
```

## Contents of the rest (read when the task needs it, one level down)

- Working rules: `docs/COLLABORATION_STANDARDS.md`, `docs/CODE_QUALITY_STANDARDS.md`. The process and its reasons: `docs/DEVELOPMENT_PROCESS.md`. Closing a slice: `docs/CLOSING_A_SLICE.md`. Procedures: `docs/sop/README.md`. Design: `docs/SPEC.md`. Decisions: `docs/decisions/README.md`. Traps and recipes: `docs/reference/GOTCHAS.md`
