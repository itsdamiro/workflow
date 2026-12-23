# Handoff

> Rewrite at the close of every slice, under 60 lines. Volatile facts only. Committed since ADR 022 and this repository is public: no private names, no vault note names, no home paths.

Terms:

- "The vault" is the owner's Obsidian folder, a private git repository of its own; its path is in the local-only `CLAUDE.md`. "This repo" is the workflow project you are in.
- A "record" is a decision file (`docs/decisions/NNN-*.md`), cited as "ADR NNN"; a "card" is the vault note a script makes from it.
- A "gate" is one line of `scripts/gates.conf`, run by `scripts/gates`. A "slice" is one shippable step, closed by `docs/CLOSING_A_SLICE.md`. A "round" is the slices between two walks by the owner, on its own `round/...` branch. The "light close" ends a slice and the "full close" ends a round (`docs/sop/handoff.md`). A "mod" is a plugin that changes Claude Code's own interface.

## Now

- **Last active:** 2026-12-23 18:42; doing: the logos move to a widget, decided and not yet built; next: step 1 below.
- **Active branch:** `round/server-toggles`, cut from main, pushed. Two slices, the buttons and the template's line about them, ADR 033 (proposed), criteria SRV-1 to SRV-6.
- **What it is:** a second mod, `adapters/claude/servers`. It draws a logo for each server a project lists, in the row above the prompt, and a press starts or stops it.
- **The live copy:** the hook, the skills, the `ctx` mod and the Gemini command load from `../workflow-live`, a worktree on main (ADR 030). For the walk, the `servers` mod loads from this checkout, so keep it on the round's branch until the merge. The settings backup from before that is `settings.json.bak-1798020701`, beside the user settings.
- **Full gates:** all pass on the last code commit. `scripts/gates` runs them one after another, about two minutes; started side by side by name, about 40 s.

## Next, in order

1. **Move the logos from the row to a widget.** The row takes too much space (the owner), and a mod has no place in the top bar. The owner tried a pane opened with `placement: 'widget'`, with pretend servers, and said it works and can be smaller. The trial, `servers-widget-trial` in the `dev-mods` folder of Claude's config, now has 14 px logos (from 18) and the smallest gap; ask whether that size is right and where the box sits, then build it in `adapters/claude/servers`: open the widget only when the project lists servers, drop the `AbovePrompt` row, keep the reason beside an error and the arrow. Settle what brings the widget back once the owner closes it. Amend ADR 033 (decision 3, SRV-1) and its tests, the README and the SPEC line. The app draws the box's frame and picks its edge; a mod cannot. Delete the trial after.
2. The owner's walk, below, once the place is settled.
3. After the walk: `/handoff full`, then the merge on the owner's word. After it, move the live copy and change the `servers` path in `CLAUDE_CODE_PLUGIN_DIRS` to the one there (`README.md`, "Switch a project's servers on and off").
4. Bring each project from its template version to 24 when the owner next works in it: `docs/sop/adopt-the-template.md`, "Later". From version 21, update `scripts/gates` first.

## Your walk

In a new session in a project that has a `.claude/servers.json`. The first project has one, with its web app and its Slack server. The owner has seen the row in the dark theme: both logos show, the web app bright and Slack grey.

- SRV-1: the logos read well in the light theme too.
- SRV-2: press the grey Slack logo; it turns bright. This connects the real bot. Press again; it goes grey.
- SRV-3: switch Slack off in that project's settings and press its logo; it goes faint with the reason beside it.
- SRV-4: with the web app started in a terminal, press its logo; it asks first, and "Keep it" leaves it running.
- SRV-5: start Slack from its logo, then `/clear`; the logo is back within ten seconds, still bright.
- SRV-6: press the arrow beside the web logo; the browser opens the app.
- BTN-4, from the round before: when the assistant commits a handoff in the middle of work, no **Clear and continue** button shows; after the next close it does.

## Waiting on the owner

- Whether the smaller trial is the right size (step 1); the walk above comes after the build.

## Decisions made

- Three greys and no coloured dots (the owner). An error keeps a few words of its reason, because faint and grey are close. Stop means Ctrl-C first, and only a server started from the button is ever killed outright. The Vite logo stands for the first project's web app, whose interface is built with Vite, though the button runs the finished app.
- The new-project template (version 24) tells the assistant to write the server list once a server runs, with the command that worked. The alternative, a script that guesses it from the project's files, stays rejected (ADR 033).
- Declined from the second review: rewriting a look and its merge as one step (the row could flicker), and folding a small function into the drawing (no gain).

## How to pick this up cold

Never break: `CLAUDE.md`, "Never-break rules", is the full list, and `CONTRIBUTING.md` is the committed part of it (identity, trailers, branching). The ones that bite most: nothing reaches main without the owner's word; no attribution trailer, even if the tool adds one by default; stage named files only; no force-push; nothing private in this public repo; no `git checkout -- <file>`, `restore`, `reset --hard` or `clean -f` (copy a backup back instead).

```
scripts/gates --fast     # the fast gates, for each slice: one PASS or FAIL line per gate, exit 0 on pass; do not pipe it
scripts/gates            # every gate: before the owner's walk and before a merge
```

## Contents of the rest (read when the task needs it, one level down)

- Working rules: `docs/COLLABORATION_STANDARDS.md`, `docs/CODE_QUALITY_STANDARDS.md`. The process and its reasons: `docs/DEVELOPMENT_PROCESS.md`. Closing a slice: `docs/CLOSING_A_SLICE.md`. Procedures: `docs/sop/README.md`. Design: `docs/SPEC.md`. Decisions: `docs/decisions/README.md`. Traps and recipes: `docs/reference/GOTCHAS.md`
