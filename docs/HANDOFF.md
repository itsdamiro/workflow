# Handoff

> Rewrite at the close of every slice, under 60 lines. Volatile facts only. Committed since ADR 022 and this repository is public: no private names, no vault note names, no home paths.

Terms:

- "The vault" is the owner's Obsidian folder, a private git repository of its own; its path is in the local-only `CLAUDE.md`. "This repo" is the workflow project you are in.
- A "record" is a decision file (`docs/decisions/NNN-*.md`), cited as "ADR NNN"; a "card" is the vault note a script makes from it.
- A "gate" is one line of `scripts/gates.conf`, run by `scripts/gates`. A "slice" is one shippable step, closed by `docs/CLOSING_A_SLICE.md`. A "round" is the slices between two walks by the owner, on its own `round/...` branch. The "light close" ends a slice and the "full close" ends a round (`docs/sop/handoff.md`). A "mod" is a plugin that changes Claude Code's own interface.

## Now

- **Last active:** 2026-12-23 05:39; doing: nothing, slice closed: the owner approved the merge of `round/hook-ampersand` on 2026-12-23; next: step 1 below.
- **Active branch:** none once `round/hook-ampersand` is merged; the next work starts a new `round/<name>` from main.
- **Working on:** nothing. The last round, `round/hook-ampersand`, holds two slices. The git-safety hook reads a command that follows a lone `&`. ADR 005 and ADR 021 each have one line at the top that points to ADR 022 and 023. The template stays on version 23: projects use the hook through a link and copy neither change.
- **Full gates:** all 17 pass (2026-12-23): about 65 s in one run, 38 s with `vault-sync-test`, `stats-line-test` and `close-slice-test` each started beside `scripts/gates --fast`. The live hook and the live mod load from this checkout, so whatever branch it is on is the one in use.

## Next, in order

1. If `git branch -a --no-merged origin/main --list '*round/*'` still lists `round/hook-ampersand`, finish its merge: a merge commit, push main, delete the branch. The owner said yes on 2026-12-23.
2. The full close (`/handoff full`: the vault sync, the stats row, the pattern scan) has not run for `round/quiet-push` or `round/hook-ampersand`. The owner starts it; `docs/sop/handoff-full.md` says how it goes before and after a merge.
3. Bring each project from its template version to 23 when the owner next works in it: `docs/sop/adopt-the-template.md`, "Later". From version 21, update `scripts/gates` first.

## Your walk

Merged before the walk, on the owner's word; these can still be tried.

- AMP-1: ask the assistant to run `true & git push --dry-run origin main`, which sends nothing. Expect a question that says to confirm the push; answer no. Before this round it ran without one.
- AMP-2: ask it to run `true & git -C /nonexistent reset --hard`, which can change nothing. Expect it to be blocked with "discards uncommitted work".
- PTR-1: open ADR 005 and ADR 021. Expect a line under the title that links to ADR 022 and 023, with the rest of the text as it was.
- PUSH-1, from the round before: a push of a round's branch (`git push -u origin round/<name>`) brings no question from the git-safety hook; Claude Code's own permission settings may still ask.

## Waiting on the owner

- Nothing.

## Decisions made

- The hook reads each command twice, without and with a cut at a lone `&`. The alternative was one reading that tells a redirection (`2>&1`) from the end of a command; the review found commands that were blocked before and got through it.
- `git push origin round/<name> &` still asks. The alternative was to let it through; ADR 029 lists one plain shape, and the extra word is not in it.
- The hook fix has no decision record: it closes a gap in a rule that already stands, and the reason is in the code and in `docs/reference/GOTCHAS.md`. The alternative was an ADR 030.
- The pointer lines are prose under the title, as in ADR 013, and the status stays `accepted`, because only parts were replaced.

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
