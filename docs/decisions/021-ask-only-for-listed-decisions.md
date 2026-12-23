---
type: decision
status: accepted
date: 2026-12-09
projects: [workflow]
concepts: [Handoff]
amends: []
supersedes: []
tags: [type/decision, status/accepted, project/workflow, topic/consent]
---

# 021 — The assistant asks only for decisions on a short list, and logs the rest for review at the close

> **Partly replaced on 2026-12-23** by [022](022-tiered-gates-and-a-branch-per-round.md) (committing and pushing a round's branch left the list in decision 1; reaching main stays on it) and [023](023-light-slices-and-a-full-close-at-the-walk.md) (seeing a mock before something visual is built joined it); this record stays as written. **Added to on 2026-12-24** by [026](026-away-and-back.md): while the owner is away, a listed decision is parked in the handoff, not waited for.

> **Summary.** One list in the collaboration standards names the decisions that wait for the owner, and each project adds its own in its `CLAUDE.md`. Everything else the assistant decides, carries out and logs in the handoff, and the owner reviews the log and the slice's proposed records at the close. The owner answers far fewer questions; the cost is that a wrong call is found after it was built.

## Context

- The owner, 2026-12-09, on the questions asked during a slice: "98% of the time, im aggreeing into it and im just clicking what claude is recommending."
- Nine places in the template tell the assistant to stop and check: `CODE_QUALITY_STANDARDS.md` §0 (ask 1 to 3 questions, state the steps first, confirm scope) and §10 (ask before large changes); `COLLABORATION_STANDARDS.md`, "Disciplined execution" and "Evidence-based grounding"; `CLOSING_A_SLICE.md` steps 1 and 7; `docs/sop/write-an-adr.md` steps 5 and 7; and "ask rather than guess" in `CLAUDE.template.md` and `GEMINI.template.md`. Read together they push toward asking more than any one of them says, though §0 warns that over-asking is a way of stalling.
- `CODE_QUALITY_STANDARDS.md` §12 picks the enforcement layer by what one violation costs. The irreversible actions (destructive git, `git add .`, a trailer, a force-push) are blocked by the git-safety hook, so most of the questions left guard choices that can be undone.
- Every slice is "one decision record's worth" (`CLOSING_A_SLICE.md`), and write-an-adr step 5 holds the code until the owner accepts the record, so every slice opens with at least one question.
- The sync already makes a card for a `proposed` record and marks it so (`scripts/vault_sync.py`, `STATUSES`).

## Decision

1. **One list.** `COLLABORATION_STANDARDS.md` gains "When to ask". Ask, and wait for a yes, before: changing an accepted record; adding, removing or upgrading a dependency; a change that touches most of the repository at once; proposing a new concept note for the vault (ADR 017); rewriting git history; committing or pushing (once per slice, with the proposed split); acting on a reference the files and the recent conversation cannot resolve. A project adds its own items under "Owner decides" in its `CLAUDE.md`, and the templates carry that section empty. No other file adds to the list; the places named in Context point to it.
2. **Decide and log.** Outside the list the assistant decides and goes on. Each judgment call is one line under "Decisions made" in `docs/HANDOFF.md`: what was chosen and what the alternative was. A call that outlives the slice also goes in the slice's record.
3. **Records go ahead as proposed.** A record that decides something on the list waits for the owner's yes, as now. Any other record is written `status: proposed`, and the code starts; the owner accepts or reverses it at the close. The record is still written before its code.
4. **Review at the close.** `/handoff` step 6 reports the "Decisions made" lines and the records still proposed. The owner accepts them or names what to reverse; a reversal is the next slice. The lines stay in the handoff until the owner has answered. A kind of call the owner reverses twice joins the list.
5. **The close fits the slice.** `CLOSING_A_SLICE.md` gains two sizes. A small slice changes no behaviour a test would pin (prose, docs, user-facing copy, comments), needs no record and runs steps 3, 7, 8 and 9. Every other slice runs all nine.
6. **Plans are written, not approved.** "State the implementation steps before executing" becomes "write them into the working notes, then proceed" (`CODE_QUALITY_STANDARDS.md` §0, `COLLABORATION_STANDARDS.md`, "Disciplined execution").
7. **Follows, on acceptance:** in `template/docs/`, `COLLABORATION_STANDARDS.md`, `CODE_QUALITY_STANDARDS.md` (also fixing §0's pointer to §2, which moved to `docs/reference/CODE_REVIEW_STANDARDS.md`), `CLOSING_A_SLICE.md`, `sop/write-an-adr.md` and `HANDOFF.template.md`; `template/CLAUDE.template.md` and `GEMINI.template.md`; `docs/sop/handoff.md` step 6; `template/VERSION` to 21. Then this repository's local `CLAUDE.md` and `AGENTS.md`, and `adopt.sh <project> --check` in each project when the owner next works in it.

## Consequences

- Easier: a slice runs from record to close with questions only for listed decisions, and the owner reads the judgment calls together at the close, not one at a time in the middle of work.
- Harder: a wrong call is found after it was built and costs a reversal slice. The handoff carries one more section, and a proposed record may sit committed between closes; it is marked `proposed` in the repository and on its card.
- Open: the list is a starting guess. The owner reported how often they say yes, not which questions drew a no, so the list starts from the template's existing hard stops and grows by rule 4.

## Alternatives rejected

- **Keep asking, with shorter questions.** Each question still stops the work, and a 98% yes rate says the stop buys little. Right if the owner starts saying no often.
- **A hook or gate that limits questions.** Asking is a wording-tier rule under §12; a script cannot judge whether a question was needed. Right if the wording fails to change behaviour.
- **The whole list in each project's `CLAUDE.md`.** The shared items would drift between projects. Right if projects differ so much that nothing is shared.
- **No owner acceptance of records at all.** The owner stays the one who accepts; moving acceptance to the close removes the stop without removing the owner. Right if the close review turns into a rubber stamp too.

## Open for the owner

- The list in decision 1: strike or add items.
- Decision 3 is the largest change: code starts on a proposed record. The other choice keeps acceptance before code, and each slice still opens with one question.

**Accepted by the owner** on 2026-12-09, in chat, as written, with the order: the template first, then Kiln.
