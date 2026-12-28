# Handoff

> Rewrite at the close of every slice, under 60 lines. Volatile facts only. Committed since ADR 022 and this repository is public: no private names, no vault note names, no home paths.

Terms:

- "The vault" is the owner's Obsidian folder, a private git repository of its own; its path is in the local-only `CLAUDE.md`. "This repo" is the workflow project you are in.
- A "record" is a decision file (`docs/decisions/NNN-*.md`), cited as "ADR NNN"; a "card" is the vault note a script makes from it.
- A "gate" is one line of `scripts/gates.conf`, run by `scripts/gates`. A "slice" is one shippable step, closed by `docs/CLOSING_A_SLICE.md`. A "round" is the slices between two walks by the owner, on its own `round/...` branch. The "light close" ends a slice and the "full close" ends a round (`docs/sop/handoff.md`). A "mod" is a plugin that changes Claude Code's own interface.

## Now

- **Last active:** 2026-12-29 03:35; doing: nothing, slice closed: ADR 034 and the away display are built and reviewed; next: the owner's word on the merge, step 1 below. Owner away since 2026-12-25 02:08
- **Active branch:** `round/away-trial` until it is merged, then none. Its name is from its first commit; it holds two slices.
- **What it holds:** ADR 034 (a session lets the tool compact and carries on; a coordinating session runs a round of two or more slices), template version 26. The amendment of ADR 026 (the status line says "Away since" while the flag exists), template version 27.
- **The live copy:** the hook, the skills, both mods (`ctx` and `servers`) and the Gemini commands load from `../workflow-live`, a worktree on main (ADR 030). Until the merge and the step after it, sessions still get the old line that tells them to close at 200k tokens, and no away display.
- **Not confirmed:** the away display in the desktop app: it was seen in a real terminal session only, set and removed. A coordinating session on a real round (RUN-2). `/back` as a typed command, both commands in Gemini CLI, and a run left alone with real work in it. From an earlier round: the Next.js logo in the app, and the message there for a server list that cannot be read.
- **Full gates:** about 30 s side by side by name (`scripts/gates <name>` in parallel, 2026-12-29), about 75 s one after the other. CI runs them on each push.

## Next, in order

1. On the owner's yes: merge `round/away-trial` and move the live copy (`CONTRIBUTING.md`, "Branching"). No skill or command was added, so the installer need not run again.
2. In a session opened after that: the status line shows "Away since" while the flag is set; `/back` begins its reply with the new state, and the line goes within ten seconds.
3. Bring each project from its template version to 27 when the owner next works in it: `docs/sop/adopt-the-template.md`, "Later". From version 21, update `scripts/gates` first.

## Next round

- `/away` typed a second time replaces the flag, so the first time is lost and `/back` reports only from the second. Keep the first time, or leave it.

## Waiting on the owner

- **Merge `round/away-trial` to main?** Recommendation: yes. Both slices were asked for, reviewed and pass every gate.
- **Item 3 of "Start here" in this repository's own local `CLAUDE.md`** still names the checklist only for closing. The template now says to read it before starting a round too. Recommendation: copy the new wording; the file is the owner's and is not committed.

## Decisions made

- The `ctx` mod's line that told the assistant to close at the limit is removed (it amends ADR 027). The words "close after this slice" and "clear now" stay, for the owner. Alternative: drop those too.
- After a compaction a session reads the handoff, the two standards and the checklist again. This goes beyond the request; it costs one reading each time. Alternative: the heartbeat only.
- A round of one full slice is not covered by "two or more slices" or by "a single small slice", and was left so. Alternative: say that any single slice may be done directly.
- Both slices were built directly, not by subagents: the second was asked for while the first was closing. Alternative: a coordinating session from here on, as ADR 034 says.
- The status line looks for the flag every ten seconds, so that idle sessions show it. Alternative: after each turn only.
- (away) A flag from 2026-12-24 16:57 was already set and was replaced, as `docs/sop/away.md` says. For `/back`, count from that earlier time. Alternative: keep the old flag.
- (away) The branch `round/away-trial` was cut because nothing may be committed on main. Alternative: leave the handoff on main out of date.

## How to pick this up cold

Never break: `CLAUDE.md`, "Never-break rules", is the full list, and `CONTRIBUTING.md` is the committed part of it (identity, trailers, branching). The ones that bite most: nothing reaches main without the owner's word; no attribution trailer, even if the tool adds one by default; stage named files only; no force-push; nothing private in this public repo; no `git checkout -- <file>`, `restore`, `reset --hard` or `clean -f` (copy a backup back instead).

```
scripts/gates --fast     # the fast gates, for each slice: one PASS or FAIL line per gate, exit 0 on pass; do not pipe it
scripts/gates            # every gate: before the owner's walk and before a merge
```

## Contents of the rest (read when the task needs it, one level down)

- Working rules: `docs/COLLABORATION_STANDARDS.md`, `docs/CODE_QUALITY_STANDARDS.md`. The process and its reasons: `docs/DEVELOPMENT_PROCESS.md`. Closing a slice: `docs/CLOSING_A_SLICE.md`. Procedures: `docs/sop/README.md`. Design: `docs/SPEC.md`. Decisions: `docs/decisions/README.md`. Traps and recipes: `docs/reference/GOTCHAS.md`
