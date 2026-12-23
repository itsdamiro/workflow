# Handoff

> Rewrite at the close of every slice, under 60 lines. Volatile facts only. Committed since ADR 022 and this repository is public: no private names, no vault note names, no home paths.

Terms:

- "The vault" is the owner's Obsidian folder, a private git repository of its own; its path is in the local-only `CLAUDE.md`. "This repo" is the workflow project you are in.
- A "record" is a decision file (`docs/decisions/NNN-*.md`), cited as "ADR NNN"; a "card" is the vault note a script makes from it.
- A "gate" is one line of `scripts/gates.conf`, run by `scripts/gates`. A "slice" is one shippable step, closed by `docs/CLOSING_A_SLICE.md`. A "round" is the slices between two walks by the owner, on its own `round/...` branch. The "light close" ends a slice and the "full close" ends a round (`docs/sop/handoff.md`). A "mod" is a plugin that changes Claude Code's own interface.

## Now

- **Last active:** 2026-12-23 16:48; doing: the owner's walk of `round/button-waits`: BTN-4 is built, reviewed twice, committed and pushed; next: the owner says whether to merge.
- **Active branch:** `round/button-waits` until it is merged, then none. It holds one criterion, BTN-4 (ADR 028, amendment): the **Clear and continue** button waits until the handoff says the slice is closed.
- **Merged:** `round/live-copy`, on the owner's word on 2026-12-23, and the live copy moved to that merge. The hook, the skills and the scripts of that round are in use.
- **The live copy:** the hook, the skills, the mod and the Gemini command load from `../workflow-live`, a worktree on main (ADR 030), so this round's button is in use only after its merge and the step after it. The settings backup is `settings.json.bak-1797980209`, beside the user settings.
- **Full gates:** they run side by side and the slowest takes about 25 s. CI runs them on each push.

## Next, in order

1. The owner says whether to merge `round/button-waits` ("Your walk"). The merge is a merge commit; it is done when main is pushed and the branch is deleted locally and on GitHub (`CONTRIBUTING.md`, "Branching"). Do not merge before that word.
2. After the merge, move the live copy: `CONTRIBUTING.md`, "Branching", last item.
3. Bring each project from its template version to 23 when the owner next works in it: `docs/sop/adopt-the-template.md`, "Later". From version 21, update `scripts/gates` first.

## Your walk

- BTN-4, before the merge: ask the assistant to run `adapters/claude/ctx/run_tests.sh`. Expect every line to pass, "no button: a pause for an answer" and "no button: a handoff that names a step in progress" among them.
- BTN-4, in the app, after the merge and the move of the live copy, in a new session: when the assistant commits a handoff in the middle of work, no **Clear and continue** button shows; after the next close it does. Nobody has seen this in the app yet.

## Waiting on the owner

- The merge of `round/button-waits`: step 1 above. Recommended: merge, because the two sides of the rule are tested and a miss costs only a typed `/clear`.
- Accept or reverse the lines under "Decisions made". Recommended: accept them.

## Decisions made

- BTN-4: the button accepts "doing: nothing,", one word, then "closed" or "merged". The alternative, the exact words "slice closed", would have hidden it in projects that name the slice there ("R1-02 closed").
- BTN-4: declined from the review, a hint about the closing words in the handoff template: the standards file that travels with it already gives them, and a change there means a new template version for every project.

## How to pick this up cold

Never break: `CLAUDE.md`, "Never-break rules", is the full list, and `CONTRIBUTING.md` is the committed part of it (identity, trailers, branching). The ones that bite most: nothing reaches main without the owner's word; no attribution trailer, even if the tool adds one by default; stage named files only; no force-push; nothing private in this public repo; no `git checkout -- <file>`, `restore`, `reset --hard` or `clean -f` (copy a backup back instead).

```
scripts/gates --fast     # the fast gates, for each slice: one PASS or FAIL line per gate, exit 0 on pass; do not pipe it
scripts/gates            # every gate: before the owner's walk and before a merge
```

## Contents of the rest (read when the task needs it, one level down)

- Working rules: `docs/COLLABORATION_STANDARDS.md`, `docs/CODE_QUALITY_STANDARDS.md`. The process and its reasons: `docs/DEVELOPMENT_PROCESS.md`. Closing a slice: `docs/CLOSING_A_SLICE.md`. Procedures: `docs/sop/README.md`. Design: `docs/SPEC.md`. Decisions: `docs/decisions/README.md`. Traps and recipes: `docs/reference/GOTCHAS.md`
