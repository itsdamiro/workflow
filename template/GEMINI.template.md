# [PROJECT NAME] — Guidelines for Gemini

[One or two sentences: what this project is and who it is for.]

This file mirrors `CLAUDE.md` on purpose: both assistants work in this repo and hold to one process, not two. It is a contents page: short on purpose. The substance is one level down, in the files it links to.

## Start here

1. Run `git fetch --prune` and switch to the open round: `git branch -a --no-merged origin/main --list '*round/*'` lists it, and main's `docs/HANDOFF.md` names it. Then read `docs/HANDOFF.md` there, "Last active" first.
2. Read `docs/COLLABORATION_STANDARDS.md` and `docs/CODE_QUALITY_STANDARDS.md`. They are binding, not background: candid over flattering, state written through to files, evidence before "done", no simulated delays, and a short list of decisions that wait for the owner ("When to ask", plus "Owner decides" below); everything else is decided and logged.
3. Before starting a round or closing a slice, read `docs/CLOSING_A_SLICE.md`: it says who builds, who commits and how a slice is closed. The reasons, only when you need them: `docs/DEVELOPMENT_PROCESS.md`.

## Primary commands

- Each slice: `scripts/gates --fast`, plus the tests of what it touched. Before the owner's walk and before a merge: `scripts/gates`, every gate (the list is `scripts/gates.conf`)
- Tests: `___`   Lint: `___`   Typecheck: `___`   Build: `___`   Run locally: `___`
- Servers: once a server of this project runs (a web app, a bot), list it in `.claude/servers.json` with the command that worked, without being asked, and keep it in step when the command or port changes: `[{ "name": "Web app", "logo": "vite", "command": ["npm", "run", "dev"], "port": 5173 }]`. `logo` is `nextjs`, `vite`, `slack` or any other word for a plain icon; leave out `port` if it has none; add `cwd` if it starts in a subfolder. The owner's on/off buttons read this file; it is local-only.

## Never-break rules (enforced by Claude Code hooks where there is one; Gemini holds to them by itself)

- No `git checkout -- <file>`, `git restore`, `git reset --hard`, `git clean -f`: undo by copying a saved backup back.
- Stage named files only; never `git add .` or a directory that holds generated output.
- Commits carry no attribution trailer and one author identity. Work on the round's branch (`round/<n>` or `round/<name>`), never on main: committing and pushing there is part of each slice. Nothing reaches main without the owner's word.
- Parallel slices: git worktrees of this repository, rebased onto the round's branch (`docs/reference/CODE_REVIEW_STANDARDS.md`, "Parallel slices"). No hand-written merge scripts; nothing kept only in a temp directory or outside the repository's worktrees.
- Markdown prose is one paragraph or list item per line, never hard-wrapped (`scripts/md_wrap_check.py` is a gate).
- [Add this project's own: data it must never touch, a name that must never be hard-coded, ...]

## Project-specific rules

[Architecture constraints, safety boundaries, naming, performance limits: anything that is true of this project only.]

## Owner decides

[This project's additions to the ask-list in `docs/COLLABORATION_STANDARDS.md`, "When to ask". Everything on neither list is decided and logged. Write "None." when there are none.]

## Contents of the rest

- Vault for `/handoff`: `___` *(a path; this file is local-only)*
- Traps and recipes: `docs/reference/GOTCHAS.md`. Why the project exists: `docs/VISION.md` *(if there is one)*
- Decisions: `docs/decisions/`
