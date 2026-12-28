---
type: decision
status: accepted
date: 2026-12-23
projects: [workflow]
concepts: [Handoff]
amends: [005, 021, 022]
supersedes: []
tags: [type/decision, status/accepted, project/workflow, topic/cost, topic/observability]
---

# 023 — A slice inside a round closes light, and the full close runs once, at the owner's walk

> **Added to on 2026-12-29** by [034](034-sessions-compact-and-a-coordinator-runs-the-round.md): the heartbeat is also current before every slice, and a coordinating session runs a round of two or more slices; this record stays as written.

> **Summary.** A slice in the middle of a round only commits, pushes and updates the handoff; the vault work, the full gates and a walk list come once, at the handoff for the owner's walk. A heartbeat line, worktrees for parallel work, checkable criteria and rounds of three to five remove the usual delays. The cost is that the vault hears about a round later.

## Context

Across rounds in a project using the template, most of the time was not lost to gates (reported by the owner, 2026-12-23). It was lost to:

- sessions that stopped, with nobody noticing for hours;
- assistants inventing their own parallel clones and merge scripts;
- rework from criteria that named an outcome loosely ("clearly visible"), or a mechanism that trapped the user;
- rounds of ten or more items, so that feedback came a day late;
- owner walks that started from nothing each time.

On version 21, every `/handoff` also ran the vault sync, the stats row, the pattern scan and the note proposals, for each slice. The owner's measure for this record: a slice in the middle of a round must read and do less than it did on version 21.

## Decision

1. **Heartbeat.** `docs/HANDOFF.md` has one line, "Last active: <time>; doing: <step>; next: <exact next step>". It is rewritten at every step that changes state (a commit, a gate run, a review, a merge) and before a session stops for any reason. A new session reads it first. Nothing resumes by itself: that stays deferred (ADR 019).
2. **Parallel work** uses git worktrees of the repository, one branch per slice, cut from the round's branch and rebased onto it. No hand-written merge scripts, and nothing kept only in a temp directory or outside the repository's worktrees. It is a never-break line; the recipe is in `docs/reference/CODE_REVIEW_STANDARDS.md`, "Parallel slices".
3. **Criteria** are written in `docs/CLOSING_A_SLICE.md` step 1: an ID, the user's goal, the mechanism and a Check a fresh reader can run. Seeing a mock before something visual is built joins the ask-list, so that ADR 021's one list stays the only one.
4. **Round size** is three to five criteria by default. More wait under "Next round" in the handoff, in the owner's order.
5. **The walk list.** At the handoff for the owner's walk only, the handoff gets "Your walk": one line per criterion, from its Check line, saying what to do and what to expect, in an order that flows.
6. **Two closes, redrawn.** This replaces the split in ADR 005 (amendment of 2026-10-09).
   - **Light**, for a slice inside a round: commit, push the round's branch, update the handoff and its heartbeat. `docs/sop/handoff.md` holds it, and it is what the slice checklist already ends with.
   - **Full**, once, at the handoff for the owner's walk: the full gates, the vault sync, the stats row, the pattern scan over the round's diff, the note proposals, the checks and the walk list. `docs/sop/handoff-full.md` holds it. No check in it is skipped.
   - The owner starts the full close, because it commits to the vault (ADR 020). An assistant that finishes a round's last slice closes light and says the round is ready for it.
   - On a project with no round branch every slice is its own round, so `/handoff` does there what it did before.

## Consequences

- **The measure.** What a slice in the middle of a round follows is the checklist plus the close procedure:

  | | Version 21 | Version 22 |
  |---|---|---|
  | Steps | 16 | 11 |
  | Lines (blank ones left out) | 50 | 48 |
  | Words | 2,589 | 1,665 |

  The words are given because lines here are not wrapped, so a line can hide a paragraph. The files a session reads at its start grew with this version, from 4,097 words to 4,694 (the contents page, the two standards, the handoff template and the fresh-session procedure). So a slice that has a session to itself goes from 6,686 words to 6,359, and slices that share a session save more. The heartbeat is not a step, but it is new work: one line rewritten a few times per slice.
- Harder: on a project with no round branch, plain `/handoff` reads two files where it read one (2,344 words, 1,685 before).
- Easier: one "continue" resumes a stopped session, and anyone can tell busy from stalled by the time in one line.
- Harder: the vault lags. The sync reads the default branch, so the full close at a walk writes the records of the round merged before it, and a round's own cards arrive at the next one.
- Harder: note proposals read only the messages of the session that runs the full close. Words the owner typed in an earlier session of the round are kept only if they went into a record or the handoff at the time, as the standards already ask.
- Open: the round size is the owner's estimate, not a measurement.

## Alternatives rejected

- **A watcher that restarts a stopped session.** It would end the unnoticed stops, but it needs a rule for what an unattended run may do (ADR 019). Right once that rule exists.
- **The full close on every slice, made faster.** Its cost is reading and judgment, not run time. Right for a project whose rounds are one slice long, which is what the no-round case does.
- **The full close after the merge, so the cards are current.** It would make the vault right sooner, but it adds a second stop for the owner after the walk. Right if the lag of one round starts to hurt.
- **A separate document for criteria.** One more file to read for every slice. Right if the rules outgrow five lines.

**Accepted by the owner** on 2026-12-23, in chat: the six items and the measure.
