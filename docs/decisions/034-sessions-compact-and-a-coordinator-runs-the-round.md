---
type: decision
status: accepted
date: 2026-12-29
projects: [workflow]
concepts: [Session length, Handoff]
amends: [001, 023, 027]
supersedes: []
tags: [type/decision, status/accepted, project/workflow, topic/cost, topic/observability]
---

# 034 — A session never stops for its context size, and a coordinating session runs each round

> **Summary.** A session lets the tool compact its conversation and carries on, with the heartbeat line current so that nothing is lost. A round of two or more slices is run by a coordinating session that gives each slice to a fresh subagent. The cost is more tokens per round, for a session that does not fill.

## Context

- Reported by the owner, 2026-12-29, from one round in a project using the template: after this change one session ran for about 20 hours without stopping; in the day before it, the session had stopped twice. It is one round in one project, not a measurement of either half alone.
- ADR 001 measured that long conversations are where the tokens go, and turned down relying on compaction alone because it loses detail. Since then ADR 023 added the heartbeat, ADR 022 the pushed branch, and ADR 021 the logged decisions, so what compaction could lose is already in files.
- ADR 027 had the `ctx` mod tell the assistant, at 200k tokens, to close the slice and say that a fresh session is due. `docs/sop/start-a-fresh-session.md` said the same. Both make a session stop while there is work left.
- A session that builds every slice itself fills with file contents and test output that the next slice does not need.

## Decision

1. **No voluntary stop for the context limit.** The session lets the tool compact and carries on. The heartbeat line of `docs/HANDOFF.md` (ADR 023) is current before every slice and after every commit, and is the first thing read after a compaction; the two standards and the closing checklist are read again after it, because the rules came from files that the compaction may have dropped. The wording that told a session to stop near its limit is removed, the `ctx` mod's line to the assistant included. The owner may still start a fresh session at any close.
2. **A round of two or more slices has a coordinating session.** It gives each slice to a fresh subagent with a full brief: the criterion, its Check, the files and the closing checklist. The subagent builds the slice and reports, with each choice it made; it commits nothing, and what a gate or a review finds goes back to it. The coordinator keeps the handing out, the reviews, the gates, the commits, the push of the round's branch and `docs/HANDOFF.md`. A single small slice may be done directly. A tool without subagents works through the slices in one session, and decision 1 holds there too.
3. **New work for later** goes under "Next round" in `docs/HANDOFF.md`, which is read at each slice boundary. There is no separate queue file.

Criteria:

- **RUN-1.** Goal: a long session is not told to stop. Mechanism: the `prompt.submit` hook of the `ctx` mod is removed. Must not change: the size in the status line, and the Clear and continue button. Check: `scripts/gates mod-test`; one case sends a prompt far past the old limit, and it arrives as typed.
- **RUN-2.** Goal: a round outlasts one context. Mechanism: decisions 1 and 2, written in `docs/CLOSING_A_SLICE.md` and `docs/COLLABORATION_STANDARDS.md`. Check: in the next round of two or more slices, each slice is built by its own subagent, and the session goes on after a compaction without the owner.
- **RUN-3.** Goal: a slice in the middle of a round reads no more than before (ADR 023). Check: `wc -w docs/CLOSING_A_SLICE.md docs/sop/handoff.md` totals no more than 1,682, its total before this record.

## Consequences

- Easier: a round goes on without the owner restarting it, and the coordinator's own conversation holds briefs and reports instead of every file.
- Harder: more tokens per round. Each subagent reads the standards, the brief and the code from nothing, and the coordinator reads the diff again to review it. How much more was not measured.
- Harder: a brief that leaves something out gives a slice built on a guess. The coordinator's review is where that has to show.
- A session that is never cleared is re-read in full on every message up to the point where the tool compacts, which is the cost ADR 001 measured. The coordinator keeps it small; a session that builds everything itself does not.
- The status line still says "close after this slice" and "clear now". Those words are for the owner, who may want the cheaper fresh start; the assistant is not told.
- Each compaction costs one more reading of the handoff, the two standards and the checklist. The owner asked for a current heartbeat; reading the rules again is the assistant's addition.
- It depends on the tool compacting by itself. With that switched off, a full session ends, and the heartbeat is what the next one starts from.

## Alternatives rejected

- **Keep closing at the limit and have the owner clear the session.** Cheapest per message (ADR 001), but the work waits until the owner is there. Right when tokens cost more than the waiting.
- **Keep the mod's line and have it say "bring the heartbeat up to date".** The standards already ask for that at every commit, and the line would be added to every prompt past the limit. Right if heartbeats are found out of date after a compaction.
- **A subagent for every slice, a single small one included.** The brief and the second reading cost more than a small slice does. Right if small slices keep growing.
- **The subagents commit their own slices.** Fewer steps for the coordinator, but a slice would reach the branch before anyone else had read it. Right if the review moves to after the commit.
- **A separate queue file for later work.** A second list of what is next, which can disagree with the handoff. Right if sessions often write to the handoff at the same moment.

**Accepted by the owner** on 2026-12-29, in the request that asked for this record.
