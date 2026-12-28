---
name: closing-a-slice
description: Walks a finished slice of work through the project's closing checklist, with the go-back lines, until it is ready to commit. Use when the user says a slice, milestone or feature is done, asks to close it out, wrap up, or prepare it for review and commit.
---

# Closing a slice

The checklist lives in the project, not here: read `docs/CLOSING_A_SLICE.md` and follow it step by step. Copy its checklist into your working notes and tick it as you go, including its "return to" lines.

If the file is missing, the project has not adopted the template: say so and offer to run the template's `adopt.sh <project>` (the `template/` folder of the workflow repository). Do not improvise a different checklist.

Run commands the project already has (`scripts/gates`, `scripts/mutate.py`) instead of retyping them. Commit and push on the round's branch as the checklist says, unless you are a subagent building a slice: then report and commit nothing; nothing goes to main without the owner's word.
