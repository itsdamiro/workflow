# Handoff

> Rewrite at the close of every slice, under 60 lines. Volatile facts only. Committed since ADR 022 and this repository is public: no private names, no vault note names, no home paths.

Terms:

- "The vault" is the owner's Obsidian folder, a private git repository of its own; its path is in the local-only `CLAUDE.md`. "This repo" is the workflow project you are in.
- A "record" is a decision file (`docs/decisions/NNN-*.md`), cited as "ADR NNN"; a "card" is the vault note a script makes from it.
- A "gate" is one line of `scripts/gates.conf`, run by `scripts/gates`. A "slice" is one shippable step, closed by `docs/CLOSING_A_SLICE.md`. A "round" is the slices between two walks by the owner, on its own `round/...` branch. The "light close" ends a slice and the "full close" ends a round (`docs/sop/handoff.md`). A "mod" is a plugin that changes Claude Code's own interface.

## Now

- **Last active:** 2026-12-23 19:52; doing: nothing, a trial of the logos at the bottom of the chat waits for the owner to look at it; next: step 1 below.
- **Active branch:** `round/server-toggles`, cut from main, pushed. Three slices: the buttons, the template's line about them, and their move to a widget. ADR 033 (proposed), criteria SRV-1 to SRV-6.
- **What it is:** a second mod, `adapters/claude/servers`. It draws a logo for each server a project lists, in a small widget at the edge of the chat, and a press starts or stops it. `/servers` brings back a widget the owner closed.
- **The live copy:** the hook, the skills, the `ctx` mod and the Gemini command load from `../workflow-live`, a worktree on main (ADR 030). For the walk, the `servers` mod loads from this checkout, so keep it on the round's branch until the merge. The settings backup from before that is `settings.json.bak-1798020701`, beside the user settings.
- **Full gates:** all pass on the last code commit, started side by side by name: about 80 s, the longest gate. One after another they take longer. **Not checked by the assistant:** the finished widget has not been seen in the desktop app. Its tests pass, and `/servers` answers in a real session without a screen, with a list and without one.

## Next, in order

1. **The servers open as a tab; the owner wants them inside the chat** (SRV-1 fails, the rest of the walk waits). Two fixes are in and did not cure it: open three seconds after the first message, and `/servers` closes the pane first. The failing session did run both. In the app's code a widget also needs two switches that Anthropic sets from its side (`3320991044` and `1143149481` in the chunk that defines `YU`); with either off, every widget opens as a tab. Not confirmed: the trial widget did show earlier the same day. The owner's screenshot of the tab shows Close, Expand and the side panel button, and no Minimize, which depends on the same switches: so the app most likely makes no widgets now, and a mod cannot change that. The owner then chose the top left of the chat itself, and **that cannot be done**: the app cuts whatever a mod floats there at 14 lines above the message box (`docs/reference/GOTCHAS.md`, "A mod cannot draw at the top of the chat"). No trial was built. **The owner's choice now: at the bottom of the chat, right beside the app's left side panel**, in the empty margin (it takes no line, and it is gone when the window is too narrow for a margin). A trial with two pretend servers is in `~/.claude/dev-mods/`, in the one folder there that holds `servers-trial`. It loads by itself only in the session that made it; to show it in another, copy it into that session's mods folder (the `plugin-authoring` skill names it). Its own tests pass, clicks included, but nobody has seen it in the app yet. It is a `BesidePrompt` cell with a `Client`, the logos made of small boxes. Two sizes in it are guesses, `CELL_WIDTH` and `CELL_HEIGHT` in `hooks/logos.tsx`: correct them if the logos look stretched. Still open: where the reason of a failed start goes, as the margin is too narrow for words. On the owner's yes, build it into `adapters/claude/servers`. Then amend ADR 033 and SRV-1, and drop the pane and `/servers` if nothing needs them. Explain things to the owner without app terms.
2. The rest of the walk, below. `/code-review` of the two fixes (`git diff 4924a91 -- adapters/claude/servers`), not yet done, then the full gates. After the walk: `/handoff full`, then the merge on the owner's word. After it, move the live copy and change the `servers` path in `CLAUDE_CODE_PLUGIN_DIRS` to the one there (`README.md`, "Switch a project's servers on and off").
3. Bring each project from its template version to 24 when the owner next works in it: `docs/sop/adopt-the-template.md`, "Later". From version 21, update `scripts/gates` first.

## Your walk

In a new session in a project that has a `.claude/servers.json`. The first project has one, with its web app and its Slack server. The owner has seen the logos in the dark theme, in the old row, and a trial widget with pretend servers.

- SRV-1: a few seconds after the first message the widget opens by itself, small, with both logos, and nothing is above the prompt; the logos read well in the light theme too. Close the widget: it stays closed. Type `/servers`: it is back.
- SRV-2: press the grey Slack logo; it turns bright. This connects the real bot. Press again; it goes grey.
- SRV-3: switch Slack off in that project's settings and press its logo; it goes faint with the reason beside it, and the reason still reads in so small a box.
- SRV-4: if the web app was started from its logo, press it to stop it, then start it in a terminal. Press its logo; it asks first, and "Keep it" leaves it running.
- SRV-5: start Slack from its logo, then `/clear`; the logo is back within ten seconds, still bright.
- SRV-6: press the arrow beside the web logo; the browser opens the app.
- BTN-4, from the round before: when the assistant commits a handoff in the middle of work, no **Clear and continue** button shows; after the next close it does.

## Waiting on the owner

- A look at the trial beside the left side panel (step 1). After that, the walk above.

## Decisions made

- Three greys and no coloured dots (the owner). An error keeps a few words of its reason, because faint and grey are close. Stop means Ctrl-C first, and only a server started from the button is ever killed outright. The Vite logo stands for the first project's web app, whose interface is built with Vite, though the button runs the finished app.
- The new-project template (version 24) tells the assistant to write the server list once a server runs, with the command that worked. The alternative, a script that guesses it from the project's files, stays rejected (ADR 033).
- A widget the owner closes stays closed for that session, `/clear` included, until `/servers`. The alternative was to open it again after `/clear` or at the next look, which overrules the owner. In a terminal, which has no widgets, the same pane takes a pane's ordinary place. The alternative, keeping the old row there, is a second drawing for a place the owner does not work in.
- Declined from the second review: rewriting a look and its merge as one step (the row could flicker), and folding a small function into the drawing (no gain).

## How to pick this up cold

Never break: `CLAUDE.md`, "Never-break rules", is the full list, and `CONTRIBUTING.md` is the committed part of it (identity, trailers, branching). The ones that bite most: nothing reaches main without the owner's word; no attribution trailer, even if the tool adds one by default; stage named files only; no force-push; nothing private in this public repo; no `git checkout -- <file>`, `restore`, `reset --hard` or `clean -f` (copy a backup back instead).

```
scripts/gates --fast     # the fast gates, for each slice: one PASS or FAIL line per gate, exit 0 on pass; do not pipe it
scripts/gates            # every gate: before the owner's walk and before a merge
```

## Contents of the rest (read when the task needs it, one level down)

- Working rules: `docs/COLLABORATION_STANDARDS.md`, `docs/CODE_QUALITY_STANDARDS.md`. The process and its reasons: `docs/DEVELOPMENT_PROCESS.md`. Closing a slice: `docs/CLOSING_A_SLICE.md`. Procedures: `docs/sop/README.md`. Design: `docs/SPEC.md`. Decisions: `docs/decisions/README.md`. Traps and recipes: `docs/reference/GOTCHAS.md`
