---
type: decision
status: accepted
date: 2026-12-23
projects: [workflow]
concepts: [Portability]
amends: []
supersedes: []
tags: [type/decision, status/accepted, project/workflow, topic/architecture]
---

# 033 — A project's servers are switched on and off by their logos beside the chat

> **Summary.** A second mod, `servers`, draws one logo for each server a project lists, at the bottom of the chat, right beside the app's left side panel. A click starts or stops that server. The work is done by a script with no Claude in it; the mod only draws and calls it. Servers run apart from the session, so they survive `/clear`, and nothing stops them but a click or a restart of the machine.

## Context

- The owner runs more than one server for a project (a web app and a Slack bot) and starts each by hand in a terminal. The ask was for "2 icon toggle buttons for on/off", with the official logos.
- The first choice was the top bar, then the sidebar. The app draws both, and the mod API of Claude Code 2.1.354 has no place in either: a mod draws in a fixed list of places. Of those, the row above the prompt and a pane opened as a widget both take real buttons and an SVG.
- The row was built first. The owner used it and found that it takes too much space, then tried a widget with pretend servers and approved it at 14 px. The finished widget opened as a full tab: the app makes widgets only while two switches of Anthropic's are on, and a mod cannot turn them on.
- The owner then chose the top left of the chat. The app cuts whatever a mod floats over the chat at 14 lines above the message box, so that place is out of reach (`docs/reference/GOTCHAS.md`). The bottom left was tried with pretend servers in the app, and the owner approved it ("perfect").
- The place beside the message box takes boxes, text and a region that hears the pointer. It takes no button and no SVG.
- Tried on 2026-12-23, headless, with 2.1.355: a server started from a mod in a session of its own (`start_new_session`) still answered after `/clear` and after the session ended.
- On the desktop, a mod's link opens `https:` addresses only, so a local site needs a button that opens the browser.
- The Slack server has no port. It is found by its process or not at all.

## Decision

1. **The list is a file in the project**, `.claude/servers.json`: for each server a `name`, a `logo`, a `command` as a list of words, and if it has one a `port`; `cwd` when it is not the project's folder. It is local-only, like everything in `.claude/`. No file, no buttons. Nothing is guessed: the contents page of the template (version 24) tells the assistant to write the file once a server runs, with the command that worked. The nearest one at or above the session's folder counts, up to but not including the home folder, so a worktree inside the project finds it.
2. **A script does the work**, `adapters/claude/servers/servers.py` (`status`, `start`, `stop`, `open`), Python standard library. It prints the state of every server as JSON. Another tool can use it unchanged (ADR 002).
3. **Three greys, no colours** (the owner: "3 grays will do"). The logo is one colour, a grey of the theme: `text` for on, `subtle` for off, `promptBorder` for an error, and `inactive` while a server starts or stops. The reason of a failure is a short message of the app (a toast), as the margin has no room for words. It comes when a server goes from on or starting to an error, so also when one ends by itself later. A list that cannot be read is said the same way, once, while there is no logo to press. The logos are 14 px, one above the other, one column from the left edge of the chat, floated there from a `BesidePrompt` cell of no size, so they take no line and no width. Each is drawn from small boxes on a grid of 28 by 28, which `make_shapes.py` makes from the logo's path. When the margin is three columns or less nothing is drawn, and below six the arrow is left out.
4. **A server the mod did not start** shows as on when its process runs from the project's folder. Stopping it asks first.
5. **Stopping is Ctrl-C first** (SIGINT), then harder signals, and SIGKILL only for a server the script started.
6. **The logos** are the single-colour ones of Simple Icons 13 (CC0; the marks stay their owners'): Next.js, Vite, Slack. Any other name draws a plain server icon.
7. **There is nothing to open or close.** The logos show while the project lists servers, and follow the list within a turn. The pane and the `/servers` command of the earlier drafts are gone.

The criteria:

- **SRV-1.** Goal: see at a glance which servers run. Mechanism: decisions 1, 3 and 7. Must not change: the Clear and continue button, the status line, and the width and height of the chat. Way back: delete the project's file, or take the folder out of `CLAUDE_CODE_PLUGIN_DIRS`. Check: open a session in a project with the file; each server's logo shows at the bottom left of the chat, and in a project without it there is none. Make the window narrow until the margin is gone: the logos go too, and come back when it is wide.
- **SRV-2.** Goal: switch a server with one press. Mechanism: decision 2. Must not change: a second press, or a press in another session, never starts a second copy. Way back: press again. Check: press a dim logo; it turns bright and the port answers; press it again; the port is free.
- **SRV-3.** Goal: know why a server did not start, or why it ended by itself. Mechanism: the last line of its output, cut to a few words. Check: with Slack switched off in the project's settings, press the Slack logo; it fades and a short message gives the reason.
- **SRV-4.** Goal: nothing the owner started is stopped by accident. Mechanism: decision 4. Check: start a server in a terminal; its logo is bright within ten seconds; a press asks, and "Keep it" leaves it running.
- **SRV-5.** Goal: servers outlive the session. Mechanism: a process session of their own. Check: start one, `/clear`, then close the session; the port still answers.
- **SRV-6.** Goal: open the site. Mechanism: a small arrow beside a running server that has a port. Check: press it; the browser opens the address.

## Consequences

- Easier: one press in any session of the project, and the same state in all of them.
- Harder: a server left on stays on after Claude closes. The logo is the reminder, and only in that project's sessions.
- Harder: a project's file names commands that a press runs. That is the trust `npm run dev` already asks; nothing runs without a press.
- Harder: each open session of such a project looks at the processes every ten seconds.
- Harder: a server run from another checkout of the project does not show as on. Starting one then fails with "port in use".
- Harder: a terminal, VS Code and the phone show no logos. The script works there by hand. The owner works in the desktop app.
- Harder: in a narrow window there are no logos, and so no switch.
- Harder: the logos cannot be reached with the keyboard or a screen reader, because the app hides that place from both.
- Harder: the app does not say how large a character cell is, so two sizes in `hooks/logos.tsx` are fitted to the owner's screen. With another font size a logo may look stretched.
- Harder: a new logo needs a run of `make_shapes.py`, on a Mac.

## Alternatives rejected

- **A macOS menu bar app.** Always visible and tied to no session, but the owner called it overkill, and it adds an app to install. Right if servers are wanted without Claude open.
- **The row above the prompt.** Always in view, with real buttons and the exact logos, but it takes a whole line for two small logos (the owner). Right if the logos are missed in narrow windows.
- **A widget.** Built, and dropped: with Anthropic's switches off it opens as a full tab. Right if the app makes widgets for everyone.
- **A side pane.** It has room for logs, but it takes width from the conversation. Right if reading a server's output becomes the point.
- **Coloured logos and red and green dots.** Drawn up first; the owner chose greys. Right if the greys prove hard to tell apart.
- **Guess the servers from `package.json`.** It finds a web server and never a Slack bot, so the file is needed anyway. Right if many projects have only a web server and nobody writes the file.
- **`.claude/launch.json`,** the app's own list. It describes previews with a port, and an entry without one could upset the app. Right if it gains servers with no port.
- **Keep the server as the mod's own child.** Less code, but it dies at every reload of the mod and at the end of the session.
