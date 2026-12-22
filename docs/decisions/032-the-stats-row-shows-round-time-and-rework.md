---
type: decision
status: accepted
date: 2026-12-23
projects: [workflow]
concepts: [Handoff]
amends: [014]
supersedes: []
tags: [type/decision, status/accepted, project/workflow, topic/observability, topic/cost]
---

# 032 — The stats row shows how long a round took and what changed after the walk's handoff

> **Summary.** The stats row gains two columns read from git alone: the time from a round's first commit to its merge, and the commits after the handoff for the walk that touch more than the handoff. They show slow rounds and rework without anyone keeping a log. Both are rough, and the record says how.

## Context

- The row says how many commits lay between two closes and how large the context was (ADR 014). It says nothing about how long a round took or whether the walk sent work back.
- Git has both, if a round is merged with a merge commit. "The handoff for the walk" can be found too: it is the first commit of the round whose `docs/HANDOFF.md` has a "Your walk" section that differs from the one on main.
- Tried on the last eight merges. Every round adds a commit after the walk that only rewrites the handoff, so counting all commits would report rework that did not happen. Leaving those out gives 0 for seven rounds and 4 for `round/clear-button`, which did change after its first handoff.

## Decision

1. Two columns are added at the end: "First commit to merge" and "Changed after the walk's handoff". Each round merged since the last row gives one value, by name; a dash means no round was merged, or no commit had a "Your walk".
2. Existing rows are never rewritten (ADR 014). A note with the old header gets a blank line and a new table under the old one.
3. Nothing is built until the owner accepts this record.

An example row, from real numbers, with the context size left as a dash:

| Day | Commit | Commits since the last row | First and last subject | Context at close | First commit to merge | Changed after the walk's handoff |
|---|---|---|---|---|---|---|
| 2026-12-23 | 64fcfd3d | 13 | `Offer one press to clear and continue…` → `Merge round/clear-button…` | – | clear-button 26 min | clear-button 4 |

- **MEASURE-1.** Goal: see slow rounds and rework at a glance. Mechanism: `scripts/stats_line.py` reads the merges since the last row. Must not change: existing rows, and the row's other columns. Check: run it with `--dry-run` on this repository; the row shows the numbers above for that merge.

## Consequences

- Easier: a round that took days, or came back from the walk with fixes, stands out.
- The time starts at the first commit, not at the start of work, and includes every hour spent waiting. It is good for comparing rounds, not for counting hours.
- Fixes made before the merge without a "Your walk" are not seen, and a fix after the merge counts in the next round.

## Alternatives rejected

- **Count every commit after the handoff.** Simpler, but it reports 1 for a round that had no rework. Right if the handoff stops being rewritten after the walk.
- **Write start and end times into the handoff.** More exact, but a person or a model has to keep it up. Right if the start of work matters more than the first commit.
- **A separate note.** Another file per project for two numbers. Right when a chart is built.

**Accepted by the owner** on 2026-12-23, in chat: the two columns, as in the example row.
