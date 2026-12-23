---
type: decision
status: accepted
date: 2026-12-23
projects: [workflow]
concepts: [Handoff]
amends: [022]
supersedes: []
tags: [type/decision, status/accepted, project/workflow, topic/consent, topic/data-safety]
---

# 029 — A plain push to a round's branch is not asked about

> **Partly replaced on 2026-12-24** by [026](026-away-and-back.md) (while the owner is away, the hook refuses the pushes it would otherwise ask about); this record stays as written.

> **Summary.** The git-safety hook lets `git push origin round/<name>` through without a prompt and asks about every other push. Pushing the round's branch is already part of a slice, so the prompt stopped the work without adding a decision. The cost is that such a push no longer pauses, so the diff has to be read before the commit.

## Context

- ADR 022 made the push to the round's branch part of each slice, with no go-ahead needed, and left the hook as it was: it asked before every push.
- The hook reads the text of a command. It does not know the current branch or a branch's upstream, so `git push` alone does not say where the commits go.
- One live copy of the hook serves every project on the machine (`template/install.sh` links it).

## Decision

1. The hook stays silent for one shape only: `git push`, the remote `origin`, and one or more branches named `round/<name>`. The only options it accepts are `-u` and, before `push`, `-C <path>`.
2. Every other push still asks, including any option, name or word in front of `git` that is not listed above: `git -c` and `GIT_DIR=x` can change what `origin` is. A plain force-push is still blocked.
3. The procedures give the exact command (`docs/CLOSING_A_SLICE.md`, step 9, and `docs/sop/handoff-full.md`, step 5), because the reason shown in a prompt reaches the owner and not the assistant.

Criteria:

- **PUSH-1.** The assistant pushes a slice without stopping the owner. Mechanism: `plain_round_push` in `template/hooks/git_safety.py`. Check: the round pushes in `ALLOW` of `template/hooks/test_git_safety.py` give `allow`.
- **PUSH-2.** Anything that could reach main, another remote or remove a branch still asks. Check: the commands in `ASK` of the same file give `ask`, a round push followed by a push to main in one command included.
- **PUSH-3.** What was blocked stays blocked. Check: the commands in `BLOCK` give `block`, a forced round push included.

## Consequences

- Easier: a slice closes without waiting for a click, and a prompt about a push now means something unusual.
- Harder: on a public repository nothing pauses between the commit and publication. Reading the diff before the commit (`docs/CLOSING_A_SLICE.md`, step 7) is the only check for private text.
- The hook answers for itself only. The assistant's own permission settings may still ask.

## Alternatives rejected

- **Ask git for the current branch, so that a bare `git push` passes on a round's branch.** The hook would run git on every push and would have to follow upstream and push settings, and a wrong reading publishes to main. Right if naming the branch proves to be a nuisance.
- **Allow every push that does not name main.** A bare `git push` names nothing and can reach main. Right never: the safe case is the one to list.
- **Allow it in the assistant's permission settings.** The hook's `ask` comes before those, and a setting covers one tool on one machine.

**Accepted by the owner** on 2026-12-23, in chat: a plain push to a `round/...` branch goes through without a prompt.
