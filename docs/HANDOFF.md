# Handoff

> Rewrite at the close of every slice, under 60 lines. Volatile facts only. Committed since ADR 022 and this repository is public: no private names, no vault note names, no home paths.

Terms:

- "The vault" is the owner's Obsidian folder, a private git repository of its own; its path is in the local-only `CLAUDE.md`. "This repo" is the workflow project you are in.
- A "record" is a decision file (`docs/decisions/NNN-*.md`), cited as "ADR NNN"; a "card" is the vault note a script makes from it.
- A "gate" is one line of `scripts/gates.conf`, run by `scripts/gates`. A "slice" is one shippable step, closed by `docs/CLOSING_A_SLICE.md`. A "round" is the slices between two walks by the owner, on its own `round/...` branch. The "light close" ends a slice and the "full close" ends a round (`docs/sop/handoff.md`). A "mod" is a plugin that changes Claude Code's own interface.

## Now

- **Last active:** 2026-12-23 21:00; doing: nothing, slice closed (the full close, after the owner's walk); next: step 1 below, the merge.
- **Active branch:** `round/server-toggles` until it is merged, then none. Four slices: the buttons, the template's line about them, their move to a widget, and their move to the bottom left of the chat. ADR 033 (proposed), criteria SRV-1 to SRV-6.
- **What it is:** a second mod, `adapters/claude/servers`. It draws a logo for each server a project lists, at the bottom of the chat right beside the app's left side panel, and a click starts or stops it. There is no widget and no `/servers` any more.
- **The walk:** the owner did it in the desktop app and reported "All passed", on the list of SRV-1 to SRV-6 with BTN-4 of the round before (ADR 028). **Not confirmed:** the two optional extras, which the owner did not mention: the Next.js logo in the app, and the message for a server list that cannot be read. The message has a passing test; the Next.js logo has none.
- **The live copy:** the hook, the skills, the `ctx` mod and the Gemini command load from `../workflow-live`, a worktree on main (ADR 030). The `servers` mod loads from this checkout until step 2 is done, so keep this checkout on the round's branch until the merge. The settings backup from before that is `settings.json.bak-1798020701`, beside the user settings.
- **Gates:** every gate passed on the last code commit, in about 75 s one after the other; side by side by name is faster (`scripts/gates <name>` in parallel). The full close is done.

## Next, in order

1. The merge to main, which the assistant does once the owner says so. First, if the owner accepts ADR 033, commit its new status on the round's branch (the record and `docs/decisions/README.md`), push, and wait for green CI. Then merge as `CONTRIBUTING.md`, "Branching", says. Done when main holds the round and CI is green on it.
2. Move the live copy, once local main holds the merge: `git -C ../workflow-live checkout --detach main`. Then change the `servers` path in `CLAUDE_CODE_PLUGIN_DIRS`, in the user settings, to the one in the live copy (`README.md`, "Switch a project's servers on and off"). Done when a new session in a project with a server list still shows its logos.
3. Bring each project from its template version to 24 when the owner next works in it: `docs/sop/adopt-the-template.md`, "Later". From version 21, update `scripts/gates` first.

## Waiting on the owner

- The word to merge `round/server-toggles` to main. Recommended: yes, the walk passed and so did every gate.
- ADR 033, to accept or reverse. Recommended: accept, it describes what the owner walked.

## Decisions made

The round's choices and their rejected alternatives are in ADR 033. Not in the record:

- The Vite logo stands for the web app of the first project with a server list, whose interface is built with Vite, though the button runs the finished app. The alternative was the plain server icon.
- Declined from the second review: rewriting a look and its merge as one step (the row could flicker), and folding a small function into the drawing (no gain).

## How to pick this up cold

Never break: `CLAUDE.md`, "Never-break rules", is the full list, and `CONTRIBUTING.md` is the committed part of it (identity, trailers, branching). The ones that bite most: nothing reaches main without the owner's word; no attribution trailer, even if the tool adds one by default; stage named files only; no force-push; nothing private in this public repo; no `git checkout -- <file>`, `restore`, `reset --hard` or `clean -f` (copy a backup back instead).

```
scripts/gates --fast     # the fast gates, for each slice: one PASS or FAIL line per gate, exit 0 on pass; do not pipe it
scripts/gates            # every gate: before the owner's walk and before a merge
```

## Contents of the rest (read when the task needs it, one level down)

- Working rules: `docs/COLLABORATION_STANDARDS.md`, `docs/CODE_QUALITY_STANDARDS.md`. The process and its reasons: `docs/DEVELOPMENT_PROCESS.md`. Closing a slice: `docs/CLOSING_A_SLICE.md`. Procedures: `docs/sop/README.md`. Design: `docs/SPEC.md`. Decisions: `docs/decisions/README.md`. Traps and recipes: `docs/reference/GOTCHAS.md`
