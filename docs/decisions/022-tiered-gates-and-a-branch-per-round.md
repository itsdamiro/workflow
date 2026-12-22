---
type: decision
status: accepted
date: 2026-12-23
projects: [workflow]
concepts: [Handoff]
amends: [019]
supersedes: []
tags: [type/decision, status/accepted, project/workflow, topic/cost, topic/data-safety, topic/consent]
---

# 022 — Gates have a fast tier for each slice, and each round of work has its own pushed branch

> **Partly replaced on 2026-12-23** by [029](029-a-plain-push-to-a-round-branch-is-not-asked-about.md) (the git-safety hook no longer asks about a plain push to a round's branch); this record stays as written.

> **Summary.** A slice runs the fast gates and its own tests, then is pushed to the round's branch, where CI runs every gate while the next slice starts; the full gates pass before the owner's walk and before a merge. The handoff is committed and travels on the branch. Waiting drops and a lost machine loses little; the cost is that a slow failure is found one slice late.

## Context

- In a project using the template, one slice waited about 45 minutes on the full gates run locally. Its browser tests ran one at a time and the assistant was idle meanwhile (reported by the owner, 2026-12-23).
- In the same project, work in progress was kept in clones outside the repository, and a reboot deleted it. The rule "commit and push only on the owner's go-ahead" left finished slices on one machine until the owner answered.
- CI already runs every gate on every push, on any branch (ADR 019, `template/ci/gates.yml`: `on: push` has no branch filter). The local full run repeated work a push would have started elsewhere.
- `docs/HANDOFF.md` was treated as local-only, so a new clone had the code and not the state of the work.
- `scripts/gates` had one tier: every gate, or gates named by hand.

## Decision

1. **A tier per gate.** In `scripts/gates.conf` the tier follows the gate's name: `lint fast | . | ruff check .`. It is `fast` or `full`; a gate with none is `full`, so an existing list keeps its meaning. Any other word stops the run with exit 2. `scripts/gates --fast` runs only the fast gates and can be combined with names. A name that is not in the list, or a run that matches no gate, also exits 2, because a pass that did not check what was asked is not a pass.
2. **What is fast:** format and Markdown checks, the record check, lint, typecheck, unit tests, and a small smoke set the project names as one gate. Beside the tier, each slice runs the tests of what it touched. `docs/CLOSING_A_SLICE.md`, "The two tiers", defines both.
3. **When each tier runs.** Per slice: `scripts/gates --fast`, the slice's own tests and the fresh review. Before every handoff for the owner's walk and before any merge to main: the full gates, either run locally or as a green CI run of that exact commit, which is the same command on a clean checkout. No gate is skipped or loosened; a slow one moves to the full tier, never out of the list.
4. **Faster full gates are the project's work.** The template cannot split a suite it has never seen, so `docs/reference/CODE_REVIEW_STANDARDS.md` says how to time the gates and split slow suites across workers, and the handoff template has a line for the full run's time.
5. **A branch per round.** The assistant works on `round/<n>` or `round/<name>`, cut from main. A slice is committed and pushed to that branch once its fast tier passes. CI runs the full gates there while the next slice starts, and a red run is the next slice's first job.
6. **The go-ahead rule.** Committing to the round's branch and pushing it is part of the slice and is not asked for. Nothing reaches main without the owner's word: the owner merges the round after the walk, or tells the assistant to, with a merge commit, so that git can tell a merged round from an open one. This replaces "committing or pushing (once per slice, with the proposed split)" in ADR 021, decision 1. On a project with no round branch, running `/handoff` is still the go-ahead ADR 005 made it.
7. **Memory on the branch.** `docs/HANDOFF.md` is a committed project file, with no private names and no home paths. Main's copy names the active branch in one line, and a new session looks for that branch before it reads the handoff. The vault's path moves to the project's contents page, which stays local-only with the tool folders. The vault sync is unchanged: it reads the default branch, so a round's records reach the vault after the merge.
8. **The process is written down** in `docs/DEVELOPMENT_PROCESS.md`, which travels with the template.

## Consequences

- Easier: a slice closes in the time of the fast tier, the slow suites run while work goes on, and a reboot costs at most the slice in hand.
- Harder: a failure only a slow gate can see arrives after the next slice has begun. A red run therefore comes before new work, and the walk waits for a full green.
- Harder: the handoff is now as public as its repository, so it is read for private names before each commit.
- The git-safety hook still asks the owner to confirm every push, a round's branch included. This record does not loosen it.
- Open: `adopt.sh` never edits a project's files, so a project on version 21 marks its own fast gates and stops ignoring its own handoff; `adopt.sh --check` names both.

## Alternatives rejected

- **Keep the full gates on every slice and only make them faster.** Splitting suites helps, but the assistant still waits on whatever is left. Right for a project whose full run takes about a minute: it marks every gate fast.
- **Choose the tests to run from the diff, by script.** It needs a dependency map for each language, and a wrong map skips a test in silence. Right if one language's own tool does it reliably; it then becomes that project's fast gate.
- **A fourth field for the tier.** A command may contain `|`, so a trailing field cannot be told from a pipe, and a leading one breaks every existing list. Right if the list moves to a structured format.
- **Push every slice straight to main.** Simplest, and CI would still run, but main would hold work the owner has not walked. Right for a repository where nobody relies on main.
- **Keep the handoff local and copy it to the vault.** It keeps private words private, but the state of the work then lives apart from the branch it describes. Right if a project's handoff cannot be written without private facts.

**Accepted by the owner** on 2026-12-23, in chat: the four parts of the decision and the process document.
