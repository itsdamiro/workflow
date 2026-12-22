---
name: handoff
disable-model-invocation: true
description: Closes a slice for the next session — runs the fast gates, commits, rewrites docs/HANDOFF.md and pushes the round's branch. `/handoff full` is the full close for the owner's walk — every gate, the vault sync, stats row and lint, the pattern scan, the reviews, a fresh-reader test of the handoff and the walk list. Run by the user typing /handoff.
---

# Handoff

The procedure is `docs/sop/handoff.md` in the workflow repository, not here: read it and follow it step by step, saying so for any step it marks *planned*.

There are two closes. Plain `/handoff` is the light close on a round's branch. `/handoff full` (or `/handoff check`) is the full close, whose steps are in `docs/sop/handoff-full.md`. In `full`, if a check cannot run, say which and why in the report; the close is then not complete. Do not choose the mode yourself: follow the argument the owner typed.

To find the repository, resolve the symlink this skill folder is reached through (it points into `template/skills/handoff` of the workflow repository); the repository root is two levels up from there. The close script (`scripts/close_slice.py`, which runs the sync, the stats line and the lint) is in its `scripts/`, and the project to hand off is the current working directory.

Only the full steps need the vault path: take it from the user's message, else from the `Vault for /handoff` line of the project's `CLAUDE.md`, else from the top of its `docs/HANDOFF.md` (projects on a template before version 22), else ask. Do not guess one.

If the procedure cannot be found, say so and stop; do not improvise a different one.

Running this skill is the owner's go-ahead to commit the slice's named files and push, and, where the full steps run, to commit and push the vault's generated notes (ADR 005 amendment, ADR 020).
