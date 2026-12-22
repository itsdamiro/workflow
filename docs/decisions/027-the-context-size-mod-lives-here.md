---
type: decision
status: proposed
date: 2026-12-23
projects: [workflow]
concepts: [Session length]
amends: [001]
supersedes: []
tags: [type/decision, status/proposed, project/workflow, topic/cost, topic/observability]
---

# 027 — The context-size mod lives in this repository, and at the hard limit it tells the assistant too

> **In plain words.** The small light that shows how long a session has grown is now kept with the rest of the workflow, so it cannot be lost with one folder. Its yellow message says to close after the current step of work. When it turns red, the assistant is told as well, and asked to finish up, hand over and say that a fresh session is due.

> **Summary.** The `ctx` status-line mod moves from an unversioned folder to `adapters/claude/ctx`, which becomes its only copy. Yellow (150k) reads "close after this slice"; red (200k) stays "clear now" and also adds one line for the assistant to each prompt. It never blocks a prompt. The cost is that the live mod follows whatever branch this checkout is on.

## Context

- The mod existed only in the owner's Claude configuration folder, outside git, with no remote. All four of its files were read before the copy: nothing private is in them.
- ADR 001 (amendment of 2026-10-20) removed the session guard and noted that nothing reminds the owner to close at a threshold. The mod shows the size to the owner and says nothing to the assistant.
- "Clear soon" does not say when. The limits in `docs/sop/start-a-fresh-session.md` are meant to be acted on at the end of a slice, not halfway through an edit.
- ADR 026, on the unmerged branch `round/plain-words`, adds a settings hook with the same purpose, from 150k. It is not installed yet. Numbers 024 to 026 are taken by that branch, so this record is 027.
- A mod can attach text to a prompt that the assistant reads: a `prompt.submit` hook passes it on as `context` (the types of Claude Code 2.1.354).

## Decision

1. **One copy.** `adapters/claude/ctx` holds the mod. The `CLAUDE_CODE_PLUGIN_DIRS` value in the user settings names that folder, and the old folder goes once a new session has shown the status line. Both steps wait for the owner to see the plan.
2. **Wording.** Yellow reads "close after this slice", red "clear now". The limits do not change: 150k and 200k, or 75% and 90% of a smaller window.
3. **The assistant's line.** At red, and only then, each prompt carries one line: the size, and to finish the current step, close the slice with the handoff and tell the owner a fresh session is due. A size that cannot be read adds nothing, and the prompt goes through.
4. **Clearing from a mod is a spike only.** A throwaway test finds out whether a mod can run the built-in `/clear`. The answer is written below; nothing is built from it in this round.

The criteria:

- **MOD-1.** Goal: the mod cannot be lost, and there is one copy to edit. Mechanism: the folder in this repository, named by the setting. Must not change: what the status line shows, apart from MOD-2. Way back: put the old value of the setting back from its backup. Check: open a NEW session; the status line shows the size.
- **MOD-2.** Goal: yellow says when to act. Mechanism: the text after the number. Must not change: the limits, small windows included. Check: `claude plugin test adapters/claude/ctx` passes, with a case for each message on a large and on a small window.
- **MOD-3.** Goal: the assistant raises the hard limit by itself. Mechanism: one `context` entry added to the prompt at red. Must not change: the prompt's own text, any context already on it, and that the prompt is sent. Check: the same command; the cases show the line at red, no line just below it, and the prompt sent when the size cannot be read.
- **MOD-4.** Goal: know whether a "Clear and continue" button is possible. Mechanism: `$.command.run({ command: 'clear' })` in a throwaway mod. Check: the output is shown to the owner, whichever way it goes.

## Consequences

- Easier: the mod has history, a remote and tests beside it.
- Harder: the live mod is whatever this checkout holds. On a branch without the folder, a new session has no status line, so the checkout stays on this round's branch until the merge.
- Harder: the mod's tests need the `claude` program, which the CI runner does not have. They are run by hand and are not a line in `scripts/gates.conf`, because a gate that skips itself where the program is missing cannot fail there.
- Open: if ADR 026's hook is installed as well, the assistant gets two lines at red. One of them should go before both are live.

## What the spike found (2026-12-23)

- **In the test runner it cannot be answered.** `claude plugin test` rejects the call with "no implementation for command.run": nothing stands beneath the mod there.
- **In a real session it works.** A throwaway mod ran in a headless Claude Code 2.1.354 session. After the first turn it called `$.command.run({ command: 'clear' })` and then `$.prompt.submit(...)`. The clear resolved, the session ended with reason `clear`, a new session id took over, the conversation went from two messages to one, and the prompt entered the new session.
- **The call must come from outside the turn's own hooks.** The types say it rejects inside a hook the turn waits on. The spike used a short timer; a button's press handler is the likely place and was not tried.
- **Not shown:** the desktop app, which draws the button, and a model's answer after the clear, because the throwaway session was not signed in.

**Proposed, not built: "Clear and continue".** A button above the prompt, offered only when the working tree is clean and the last commit of `docs/HANDOFF.md` is on the current branch. On press it checks both again, runs `/clear`, then submits "read the handoff and continue". If either check fails or cannot be run, there is no button; if the clear is refused, nothing is submitted. It never runs by itself. It needs its own record, and its first criterion is a press in the desktop app.

## Alternatives rejected

- **A link from the old folder to the repository.** No setting would change, but the path in the settings would hide where the mod really is. Right if other tools start to depend on the old path.
- **A copy step in `template/install.sh`.** It keeps two copies that can drift. Right if the mod is ever installed on a machine without this checkout.
- **Tell the assistant at yellow too.** Yellow means the slice can still finish, and the owner sees it. Right if sessions keep running from yellow into red.
- **Block the prompt at red.** It would stop a session in the middle of an edit. Right only if the line is measured and found ignored.
