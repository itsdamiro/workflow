---
type: decision
status: accepted
date: 2026-12-23
projects: [workflow]
concepts: [Session length, Handoff]
amends: [027]
supersedes: []
tags: [type/decision, status/accepted, project/workflow, topic/cost, topic/data-safety]
---

# 028 — One press clears the session and continues from the handoff, offered only when nothing would be lost

> **Summary.** The `ctx` mod draws a **Clear and continue** button above the prompt once a session has committed its handoff and nothing has changed since. A press checks again, runs `/clear` and submits "Read the handoff and continue." It saves the owner two steps at every close; the cost is a few git reads after each turn, and a button that depends on how Claude Code runs `/clear`.

## Context

- ADR 027 found that a mod can run `/clear` from outside the turn's own hooks, and proposed this button without building it. The owner, 2026-12-23: "I think the button will be helpful. I wanna test it, lets build it now."
- Starting fresh after a close takes two steps today: `/clear`, then asking the new session to read the handoff.
- ADR 027 proposed two conditions: a clean working tree, and the last commit of `docs/HANDOFF.md` on the current branch. The second is true of any project that commits its handoff, so it would show the button in every new session and also after work the handoff does not know about.
- `/clear` starts the session's own clock over (`startedAt`, the types of Claude Code 2.1.354), and no `session.start` follows it.

## Decision

1. **When it is offered.** All four hold, read after each turn of the main conversation: `git status` shows nothing modified or untracked; the files are the same as at the last commit of `docs/HANDOFF.md`; that commit is newer than the session's start; and no subagent is still at work. It is not drawn while a turn runs. The size does not matter: a slice can end at any size.
2. **What a press does.** It checks again, and a second press while it does so is ignored. If a check fails or cannot be run, or a turn started in the meantime, the button goes away with a short message and nothing is cleared. Otherwise it runs `/clear`, and submits the prompt only if a new session id took over.
3. **It never runs by itself.** Only a press starts it.

The criteria:

- **BTN-1.** Goal: starting fresh is one step. Mechanism: the button runs `/clear`, then submits the prompt as the owner's. Must not change: the status line and the line at red (ADR 027). Check: in the desktop app, close a slice and press it; the conversation empties and the assistant reads the handoff.
- **BTN-2.** Goal: no work is lost by a press. Mechanism: the checks of decision 1, made again at the press. Way back: a cleared conversation can still be resumed. Check: `claude plugin test adapters/claude/ctx`; the cases show no button for a changed file, for a commit after the handoff, outside a repository or while a subagent works, and no `/clear` when a file changed, a subagent started or a turn began after the button was drawn, nor a second one for a double press.
- **BTN-3.** Goal: it does not nag. Mechanism: the handoff commit must be newer than the session, and the end of a session, a typed `/clear` included, takes the button away. Check: open a new session, press the button, or type `/clear`; no button shows until the next close.

## Consequences

- Easier: the close and the fresh start follow each other, which is what the limits of ADR 001 ask for.
- Harder: three git reads after each turn of the main conversation, each stopped after three seconds and none taking git's index lock, in every project the mod loads in. One that commits no handoff stops at the first or second.
- Harder: a handoff committed by another session in the same folder also brings the button up here. The checks still hold, so nothing uncommitted is lost, but the conversation cleared may be about something else.
- Left open: Claude Code queues `/clear` until the session is idle. A message sent in the moment between the check and the clear can still have its turn cleared; the conversation can be resumed.
- Not checked by a script: that the desktop app draws the button and that `/clear` runs from a press. The owner pressed it there on 2026-12-23 (Claude Code 2.1.354): the conversation was cleared, and the new session's transcript marks the `/clear` and the prompt as sent by the mod (BTN-1).
- Commits that are not pushed do not hold the button back: `/clear` does not touch them.

## Alternatives rejected

- **Show it only from the yellow limit.** Fewer buttons, but a slice that closes early is the best moment to start fresh. Right if the button turns out to be in the way.
- **Remember the handoff commit seen at the start.** It needs stored state that a reload or a resume makes wrong. Right if the session's start time stops being reset by `/clear`.
- **Close the slice from the button too.** ADR 001 removed such a button. A close needs judgment and may stop on a failed gate. Right if closes become routine enough to run unwatched.
