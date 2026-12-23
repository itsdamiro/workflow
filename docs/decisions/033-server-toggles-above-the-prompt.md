---
type: decision
status: proposed
date: 2026-12-23
projects: [workflow]
concepts: [Portability]
amends: []
supersedes: []
tags: [type/decision, status/proposed, project/workflow, topic/architecture]
---

# 033 — A project's servers are switched on and off by their logos above the prompt

> **Summary.** A second mod, `servers`, draws one logo button for each server a project lists, at the right end of the row above the prompt. A press starts or stops that server. The work is done by a script with no Claude in it; the mod only draws and calls it. Servers run apart from the session, so they survive `/clear`, and nothing stops them but a press or a restart of the machine.

## Context

- The owner runs more than one server for a project (a web app and a Slack bot) and starts each by hand in a terminal. The ask was for "2 icon toggle buttons for on/off", with the official logos.
- The first choice was the top bar, then the sidebar. The app draws both, and the mod API of Claude Code 2.1.354 has no place in either: a mod draws in a fixed list of places. Of those, the row above the prompt is the one that always shows, takes real buttons and takes an SVG.
- Tried on 2026-12-23, headless, with 2.1.355: a server started from a mod in a session of its own (`start_new_session`) still answered after `/clear` and after the session ended.
- On the desktop, a mod's link opens `https:` addresses only, so a local site needs a button that opens the browser.
- The Slack server has no port. It is found by its process or not at all.

## Decision

1. **The list is a file in the project**, `.claude/servers.json`: for each server a `name`, a `logo`, a `command` as a list of words, and if it has one a `port`; `cwd` when it is not the project's folder. It is local-only, like everything in `.claude/`. No file, no buttons. Nothing is guessed: the contents page of the template (version 24) tells the assistant to write the file once a server runs, with the command that worked. The nearest one at or above the session's folder counts, up to but not including the home folder, so a worktree inside the project finds it.
2. **A script does the work**, `adapters/claude/servers/servers.py` (`status`, `start`, `stop`, `open`), Python standard library. It prints the state of every server as JSON. Another tool can use it unchanged (ADR 002).
3. **Three greys, no colours** (the owner: "3 grays will do"). The logo is one colour: full strength for on, half for off, a quarter for an error. An error also shows a few words of the reason, because off and error differ too little by shade alone. The colour is black in a light theme and white in a dark one, chosen inside the SVG.
4. **A server the mod did not start** shows as on when its process runs from the project's folder. Stopping it asks first.
5. **Stopping is Ctrl-C first** (SIGINT), then harder signals, and SIGKILL only for a server the script started.
6. **The logos** are the single-colour ones of Simple Icons 13 (CC0; the marks stay their owners'): Next.js, Vite, Slack. Any other name draws a plain server icon.

The criteria:

- **SRV-1.** Goal: see at a glance which servers run. Mechanism: decisions 1 and 3, in a row aligned to the right end. Must not change: the Clear and continue button and the status line. Way back: delete the project's file, or take the folder out of `CLAUDE_CODE_PLUGIN_DIRS`. Check: open a session in a project with the file; each server's logo shows, and in a project without it the row is absent.
- **SRV-2.** Goal: switch a server with one press. Mechanism: decision 2. Must not change: a second press, or a press in another session, never starts a second copy. Way back: press again. Check: press a dim logo; it turns bright and the port answers; press it again; the port is free.
- **SRV-3.** Goal: know why a server did not start. Mechanism: the last line of its output, cut to a few words. Check: with Slack switched off in the project's settings, press the Slack logo; it fades and the reason stands beside it.
- **SRV-4.** Goal: nothing the owner started is stopped by accident. Mechanism: decision 4. Check: start a server in a terminal; its logo is bright within ten seconds; a press asks, and "Keep it" leaves it running.
- **SRV-5.** Goal: servers outlive the session. Mechanism: a process session of their own. Check: start one, `/clear`, then close the session; the port still answers.
- **SRV-6.** Goal: open the site. Mechanism: a small arrow button beside a running server that has a port. Check: press it; the browser opens the address.

## Consequences

- Easier: one press in any session of the project, and the same state in all of them.
- Harder: a server left on stays on after Claude closes. The logo is the reminder, and only in that project's sessions.
- Harder: a project's file names commands that a press runs. That is the trust `npm run dev` already asks; nothing runs without a press.
- Harder: each open session of such a project looks at the processes every ten seconds.
- Harder: a server run from another checkout of the project does not show as on. Starting one then fails with "port in use".

## Alternatives rejected

- **A macOS menu bar app.** Always visible and tied to no session, but the owner called it overkill, and it adds an app to install. Right if servers are wanted without Claude open.
- **A side pane.** It has room for logs, but it takes width from the conversation. Right if reading a server's output becomes the point.
- **Coloured logos and red and green dots.** Drawn up first; the owner chose greys. Right if the greys prove hard to tell apart.
- **Guess the servers from `package.json`.** It finds a web server and never a Slack bot, so the file is needed anyway. Right if many projects have only a web server and nobody writes the file.
- **`.claude/launch.json`,** the app's own list. It describes previews with a port, and an entry without one could upset the app. Right if it gains servers with no port.
- **Keep the server as the mod's own child.** Less code, but it dies at every reload of the mod and at the end of the session.
