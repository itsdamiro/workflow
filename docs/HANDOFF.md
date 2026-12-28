# Handoff

> Rewrite at the close of every slice, under 60 lines. Volatile facts only. Committed since ADR 022 and this repository is public: no private names, no vault note names, no home paths.

Terms:

- "The vault" is the owner's Obsidian folder, a private git repository of its own; its path is in the local-only `CLAUDE.md`. "This repo" is the workflow project you are in.
- A "record" is a decision file (`docs/decisions/NNN-*.md`), cited as "ADR NNN"; a "card" is the vault note a script makes from it.
- A "gate" is one line of `scripts/gates.conf`, run by `scripts/gates`. A "slice" is one shippable step, closed by `docs/CLOSING_A_SLICE.md`. A "round" is the slices between two walks by the owner, on its own `round/...` branch. The "light close" ends a slice and the "full close" ends a round (`docs/sop/handoff.md`). A "mod" is a plugin that changes Claude Code's own interface.

## Now

- **Last active:** 2026-12-29 04:50; doing: nothing, slice closed: a second `/away` keeps the first time (ADR 026, AWAY-6); next: step 1 below
- **Active branch:** `round/away-first-time`, one slice so far, not merged.
- **What the round brings:** `/away` typed while a flag is set keeps the first time and replaces the note. A gate, `away-test`, runs the command as it stands in `docs/sop/away.md`. No change to the template, so its version stays 27.
- **The live copy:** the hook, the skills, both mods (`ctx` and `servers`) and the Gemini commands load from `../workflow-live`, a worktree on main (ADR 030). It holds the previous round, so the away display is there for new sessions; this round's change is in use only after its merge.
- **Not confirmed:** the away display in the desktop app: it was seen in a real terminal session only, set and removed. A coordinating session on a real round (RUN-2). Both commands in Gemini CLI, and a run left alone with real work in it. From an earlier round: the Next.js logo in the app, and the message there for a server list that cannot be read.
- **Full gates:** about 30 s side by side by name (`scripts/gates <name>` in parallel, 2026-12-29), about 75 s one after the other. CI runs them on each push.

## Next, in order

1. The owner's word on the merge of `round/away-first-time`. Then finish it as in `CONTRIBUTING.md`, "Branching", the last item included.
2. The owner, in a new session of the desktop app: type `/away` and look for "Away since" in the status line; type `/back`, and the line goes within ten seconds.
3. The owner names the next round's criteria. It is run by a coordinating session if it has two or more slices (ADR 034, RUN-2).
4. Bring each project from its template version to 27 when the owner next works in it: `docs/sop/adopt-the-template.md`, "Later". From version 21, update `scripts/gates` first.

## Next round

Nothing yet.

## Waiting on the owner

- The merge of `round/away-first-time`. Recommendation: merge.

## Decisions made

- The note is the one typed last: a second `/away` with no note removes the earlier note, because "back around 6" may no longer hold. Alternative: keep the earlier note.
- A flag left from an absence that ended without `/back` also keeps its time, so the next report covers more than it has to. Alternative: ask which time to use.

## How to pick this up cold

Never break: `CLAUDE.md`, "Never-break rules", is the full list, and `CONTRIBUTING.md` is the committed part of it (identity, trailers, branching). The ones that bite most: nothing reaches main without the owner's word; no attribution trailer, even if the tool adds one by default; stage named files only; no force-push; nothing private in this public repo; no `git checkout -- <file>`, `restore`, `reset --hard` or `clean -f` (copy a backup back instead).

```
scripts/gates --fast     # the fast gates, for each slice: one PASS or FAIL line per gate, exit 0 on pass; do not pipe it
scripts/gates            # every gate: before the owner's walk and before a merge
```

## Contents of the rest (read when the task needs it, one level down)

- Working rules: `docs/COLLABORATION_STANDARDS.md`, `docs/CODE_QUALITY_STANDARDS.md`. The process and its reasons: `docs/DEVELOPMENT_PROCESS.md`. Closing a slice: `docs/CLOSING_A_SLICE.md`. Procedures: `docs/sop/README.md`. Design: `docs/SPEC.md`. Decisions: `docs/decisions/README.md`. Traps and recipes: `docs/reference/GOTCHAS.md`
