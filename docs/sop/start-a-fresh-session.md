# SOP: start a fresh session from a handoff

For any assistant. A long session re-reads its whole conversation on every message, so the cheap way to continue is to start fresh from the written handoff (ADR 001). This procedure covers when to do it and how to begin.

## When to restart

- A slice is closed (`docs/sop/handoff.md` is done).
- Or the session has grown long: soft limit about 150k tokens of context, hard limit about 200k. Finish the step you are on, then close the slice; do not restart halfway through an edit.
- Not while work is uncommitted and undescribed: write the state to a file first, or the next session cannot know it.

## Before you leave the old session

1. The slice's work is committed and pushed on the round's branch, or its state is written in `docs/HANDOFF.md` and that is pushed. A clone or a scratch folder on this machine is not a safe place for either.
2. `docs/HANDOFF.md` is rewritten. `/handoff` has already run `docs/sop/check-a-handoff.md` on it; run it again only if you edited the handoff afterwards.
3. Anything learned that the next session needs is in `docs/reference/GOTCHAS.md` or a decision record, not only in the conversation.

## Starting

1. Open a new session in the project folder. This is the moment to change model or effort: a prompt cache is commonly kept per model, so a model change mid-session makes the next message re-read the whole conversation uncached, while a fresh session has only the handoff to read. Some assistants keep the cache across an effort change, but a model change belongs at a slice boundary.
2. Read the project's contents page. Then find the active branch before reading the handoff: run `git fetch --prune`, read the "Active branch" line of main's copy (`git show origin/main:docs/HANDOFF.md`), and list the round branches that are not merged (`git branch -a --no-merged origin/main --list '*round/*'`). A round listed there is where the work is, whatever main says: switch to it. If there is none, cut the branch main names from the remote's main (`git switch -c round/<n> origin/main`), not from a local main that may be behind. If more than one is unmerged and main names none of them, ask the owner which.
3. Read `docs/HANDOFF.md` on that branch. Read nothing else until the task needs it.
4. Say back, in a few lines: the next action, what it is done when, what you must not do, and what waits on the owner. If any of those cannot be answered from the handoff, that is a defect in the handoff: tell the owner, and fix it after the task.
5. Run `scripts/gates --fast` (plain `scripts/gates` if `docs/.template-version` is below 22, where `--fast` runs nothing and exits 0) and `git status -sb`, and look at the last CI run on the branch, to see the real state before trusting the handoff's account of it. A red CI run is the first job.
6. Begin the next action. Do not re-derive decisions that a record already settles.

## Do not

- Paste the old conversation in. If something was worth carrying, it belongs in a file.
- Treat the handoff as proof: check a claim against the repository when the task depends on it.
