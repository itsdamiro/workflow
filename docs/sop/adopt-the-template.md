# SOP: adopt the template in a project

For any assistant, with the owner. Works for a new project and for one moving onto the template. The scripts need only `bash`, `git` and Python 3. Paths below are from the workflow repository's root.

## Once per machine

1. If this checkout is where the workflow itself is worked on, make a live copy that stays on main first, `git worktree add --detach ../workflow-live main`, and run the next two steps from there (ADR 030; `CONTRIBUTING.md`, "Branching", has the step after each merge).
2. `template/install.sh --dry-run`, and read what it would change.
3. `template/install.sh`. It links the git-safety hook and the skills into Claude Code's config folder, writes the Gemini commands (`/handoff`, `/away`, `/back`) into `~/.gemini/commands` (copies with this checkout's path filled in, never over a file you wrote), and adds the hook to Claude's settings (a backup is kept). The links and the copies point at the checkout it is run from; run it again if that folder moves, or when a skill or a command is added.
4. For the machine-wide ignore of assistant files, see `template/README.md`.

## Per project

1. Create the repository (`git init -b main`) or open the existing one.
2. `template/adopt.sh <path-to-project> --name "<Project Name>"` (add `--gemini` for a `GEMINI.md`). It creates what is missing, never overwrites, adds the ignore block for assistant files, and installs a `commit-msg` git hook that refuses an attribution trailer (an existing hook is reported, never replaced).
3. Fill the blanks in the contents page and `scripts/gates.conf`; run `scripts/gates` until it shows what you expect. A gate that cannot fail is not a gate. Mark the quick ones `fast` and name a smoke set (`docs/CLOSING_A_SLICE.md`, "The two tiers"). If the project already has a server, write `.claude/servers.json` now, as the "Servers" line of the contents page says (ADR 033); a new project gets it with its first server.
4. List generated-output folders in `.claude/git-safety.deny-add`.
5. Write `docs/HANDOFF.md`, then run `docs/sop/check-a-handoff.md` on it. Then commit it; the vault's path goes in the contents page, not here.
6. Add the section of `template/CONTRIBUTING.snippet.md` to the project's `CONTRIBUTING.md`, with the owner's own identity.
7. Write the first decision record (`docs/sop/write-an-adr.md`) before the first code.

## A project that already has its own checklist or journal

Keep the old file until the new handoff passes its check. Order: hooks and gates first (additive), then the handoff and `docs/reference/`, then shrink the contents page, then archive the old file outside the repository.

## Later

`template/adopt.sh <path-to-project> --check` reports how the project differs from the template, and changes nothing. Differences in files meant to be filled in are expected; differences in shared files (standards, `scripts/gates`, `scripts/mutate.py`) mean the project is behind.

**From version 21 to 22** (ADR 022), once the owner agrees to it for that project:

1. Update `scripts/gates` first: the version 21 script takes `--fast` for the name of a gate, runs nothing and exits 0, which reads as a pass. Then merge the other shared files `--check` lists as different, and copy in `docs/DEVELOPMENT_PROCESS.md`.
2. Mark the fast gates in `scripts/gates.conf` and add a smoke set. Until a gate is marked, `scripts/gates --fast` exits 2 and says so.
3. Move the vault's path from `docs/HANDOFF.md` to the contents page, take out private names and home paths, then remove `docs/HANDOFF.md` from the project's `.gitignore` and commit it.
4. Add "Branching" from `template/CONTRIBUTING.snippet.md` to the project's `CONTRIBUTING.md`, and start the next work on `round/<n>`.

**From version 22 to 23:** merge `docs/CLOSING_A_SLICE.md`, whose step 9 now names the push command the git-safety hook lets through (ADR 029). In `scripts/gates.conf`, if a full gate runs the tests of a fast one again, leave those out of it: `--ignore=<folder>` for pytest, `--grep-invert @smoke` for Playwright.

**From version 23 to 24:** copy the "Servers" line from `template/CLAUDE.template.md` into the contents page, under "Primary commands", and write `.claude/servers.json` if the project has a server (ADR 033). `--check` cannot tell you this, because a filled-in contents page always differs.

**From version 24 to 25:** run `template/install.sh` once more on the machine, from the live copy if there is one, so that `/away` and `/back` are linked (ADR 026). In the project, merge `docs/COLLABORATION_STANDARDS.md` ("When to ask" now says when to check whether the owner is away), `docs/CLOSING_A_SLICE.md` (step 9) and `docs/DEVELOPMENT_PROCESS.md` (section 11). Until then the project's sessions do not look at the flag and still wait on questions. The handoff gains "Parked for the owner" only when something is parked.

**From version 25 to 26:** merge `docs/CLOSING_A_SLICE.md`, `docs/COLLABORATION_STANDARDS.md` ("Assume interruption"), `docs/CODE_QUALITY_STANDARDS.md` (§13), `docs/DEVELOPMENT_PROCESS.md` (sections 3 and 9) and `docs/reference/CODE_REVIEW_STANDARDS.md` ("Parallel slices"): a session no longer stops for its context size, and a coordinating session runs a round of two or more slices (ADR 034). Copy item 3 of "Start here" from `template/CLAUDE.template.md` into the contents page. Take out any line of the project's own that tells a session to stop near its limit, and move a queue file, if it has one, into "Next round" of its handoff; add that section if it is missing, since `--check` cannot tell you.

**From version 26 to 27:** nothing to merge in the project. The change is on the machine: once the live copy is on a main that has this version, a new session's status line shows when the owner is away (ADR 026, amendment of 2026-12-29).
