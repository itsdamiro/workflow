# Handoff

> Rewrite at the close of every slice, under 60 lines. Volatile facts only. Committed since ADR 022 and this repository is public: no private names, no vault note names, no home paths.

Terms:

- "The vault" is the owner's Obsidian folder, a private git repository of its own; its path is in the local-only `CLAUDE.md`. "This repo" is the workflow project you are in.
- A "record" is a decision file (`docs/decisions/NNN-*.md`), cited as "ADR NNN"; a "card" is the vault note a script makes from it.
- A "gate" is one line of `scripts/gates.conf`, run by `scripts/gates`. A "slice" is one shippable step, closed by `docs/CLOSING_A_SLICE.md`. A "round" is the slices between two walks by the owner, on its own `round/...` branch. The "light close" ends a slice and the "full close" ends a round (`docs/sop/handoff.md`). A "mod" is a plugin that changes Claude Code's own interface.

## Now

- **Last active:** 2026-12-24 06:27; doing: nothing, slice closed: `/away` and `/back` are built, reviewed and pushed (ADR 026); next: step 1 below.
- **Active branch:** `round/away` until it is merged, then none.
- **The live copy:** the hook, the skills, both mods (`ctx` and `servers`) and the Gemini commands load from `../workflow-live`, a worktree on main (ADR 030). So `/away` and `/back` do not exist in any session until step 2 below. The two mods are named in `CLAUDE_CODE_PLUGIN_DIRS`, in the user settings; if the `servers` path there still points at this checkout, change it to the live copy.
- **Not confirmed:** `/away` and `/back` as typed commands, in Claude Code and in Gemini CLI: the hook, the installer and the command that writes the flag were tested, a run left alone was not. From the round before: the Next.js logo in the app, which has no test either, and in the app the message for a server list that cannot be read, which has one. The owner walked the rest and reported "All passed".
- **Full gates:** about 75 s one after the other; side by side by name is faster (`scripts/gates <name>` in parallel). CI runs them on each push.

## Next, in order

1. The owner says whether to merge `round/away` to main (a merge commit; the full gates green on that commit).
2. After the merge: move the live copy, then run `../workflow-live/template/install.sh`, which links the two new skills and writes the two new Gemini commands (`CONTRIBUTING.md`, "Branching", last item). Restart open sessions.
3. Try it once: `/away` in one session, work a little, `/back`.
4. Bring each project from its template version to 25 when the owner next works in it: `docs/sop/adopt-the-template.md`, "Later". From version 21, update `scripts/gates` first.

## Waiting on the owner

- Merge `round/away` to main? Recommended: yes.

## Decisions made

- While the owner is away, the hook refuses every push it would otherwise ask about, main included. The request said main "stays refused as now", but until now the hook only asked about it, and that question would stall the run. Alternative: keep asking.
- No new permission for round pushes: ADR 029 already lets the plain form through, so the flag only makes the hook stricter. Alternative: also allow other forms of a round push while away.
- The flag also holds the path of `docs/sop/away.md`, so that a session in any project finds the rules. Alternative: a copy of the procedure in every project.
- "Nothing is deleted" while away is read as: nothing that a commit on the round's branch cannot bring back. Alternative: no deletion at all, which would park every clean-up of code.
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
