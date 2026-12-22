# Handoff

> Rewrite at the close of every slice, under 60 lines. Volatile facts only. Committed since ADR 022 and this repository is public: no private names, no vault note names, no home paths.

Terms:

- "The vault" is the owner's Obsidian folder, a private git repository of its own; its path is in the local-only `CLAUDE.md`. "This repo" is the workflow project you are in.
- A "record" is a decision file (`docs/decisions/NNN-*.md`), cited as "ADR NNN"; a "card" is the vault note a script makes from it.
- A "gate" is one line of `scripts/gates.conf`, run by `scripts/gates`. A "slice" is one shippable step, closed by `docs/CLOSING_A_SLICE.md`. A "round" is the slices between two walks by the owner, on its own `round/...` branch. The "light close" ends a slice and the "full close" ends a round (`docs/sop/handoff.md`). A "mod" is a plugin that changes Claude Code's own interface.

## Now

- **Last active:** 2026-12-23 05:30; doing: nothing, slice closed: the owner approved the merge of `round/quiet-push` on 2026-12-23; next: step 1 below.
- **Active branch:** `round/quiet-push` until it is merged, then none; the next work starts a new `round/<name>` from main.
- **Working on:** nothing. The round holds two slices. The git-safety hook lets a plain `git push origin round/<name>` through without a prompt (ADR 029). The full close's steps and the vault-path lookup are each kept in one file, `docs/sop/handoff-full.md`, and the template is on version 23.
- **Full gates:** about 65 s in one run (2026-12-23); `vault-sync-test` and `close-slice-test` are the slowest. The live hook and the live mod load from this checkout, so whatever branch it is on is the one in use.

## Next, in order

1. If `git branch -a --no-merged origin/main --list '*round/*'` still lists `round/quiet-push`, merge it with a merge commit, push main and delete the branch: the owner said yes on 2026-12-23. The full close (`/handoff full`: the vault sync, the stats row, the pattern scan) has not run for this round; the owner starts it, and `docs/sop/handoff-full.md` says how it goes after a merge.
2. Carry out the owner's answers to the questions under "Waiting on the owner", each yes as a slice on a round's branch.
3. Bring each project from its template version to 23 when the owner next works in it: `docs/sop/adopt-the-template.md`, "Later". From version 21, update `scripts/gates` first.

## Your walk

Merged before the walk, on the owner's word; these can still be tried.

- PUSH-1: in a Claude Code session, let the assistant run `git push -u origin round/<name>` on the next round's branch. Expect no question from the git-safety hook; Claude Code's own permission settings may still ask.
- PUSH-2: ask it to run `git push --dry-run origin main`, which sends nothing. Expect a question that says to confirm the push; answer no.
- PUSH-3 (a forced push stays blocked) has nothing to see by hand; the hook's tests cover it.

## Waiting on the owner

- Whether ADR 005 and ADR 021 get a one-line pointer to ADR 022 and 023, which replace their wording on commit, push and the two closes. The owner asked on 2026-12-23 whether this is standard practice and has not said yes. Recommendation: yes, one line each and no rewriting.
- Whether the git-safety hook should also read a command that follows a single `&`. Today `sleep 1 & git push origin main` passes unread, and so would any blocked command there; it was so before this round. Recommendation: yes, as its own slice with tests.

## Decisions made

- Both slices are on one round branch, not one each; the alternative was two branches, two walks and two merges.
- The hook lets through only `git [-C <path>] push [-u] origin round/<name>`. The alternative also took `HEAD:round/<name>`, `--quiet` and the long option names, which no procedure uses.
- The trim had no `/code-review`: it changes prose and the example lines of `template/scripts/gates.conf.template`. The hook slice had both reviews, and their findings on it are fixed.

## How to pick this up cold

Never break: `CLAUDE.md`, "Never-break rules", is the full list, and `CONTRIBUTING.md` is the committed part of it (identity, trailers, branching). The ones that bite most: nothing reaches main without the owner's word; no attribution trailer, even if the tool adds one by default; stage named files only; no force-push; nothing private in this public repo; no `git checkout -- <file>`, `restore`, `reset --hard` or `clean -f` (copy a backup back instead).

```
scripts/gates --fast     # the fast gates, for each slice: one PASS or FAIL line per gate, exit 0 on pass; do not pipe it
scripts/gates            # every gate: before the owner's walk and before a merge
claude plugin test adapters/claude/ctx   # the mod's tests, by hand; if `claude` is not found, see docs/reference/GOTCHAS.md, "Validate and test a mod"
```

## Contents of the rest (read when the task needs it, one level down)

- Working rules: `docs/COLLABORATION_STANDARDS.md`, `docs/CODE_QUALITY_STANDARDS.md`. The process and its reasons: `docs/DEVELOPMENT_PROCESS.md`
- Closing a slice: `docs/CLOSING_A_SLICE.md`. Procedures: `docs/sop/README.md`. Design: `docs/SPEC.md`. Decisions: `docs/decisions/README.md`. Traps and recipes: `docs/reference/GOTCHAS.md`
