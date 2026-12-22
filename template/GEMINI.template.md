# [PROJECT NAME] — Guidelines for Gemini

[One or two sentences: what this project is and who it is for.]

This file mirrors `CLAUDE.md` on purpose: both assistants work in this repo and hold to one process, not two. It is a contents page: short on purpose. The substance is one level down, in the files it links to.

## Start here

1. Find the active branch, then read `docs/HANDOFF.md` on it: where the work stands and what is next. Run `git fetch --prune`; main's handoff names the branch (`git show origin/main:docs/HANDOFF.md`, "Active branch"), and `git branch -a --no-merged origin/main --list '*round/*'` shows one it missed.
2. Read `docs/COLLABORATION_STANDARDS.md` and `docs/CODE_QUALITY_STANDARDS.md`. They are binding, not background: candid over flattering, state written through to files, evidence before "done", no simulated delays, and a short list of decisions that wait for the owner ("When to ask", plus "Owner decides" below); everything else is decided and logged.
3. Closing a slice of work follows `docs/CLOSING_A_SLICE.md`. How a piece of work moves from idea to main, and why each step exists: `docs/DEVELOPMENT_PROCESS.md`.

## Primary commands

- Each slice: `scripts/gates --fast`, plus the tests of what it touched. Before the owner's walk and before a merge: `scripts/gates`, every gate (the list is `scripts/gates.conf`)
- Tests: `___`   Lint: `___`   Typecheck: `___`   Build: `___`   Run locally: `___`

## Never-break rules (enforced by Claude Code hooks where there is one; Gemini holds to them by itself)

- No `git checkout -- <file>`, `git restore`, `git reset --hard`, `git clean -f`: undo by copying a saved backup back.
- Stage named files only; never `git add .` or a directory that holds generated output.
- Commits carry no attribution trailer and one author identity. Work on the round's branch (`round/<n>` or `round/<name>`), never on main: committing and pushing there is part of each slice. Nothing reaches main without the owner's word.
- Markdown prose is one paragraph or list item per line, never hard-wrapped (`scripts/md_wrap_check.py` is a gate).
- [Add this project's own: data it must never touch, a name that must never be hard-coded, ...]

## Project-specific rules

[Architecture constraints, safety boundaries, naming, performance limits: anything that is true of this project only.]

## Owner decides

[This project's additions to the ask-list in `docs/COLLABORATION_STANDARDS.md`, "When to ask". Everything on neither list is decided and logged. Write "None." when there are none.]

## Contents of the rest

- Vault for `/handoff`: `___` *(the path to the owner's vault; it goes here because this file is local-only and `docs/HANDOFF.md` is committed)*
- Traps and recipes: `docs/reference/GOTCHAS.md`
- Decisions: `docs/decisions/`
- Why: `docs/VISION.md` *(if there is one)*
