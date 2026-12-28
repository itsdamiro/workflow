---
type: decision
status: accepted
date: 2026-12-24
projects: [workflow]
concepts: [Handoff]
amends: [021, 029]
supersedes: []
tags: [type/decision, status/accepted, project/workflow, topic/consent]
---

# 026 — `/away` and `/back` tell a session whether the owner can answer

> **Summary.** `/away` writes one small file on the machine and `/back` deletes it. While the file exists a session never waits on a question: it takes its own recommendation and logs it, or parks what is the owner's to decide and goes on. The cost is that more is decided before the owner sees it, and that forgetting `/back` keeps it so.

## Context

- The owner's reason, 2026-12-24: a session cannot tell whether the owner is there, so it either waits hours on a question or guesses silently, and runs left overnight stall on one prompt.
- ADR 021 already splits decisions into a short list that waits for the owner and everything else, which is decided and logged. What is missing is what to do with a listed decision when nobody can answer.
- ADR 029 already lets a plain push to a `round/...` branch through without a prompt. The git-safety hook blocks a force-push, but it *asks* about a push to main and every other push. At night that question is the prompt that stalls the run.
- ADR 023 set a measure: a slice in the middle of a round must not read more than before.

## Decision

1. **The flag** is one file per machine, outside any repository: `$WORKFLOW_AWAY_FILE`, by default `~/.config/workflow/away`. It holds when it was set, the owner's note if there is one ("back around 6"), and the path of the procedure, so that a session in any project finds the rules from the flag alone. Only the owner's `/away` writes it and only their `/back` removes it. Both are a Claude Code skill and a Gemini command of a few lines that point at the procedure (ADR 002).
2. **When a session looks:** at its start, at every slice boundary and before any question. The rule is in `docs/COLLABORATION_STANDARDS.md`, "When to ask", which a session reads once, with a reminder in the slice checklist's last step.
3. **While away** (`docs/sop/away.md`, read only when the flag is set): never wait on a question. A choice outside the ask-list is decided as recommended and logged under "Decisions made" with the alternative. A choice on the list is never guessed: it goes under "Parked for the owner" in the handoff with a recommendation, and the work moves to the next item. Nothing merges to main, nothing is deleted, nothing outside the round's branch is changed. The owner is notified only when the run is done, stuck, or blocked on a parked decision. The heartbeat line says "Owner away since <time>".
4. **The hook.** While the flag is set, every push the hook would ask about is refused instead, with a message that gives the plain form and says to park the rest. The plain round push goes through and a force-push is blocked, both as before. The flag only makes the hook stricter: it allows nothing that was not allowed already, so a flag set by mistake cannot open a way to main.
5. **`/back`** removes the flag and reports, short: what was done, each decision made while away to confirm or reverse, and each parked question with its recommendation.

Criteria:

- **AWAY-1.** A run left alone does not stop at a push. Mechanism: `owner_away` in `template/hooks/git_safety.py`. Check: with the flag set, every command in `ASK` of `template/hooks/test_git_safety.py` gives `block`, and every round push in `ALLOW` still gives `allow`.
- **AWAY-2.** The owner's return puts everything back. Check: with the flag removed, the commands in `ASK` give `ask` again.
- **AWAY-3.** Both commands exist in both tools after one run of the installer. Check: `template/test_install.sh` finds the two skill links and the two Gemini commands, each pointing at a procedure that exists.
- **AWAY-4.** A slice with the owner present reads no more than before. Check: `wc -w docs/CLOSING_A_SLICE.md docs/sop/handoff.md` totals no more than 1,682, its total before this record.

## Consequences

- Easier: a run left overnight goes on to the next item, and the owner comes back to one short list.
- Harder: a wrong call can have more built on it before it is seen. Forgetting `/back` leaves every session on the machine in this mode; the time in the heartbeat line is the hint.
- The flag is for the whole machine, but the report of `/back` covers the project it is run in. Another project's decisions wait in its own handoff.
- A session that has already stopped at a question does not notice the flag, because it looks only while it runs. `/away` reminds the owner to answer it before leaving.
- A project on a template before version 25 has standards that do not mention the flag, so its sessions still wait on a question; only the hook, which is shared, changes there. It ends when the project is brought up to date.
- The hook covers git only. A permission prompt of the assistant's own can still stop a run, and under Gemini CLI, which has no hook here and asks before each shell command, the procedure is all there is.
- The files a session reads at its start grow by a few lines. The rules themselves are not among them.

## Alternatives rejected

- **Leave the hook asking about a push to main while away.** Closest to "as now", but the question is what stalls the run. Right if a tool could answer its own prompt with a refusal after a time.
- **Let the hook allow more while away.** Nothing needs it: a round's push already passes. Right if a slice comes to need another harmless command that the hook asks about.
- **A flag per project.** The owner is away from all of them at once, and would have to set each. Right if the owner starts to work in one project while another runs alone.
- **Guess from the time since the last message.** Reading for an hour looks the same as being asleep. Right never as the only sign.
- **An end time after which the flag lapses.** "Back around 6" is a hope, and a session would start waiting again at 6. Right if `/back` is often forgotten.
- **A script for setting and reading the flag.** It would wrap one write, one read and one delete. Right if the file gains fields that have to be parsed.

**Accepted by the owner** on 2026-12-24, in the request that asked for it. Refusing the pushes that the hook used to ask about (decision 4) is the assistant's reading of "main stays refused", and is listed for the owner in the handoff.

## Amendment (2026-12-29): the status line shows that the owner is away

The owner forgot whether away mode was on: it was visible only in a file and in the handoff's heartbeat line. The owner asked to show it, not to add a button.

**Decision.** While the flag exists, the `ctx` mod (ADR 027) adds "Away since <date, time>" to the status line, after the size, with the owner's note in brackets if there is one. Without the flag it adds nothing. It looks at the start of a session, after each turn and every ten seconds, so a session that sits idle shows it too. The mod only reads the flag. `/away` and `/back` each begin their reply with the new state.

- **AWAY-5.** Goal: the owner sees at a glance whether away mode is on, in every session. Mechanism: the mod reads `$WORKFLOW_AWAY_FILE`, by default `~/.config/workflow/away`, the same file the git-safety hook looks for. Must not change: the size, its colours and its words, and the Clear and continue button. Way back: `/back`. Check: `scripts/gates mod-test`, whose cases cover the flag set, not set, set and removed while a session is idle; then type `/away` in one session and look at another within ten seconds.

**Consequences.** One small file read every ten seconds in each open session. Only Claude Code shows it: Gemini CLI has no such mod, so there the reply to the command is the only sign. A flag file with no time in it reads "Away", because the hook goes by the file's existence alone.

**Alternatives rejected.** A button that shows and switches the state: more to build, and the commands already switch it. Right if typing them turns out to be the obstacle. Looking only after a turn: cheaper, but an idle session, the one the owner comes back to, would show the old state.

## Amendment (2026-12-29): a second `/away` keeps the first time

`/away` was typed while a flag from nine hours earlier was still set. The new flag replaced it, so `/back`, which reports from the time in the flag, would have left out what was done in those hours. The owner approved the change on 2026-12-29.

**Decision.** `/away` typed while a flag exists keeps the "Away since" line of that flag and writes the rest anew. A flag with no time in it gets the present time. The note is the one typed last: `/away` with no note removes the earlier one.

- **AWAY-6.** Goal: `/back` reports on the whole absence, however often `/away` was typed. Mechanism: the command in `docs/sop/away.md`, "`/away`: set it". Must not change: the first `/away`, the format of the flag, which the `ctx` mod reads, and that only the owner sets it. Way back: `/back`, then `/away`, starts from the present time. Check: `scripts/gates away-test`, which runs the command as it stands in the procedure.

**Consequences.** If the owner came back without typing `/back`, the next `/away` counts from the earlier absence, and the report covers more than it has to. That is the safer mistake: nothing is left out.

**Alternatives rejected.** Leave it: the report is short by the part the owner has not seen. Keep both times: a second field for the mod and the procedure to read, with nothing that uses it. Keep the earlier note when none is typed: "back around 6" may no longer hold, and there would be no way to remove it without `/back`.
