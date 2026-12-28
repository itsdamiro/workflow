# SOP: start a fresh session from a handoff

For any assistant. A long session re-reads its whole conversation on every message, so starting fresh from the written handoff is the cheap way to continue (ADR 001). It is the owner's choice: a session never stops by itself because it has grown long, but lets the tool compact and carries on (ADR 034). This procedure covers when a fresh start fits and how to begin.

## When to restart

- A slice is closed (`docs/sop/handoff.md` is done) and the owner wants a fresh session, for the cost or to change model. Under Claude Code the `ctx` mod shows the owner the size, yellow from about 150k tokens of context and red from about 200k (ADR 027).
- Or a session ended by itself.
- Not halfway through an edit.
- Not while work is uncommitted and undescribed: write the state to a file first, or the next session cannot know it.

## Before you leave the old session

1. The slice's work is committed and pushed on the round's branch, or its state is written in `docs/HANDOFF.md` and that is pushed. A clone or a scratch folder on this machine is not a safe place for either.
2. `docs/HANDOFF.md` is rewritten. Its "Last active" line gives the exact next step. After a full close, `docs/sop/check-a-handoff.md` has already run on it; run it again only if you edited the handoff afterwards.
3. Anything learned that the next session needs is in `docs/reference/GOTCHAS.md` or a decision record, not only in the conversation.

## Starting

1. Open a new session in the project folder. This is the moment to change model or effort: a prompt cache is commonly kept per model, so a model change mid-session makes the next message re-read the whole conversation uncached, while a fresh session has only the handoff to read. Some assistants keep the cache across an effort change, but a model change belongs at a slice boundary.
2. Check whether the owner is away (`docs/COLLABORATION_STANDARDS.md`, "When to ask"). Read the project's contents page, then find the round before reading the handoff: `git fetch --prune`, then `git branch -a --no-merged origin/main --list '*round/*'`. A round listed there is where the work is: switch to it. If there is none, cut the branch that main's handoff names from `origin/main`, not from a local main that may be behind. If there are several, take the one main's handoff names, else ask the owner.
3. Read `docs/HANDOFF.md` there, its "Last active" line first. If it names unfinished work and its time is recent, another session may still be on it: ask before taking over. "Slice closed" means it is free. Nothing resumes by itself; unattended resumption is deferred (ADR 019). Read nothing else until the task needs it.
4. Say back, in a few lines: the next action, what it is done when, what you must not do, and what waits on the owner. If any of those cannot be answered from the handoff, that is a defect in the handoff: tell the owner, and fix it after the task.
5. Run `scripts/gates --fast` (plain `scripts/gates` if `docs/.template-version` is below 22, where `--fast` runs nothing and exits 0) and `git status -sb`, and look at the last CI run on the branch, to see the real state before trusting the handoff's account of it. A red CI run is the first job.
6. Begin the next action. Do not re-derive decisions that a record already settles.

## Do not

- Paste the old conversation in. If something was worth carrying, it belongs in a file.
- Treat the handoff as proof: check a claim against the repository when the task depends on it.
