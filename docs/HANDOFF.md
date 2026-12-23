# Handoff

> Rewrite at the close of every slice, under 60 lines. Volatile facts only. Committed since ADR 022 and this repository is public: no private names, no vault note names, no home paths.

Terms:

- "The vault" is the owner's Obsidian folder, a private git repository of its own; its path is in the local-only `CLAUDE.md`. "This repo" is the workflow project you are in.
- A "record" is a decision file (`docs/decisions/NNN-*.md`), cited as "ADR NNN"; a "card" is the vault note a script makes from it.
- A "gate" is one line of `scripts/gates.conf`, run by `scripts/gates`. A "slice" is one shippable step, closed by `docs/CLOSING_A_SLICE.md`. A "round" is the slices between two walks by the owner, on its own `round/...` branch. The "light close" ends a slice and the "full close" ends a round (`docs/sop/handoff.md`). A "mod" is a plugin that changes Claude Code's own interface.

## Now

- **Last active:** 2026-12-24 06:30; doing: nothing, round merged: the owner approved the merge of `round/away` (ADR 026) on 2026-12-24; next: step 1 below.
- **Active branch:** none. The next round starts from main, on its own branch. If `round/away` still exists, its merge was interrupted: finish it (`CONTRIBUTING.md`, "Branching", the last item included).
- **The live copy:** the hook, the skills, both mods (`ctx` and `servers`) and the Gemini commands load from `../workflow-live`, a worktree on main (ADR 030). `/away` and `/back` are there once `../workflow-live/template/install.sh` has run after the merge, in sessions started since. The two mods are named in `CLAUDE_CODE_PLUGIN_DIRS`, in the user settings; if the `servers` path there still points at this checkout, change it to the live copy.
- **Not confirmed:** `/away` and `/back` as typed commands, in Claude Code and in Gemini CLI: the hook, the installer and the command that writes the flag were tested, a run left alone was not. From the round before: the Next.js logo in the app, which has no test either, and in the app the message for a server list that cannot be read, which has one. The owner walked the rest and reported "All passed".
- **Full gates:** about 75 s one after the other; side by side by name is faster (`scripts/gates <name>` in parallel). CI runs them on each push.

## Next, in order

1. Try `/away` once in a real session, work a little, then `/back`.
2. The owner names the next round's criteria; none are waiting.
3. Bring each project from its template version to 25 when the owner next works in it: `docs/sop/adopt-the-template.md`, "Later". From version 21, update `scripts/gates` first.

## Waiting on the owner

None.

## Decisions made

- "Parked for the owner" is in the handoff only when something is parked; "Waiting on the owner" stays as it was. Alternative: one section for both.
- The `/handoff` skill said that the repository is two levels above its folder; it is three. Corrected in passing.

## How to pick this up cold

Never break: `CLAUDE.md`, "Never-break rules", is the full list, and `CONTRIBUTING.md` is the committed part of it (identity, trailers, branching). The ones that bite most: nothing reaches main without the owner's word; no attribution trailer, even if the tool adds one by default; stage named files only; no force-push; nothing private in this public repo; no `git checkout -- <file>`, `restore`, `reset --hard` or `clean -f` (copy a backup back instead).

```
scripts/gates --fast     # the fast gates, for each slice: one PASS or FAIL line per gate, exit 0 on pass; do not pipe it
scripts/gates            # every gate: before the owner's walk and before a merge
```

## Contents of the rest (read when the task needs it, one level down)

- Working rules: `docs/COLLABORATION_STANDARDS.md`, `docs/CODE_QUALITY_STANDARDS.md`. The process and its reasons: `docs/DEVELOPMENT_PROCESS.md`. Closing a slice: `docs/CLOSING_A_SLICE.md`. Procedures: `docs/sop/README.md`. Design: `docs/SPEC.md`. Decisions: `docs/decisions/README.md`. Traps and recipes: `docs/reference/GOTCHAS.md`
