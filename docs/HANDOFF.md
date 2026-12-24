# Handoff

> Rewrite at the close of every slice, under 60 lines. Volatile facts only. Committed since ADR 022 and this repository is public: no private names, no vault note names, no home paths.

Terms:

- "The vault" is the owner's Obsidian folder, a private git repository of its own; its path is in the local-only `CLAUDE.md`. "This repo" is the workflow project you are in.
- A "record" is a decision file (`docs/decisions/NNN-*.md`), cited as "ADR NNN"; a "card" is the vault note a script makes from it.
- A "gate" is one line of `scripts/gates.conf`, run by `scripts/gates`. A "slice" is one shippable step, closed by `docs/CLOSING_A_SLICE.md`. A "round" is the slices between two walks by the owner, on its own `round/...` branch. The "light close" ends a slice and the "full close" ends a round (`docs/sop/handoff.md`). A "mod" is a plugin that changes Claude Code's own interface.

## Now

- **Last active:** 2026-12-25 02:08; doing: nothing, slice closed: `/away` was typed in a real session and set the flag; next: `/back`, step 1 below. Owner away since 2026-12-25 02:08
- **Active branch:** `round/away-trial`, cut from main while the owner was away because nothing may be committed on main. It holds only this handoff. The next round can go on from it or replace it.
- **The live copy:** the hook, the skills, both mods (`ctx` and `servers`) and the Gemini commands load from `../workflow-live`, a worktree on main (ADR 030). Checked on this machine on 2026-12-24: `/away` and `/back` are linked there, and both paths in `CLAUDE_CODE_PLUGIN_DIRS` point there.
- **Not confirmed:** `/back` as a typed command, both commands in Gemini CLI, and a run left alone with real work in it: this one had none. `/away` in Claude Code works. From the round before: the Next.js logo in the app, which has no test either, and in the app the message for a server list that cannot be read, which has one. The owner walked the rest and reported "All passed".
- **Full gates:** about 75 s one after the other; side by side by name is faster (`scripts/gates <name>` in parallel). CI runs them on each push.

## Next, in order

1. The owner types `/back` and checks its report. To test a run left alone, type `/away` again once there is real work under this heading.
2. The owner names the next round's criteria (parked below).
3. Bring each project from its template version to 25 when the owner next works in it: `docs/sop/adopt-the-template.md`, "Later". From version 21, update `scripts/gates` first.

## Waiting on the owner

None.

## Parked for the owner

- **What is the next round about?** No criteria are waiting, and an assistant does not choose them. Recommendation: start from what the `/away` trial shows. One candidate so far: typing `/away` a second time replaces the flag, so the first time is lost and `/back` reports only from the second. Options: keep the first time, or leave it as `docs/sop/away.md` says now.

## Decisions made

- (away) A flag from 2026-12-24 16:57 was already set and was replaced, as `docs/sop/away.md` says. For `/back`, count from that earlier time. Alternative: keep the old flag.
- (away) The branch `round/away-trial` was cut only to hold this handoff. Alternative: leave the handoff on main out of date until the owner is back.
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
