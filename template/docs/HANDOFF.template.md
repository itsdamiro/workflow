# Handoff

> Copy to `docs/HANDOFF.md`. Rewrite it at the close of every slice, under 60 lines. It is committed: no private names, no home paths. It holds only what is **volatile**: where the work stands, what is next, what waits on the owner. Durable things do not live here: a decision is an ADR, a recipe or a trap is in `docs/reference/`, a number (test count, commit hash) is whatever `git log -1` and `scripts/gates` say today. Prose that copies those goes stale. Name things one way throughout (one term per concept).

## Now

- **Last active:** [time, e.g. 2026-01-15 14:20]; doing: [step]; next: [exact next step] *(the heartbeat: rewrite it before every slice, at every commit, gate run, review and merge, and before stopping for any reason; while the owner is away it ends with "Owner away since [time]")*
- **Active branch:** `round/<n>` [main's copy is how a new session finds it; the round's last handoff writes "`round/7` until it is merged, then `round/8`", or "then none"]
- **Working on:** [one line: the slice or task, and its decision record]
- **Done when:** [the acceptance check, one line]
- **Full gates:** [how long the last full run took, its slowest gate and the date, e.g. "11 min, browser 8 min, 2026-01-15"; and whether CI is green on the last push. If it is red, fixing it is the next action]

## Next, in order

1. [the next slice, with its decision record]
2. [then]
3. [then]

## Next round

- [criteria beyond this round's three to five, and new work for later, in the owner's order; read at each slice boundary]

## Your walk

*(Only in the handoff for the owner's walk, written by the full close; delete the section otherwise.)*

1. [what to do] → [what to expect] (SAVE-1)
2. [the next criterion's Check line, in an order that flows from one screen to the next]

## Waiting on the owner

- [a decision only the owner can make, with the options and your recommendation]
- None. *(Write "None." when there is nothing: an empty section reads as forgotten.)*

## Parked for the owner

*(Only for what came up while the owner was away, ADR 026 of the workflow repository; delete the section when it is empty.)*

- [a question from the ask-list that nobody could answer: the options, your recommendation, and what waits for it. `/back` reports it; it leaves once answered]

## Decisions made

- [one line per judgment call made without asking: what was chosen, and the alternative; marked "(away)" if the owner was away. The owner reviews these at the close and accepts or reverses each; a line stays until they have answered (ADR 021 of the workflow repository).]
- None.

## New since the last handoff

- [a trap or a fact learned this session that the next one needs. At the close, move each to `docs/reference/GOTCHAS.md` or an ADR and delete it here.]

## How to pick this up cold

```
scripts/gates --fast     # the fast gates, for each slice; a failure shows its last lines
scripts/gates            # every gate: before the owner's walk and before a merge
git log --oneline -5     # what just landed
git status -sb           # whether anything is uncommitted or unpushed
```

## Contents of the rest (read when the task needs it, one level down)

- Working rules: `CLAUDE.md`, `docs/COLLABORATION_STANDARDS.md`, `docs/CODE_QUALITY_STANDARDS.md`
- How a slice is closed: `docs/CLOSING_A_SLICE.md`. The whole process and its reasons: `docs/DEVELOPMENT_PROCESS.md`
- Traps and recipes: `docs/reference/GOTCHAS.md`. Code rules, read only when the task changes or reviews code: `docs/reference/CODE_REVIEW_STANDARDS.md`
- Decisions: `docs/decisions/`
- Why the project exists: `docs/VISION.md` *(if the project has one)*

## Check this file

A fresh session reads only this file and the pointers above, then answers: what is next, how do I run the gates, what must I not do, what is waiting on the owner. Every wrong or hesitant answer is a line to fix here (see the `checking-a-handoff` skill).
