---
type: decision
status: accepted
date: 2026-12-23
projects: [workflow]
concepts: [Source of truth]
amends: [027]
supersedes: []
tags: [type/decision, status/accepted, project/workflow, topic/architecture, topic/data-safety]
---

# 030 — The hook, the skills and the mod in use load from a second checkout that stays on main

> **Summary.** A git worktree beside this folder, `workflow-live`, holds main and nothing else. The links in the Claude Code configuration folder and the mod setting point there, so work in progress here is never what runs. It costs one command after each merge.

## Context

- The git-safety hook, three skills and the `ctx` mod load from this checkout today. While a round is open, every session on the machine, in every project, runs that round's unfinished version (ADR 027, Consequences).
- Git allows a branch in one worktree at a time, and this folder is on main between rounds. The second checkout therefore holds main's commit without the branch (a detached head).
- `template/install.sh` makes every link from the folder it is run from, so running it from the second checkout moves them all, the Gemini command included. It does not touch the mod setting, `CLAUDE_CODE_PLUGIN_DIRS`.

## Decision

1. Create it, from this folder: `git worktree add --detach ../workflow-live main`.
2. Run `../workflow-live/template/install.sh --dry-run`, show the owner the output, then run it without the option.
3. Back up the user settings file, then change `CLAUDE_CODE_PLUGIN_DIRS` to the `adapters/claude/ctx` folder of `workflow-live`.
4. `CONTRIBUTING.md`, "Branching", gets the step after a merge: `git -C ../workflow-live checkout --detach main`. Nothing is edited or committed in that folder.

Steps 2 and 3 change the owner's settings and wait for a yes.

- **LIVE-1.** Goal: what runs is never work in progress. Mechanism: decision 1 to 4. Must not change: what the hook, the skills and the status line do. Way back: run `template/install.sh` from this folder and put the settings backup back. Check: switch this folder to another branch, open a new session; the status line shows the size, and `git push --dry-run origin main` still brings the hook's question.

## Consequences

- Easier: a round can break the hook or the mod without touching any other session.
- Harder: a change to either is tried in use only after its merge. To try it earlier, start one session with the setting pointed here.
- Harder: a forgotten step 4 leaves the old version running, with no sign of it. The next merge's step corrects it.

## Alternatives rejected

- **Copy the files into the configuration folder.** Copies drift and have no history (ADR 027 refused the same). Right on a machine without this repository.
- **Keep this folder on main and do rounds in worktrees.** Nothing would need repointing, but one habit slip puts unfinished work back in use, and a new worktree lacks the local-only files. Right if parallel rounds become normal.
- **Update the second checkout from a git hook after each merge.** No step to forget, but it is one more unversioned script on the machine. Right if the step is forgotten once.

**Accepted by the owner** on 2026-12-23, in chat: the second checkout, the links and the mod setting moved to it.
