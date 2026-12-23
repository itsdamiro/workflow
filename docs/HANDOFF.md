# Handoff

> Rewrite at the close of every slice, under 60 lines. Volatile facts only. Committed since ADR 022 and this repository is public: no private names, no vault note names, no home paths.

Terms:

- "The vault" is the owner's Obsidian folder, a private git repository of its own; its path is in the local-only `CLAUDE.md`. "This repo" is the workflow project you are in.
- A "record" is a decision file (`docs/decisions/NNN-*.md`), cited as "ADR NNN"; a "card" is the vault note a script makes from it.
- A "gate" is one line of `scripts/gates.conf`, run by `scripts/gates`. A "slice" is one shippable step, closed by `docs/CLOSING_A_SLICE.md`. A "round" is the slices between two walks by the owner, on its own `round/...` branch. The "light close" ends a slice and the "full close" ends a round (`docs/sop/handoff.md`). A "mod" is a plugin that changes Claude Code's own interface.

## Now

- **Last active:** 2026-12-23 20:19; doing: nothing, slice closed (the review of the servers mod and its fixes); next: step 1 below, the owner's walk.
- **Active branch:** `round/server-toggles`, cut from main, pushed. Four slices: the buttons, the template's line about them, their move to a widget, and their move to the bottom left of the chat. ADR 033 (proposed), criteria SRV-1 to SRV-6.
- **What it is:** a second mod, `adapters/claude/servers`. It draws a logo for each server a project lists, at the bottom of the chat right beside the app's left side panel, and a click starts or stops it. There is no widget and no `/servers` any more.
- **The live copy:** the hook, the skills, the `ctx` mod and the Gemini command load from `../workflow-live`, a worktree on main (ADR 030). For the walk, the `servers` mod loads from this checkout, so keep it on the round's branch until the merge. The settings backup from before that is `settings.json.bak-1798020701`, beside the user settings.
- **Gates:** every gate passed on the last code commit; run one after the other they took about 70 s, and side by side by name is faster. **Not checked:** the finished mod in the desktop app. The owner saw and approved a trial with pretend servers, drawn the same way; real servers, the question before a stop, the messages of a failure, the Next.js and plain logos and the error grey have only passed tests.

## Next, in order

1. The owner's walk, below. The review at `high` and the look for over-engineering are done. After the walk: `/handoff full`, then the merge on the owner's word. After that, move the live copy and change the `servers` path in `CLAUDE_CODE_PLUGIN_DIRS` to the one there (`README.md`, "Switch a project's servers on and off").
2. Bring each project from its template version to 24 when the owner next works in it: `docs/sop/adopt-the-template.md`, "Later". From version 21, update `scripts/gates` first.

## Your walk

In a new session in a project that has a `.claude/servers.json`. The first project has one, with its web app and its Slack server.

- SRV-1: both logos show at the bottom of the chat, beside the left side panel, square and not blurred, in the light theme too. Make the window narrow: they go when the margin is gone, and come back.
- SRV-2: click the grey Slack logo; it turns bright. This connects the real bot. Click again; it goes grey.
- SRV-3: switch Slack off in that project's settings and click its logo; it goes faint and a short message says why. Can faint and grey be told apart? If you like, also put a stray comma in `servers.json` and start a new session: a message says the list cannot be read. Take it out again.
- SRV-4: if the web app was started from its logo, click it to stop it, then start it in a terminal. Click its logo; it asks first, and "Keep it" leaves it running.
- SRV-5: start Slack from its logo, then `/clear`; the logo is back within ten seconds, still bright.
- SRV-6: click the arrow beside the web logo; the browser opens the app.
- BTN-4, from the round before: when the assistant commits a handoff in the middle of work, no **Clear and continue** button shows; after the next close it does.

## Waiting on the owner

- The walk above.

## Decisions made

- The message of a failure also comes when a server ends by itself later, and a server list that cannot be read is said once, while no logo is there to press. The alternative, silence until a click, left the owner guessing.
- Three greys and no coloured dots (the owner). Stop means Ctrl-C first, and only a server started from the button is ever killed outright. The Vite logo stands for the first project's web app, whose interface is built with Vite, though the button runs the finished app.
- The new-project template (version 24) tells the assistant to write the server list once a server runs, with the command that worked. The alternative, a script that guesses it from the project's files, stays rejected (ADR 033).
- The reason of a failure is a short message of the app, because the margin has no room for words. The alternative, words beside the logo, would cover the conversation. A narrow window shows no logos. The alternative, floating them over the text, covers what the owner reads. The logos are made of small boxes by `make_shapes.py`, because that place takes no image. The alternative, letters in the logo's place, does not show which product it is.
- Declined from the second review: rewriting a look and its merge as one step (the row could flicker), and folding a small function into the drawing (no gain).

## How to pick this up cold

Never break: `CLAUDE.md`, "Never-break rules", is the full list, and `CONTRIBUTING.md` is the committed part of it (identity, trailers, branching). The ones that bite most: nothing reaches main without the owner's word; no attribution trailer, even if the tool adds one by default; stage named files only; no force-push; nothing private in this public repo; no `git checkout -- <file>`, `restore`, `reset --hard` or `clean -f` (copy a backup back instead).

```
scripts/gates --fast     # the fast gates, for each slice: one PASS or FAIL line per gate, exit 0 on pass; do not pipe it
scripts/gates            # every gate: before the owner's walk and before a merge
```

## Contents of the rest (read when the task needs it, one level down)

- Working rules: `docs/COLLABORATION_STANDARDS.md`, `docs/CODE_QUALITY_STANDARDS.md`. The process and its reasons: `docs/DEVELOPMENT_PROCESS.md`. Closing a slice: `docs/CLOSING_A_SLICE.md`. Procedures: `docs/sop/README.md`. Design: `docs/SPEC.md`. Decisions: `docs/decisions/README.md`. Traps and recipes: `docs/reference/GOTCHAS.md`
