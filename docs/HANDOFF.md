# Handoff

> Rewrite at the close of every slice, under 60 lines. Volatile facts only. Committed since ADR 022 and this repository is public: no private names, no vault note names, no home paths.

Terms:

- "The vault" is the owner's Obsidian folder, a private git repository of its own; its path is in the local-only `CLAUDE.md`. "This repo" is the workflow project you are in.
- A "record" is a decision file (`docs/decisions/NNN-*.md`), cited as "ADR NNN"; a "card" is the vault note a script makes from it.
- A "gate" is one line of `scripts/gates.conf`, run by `scripts/gates`. A "slice" is one shippable step, closed by `docs/CLOSING_A_SLICE.md`. A "round" is the slices between two walks by the owner, on its own `round/...` branch. The "light close" ends a slice and the "full close" ends a round (`docs/sop/handoff.md`). A "mod" is a plugin that changes Claude Code's own interface.

## Now

- **Last active:** 2026-12-23 21:08; doing: nothing, round merged: the owner approved the merge of `round/server-toggles` and accepted ADR 033 on 2026-12-23; next: step 1 below.
- **Active branch:** none. The next round starts from main, on its own branch. If `round/server-toggles` still exists, its merge was interrupted: finish it (`CONTRIBUTING.md`, "Branching", the last item included, then the `servers` path below).
- **The live copy:** the hook, the skills, both mods (`ctx` and `servers`) and the Gemini command load from `../workflow-live`, a worktree on main (ADR 030). The two mods are named in `CLAUDE_CODE_PLUGIN_DIRS`, in the user settings; if the `servers` path there still points at this checkout, change it to the live copy.
- **Not confirmed:** the Next.js logo in the app, which has no test either, and in the app the message for a server list that cannot be read, which has one. The owner walked the rest and reported "All passed".
- **Full gates:** about 75 s one after the other; side by side by name is faster (`scripts/gates <name>` in parallel). CI runs them on each push.

## Next, in order

1. The owner names the next round's criteria; none are waiting.
2. Bring each project from its template version to 24 when the owner next works in it: `docs/sop/adopt-the-template.md`, "Later". From version 21, update `scripts/gates` first.

## Waiting on the owner

None.

## Decisions made

- None since the merge. The choices of the servers round are in ADR 033.

## How to pick this up cold

Never break: `CLAUDE.md`, "Never-break rules", is the full list, and `CONTRIBUTING.md` is the committed part of it (identity, trailers, branching). The ones that bite most: nothing reaches main without the owner's word; no attribution trailer, even if the tool adds one by default; stage named files only; no force-push; nothing private in this public repo; no `git checkout -- <file>`, `restore`, `reset --hard` or `clean -f` (copy a backup back instead).

```
scripts/gates --fast     # the fast gates, for each slice: one PASS or FAIL line per gate, exit 0 on pass; do not pipe it
scripts/gates            # every gate: before the owner's walk and before a merge
```

## Contents of the rest (read when the task needs it, one level down)

- Working rules: `docs/COLLABORATION_STANDARDS.md`, `docs/CODE_QUALITY_STANDARDS.md`. The process and its reasons: `docs/DEVELOPMENT_PROCESS.md`. Closing a slice: `docs/CLOSING_A_SLICE.md`. Procedures: `docs/sop/README.md`. Design: `docs/SPEC.md`. Decisions: `docs/decisions/README.md`. Traps and recipes: `docs/reference/GOTCHAS.md`
