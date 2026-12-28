# workflow

A model-agnostic workflow for AI-assisted software projects: decisions, handoffs and a personal Obsidian vault of ideas, kept as plain markdown and small scripts.

**Status: working, still growing.** The specification, the decision records, the procedures and the vault scripts (the sync, the lint, the stats line) are written and tested. See "Usage" for what works today.

## What problem it solves

An AI assistant starts every session knowing nothing, and long sessions get expensive because the whole conversation is re-read on every message. This project makes three things cheap:

1. **Handing a session over.** `/handoff` closes a slice of work light: it commits, pushes the round's branch and writes the handoff. `/handoff full` runs once per round, before the owner's walk, and adds every gate, the vault and the reviews (`docs/sop/handoff-full.md`).
2. **Remembering decisions.** Each project keeps decision records (ADRs); a script turns them into short, linked notes.
3. **Connecting ideas across projects and outside sources.** The notes live in one Obsidian vault, organised by project, concept and pattern, so a decision in one project can meet an idea from another.

## How it stays portable

Three layers, outermost last. The system works with only the first two.

| Layer | What it is | Works with |
|---|---|---|
| Files and scripts | Markdown with YAML frontmatter; plain shell or Python standard library | any tool, or a human |
| Procedures | `docs/sop/*.md`, steps any assistant can follow | any model |
| Adapters | A few lines per tool that say "follow this procedure" (a Claude skill, a Gemini command, ...) | one tool each, optional |

## Usage

The project template, with its scripts, lives in `template/`. Everything below needs only `bash`, `git` and Python 3.

### Once per machine

```bash
template/install.sh --dry-run   # shows what would change; changes nothing
template/install.sh             # links the git-safety hook and the skills into ~/.claude, writes the Gemini
                                # commands into ~/.gemini/commands, and adds the hook to
                                # ~/.claude/settings.json (a backup of settings.json is kept)
```

The hook and the skills are for Claude Code, the commands for Gemini CLI. Other tools follow the procedures in `docs/sop/` instead. For the machine-wide ignore of assistant files, see `template/README.md`.

### Start a new project

```bash
template/adopt.sh <path-to-project> --name "<Project Name>"     # add --gemini for GEMINI.md
template/adopt.sh <path-to-project> --check                     # later: report drift from the template, change nothing
```

It creates what is missing, never overwrites, adds the ignore block for assistant files, and installs a `commit-msg` git hook that refuses an attribution trailer, whatever tool made the commit. Then:

1. Fill in the blanks in `CLAUDE.md` and `scripts/gates.conf` (one check per line: `name [tier] | directory | command`), and run `scripts/gates` until it shows what you expect. Mark the quick ones `fast`: `scripts/gates --fast` is what each slice runs.
2. List generated-output folders in `.claude/git-safety.deny-add`; the hook then blocks `git add <folder>`.
3. Write `docs/HANDOFF.md` (under 60 lines, volatile facts only) and test it with `docs/sop/check-a-handoff.md`.
4. Add the section of `template/CONTRIBUTING.snippet.md` to the project's `CONTRIBUTING.md`, with your own identity.
5. Write the first decision record from `docs/decisions/TEMPLATE.md` before the first code.

### Put a project's decisions in the vault

```bash
python3 scripts/vault_sync.py <project-path> <vault-path> --dry-run   # say what would be written
python3 scripts/vault_sync.py <project-path> <vault-path>            # write it
```

Reads the project's committed `docs/decisions/` and writes read-only cards, a "Rejected ideas" note and a hub note under `<vault>/Projects/<name>/`. It also copies a committed `docs/reference/GOTCHAS.md`. Only notes marked `generated: true` are ever replaced; nothing is deleted. See ADR 009 (and ADR 016: the workflow reads documents, not code).

### Add a stats row at the close

```bash
python3 scripts/stats_line.py <project-path> <vault-path> --context-tokens <N>   # N is optional
python3 adapters/claude/context-report/last_context.py   # Claude Code: prints N for the current session, or exits 1 with nothing
```

Adds one row to `<vault>/Projects/<name>/<name> - Stats.md`: the day, the commit, the commits since the last row and their first and last subject, the context size, and for each round merged since then how long it took and how many commits followed the handoff for the walk. Earlier rows are never rewritten, and a second run on the same commit changes nothing. `/handoff full` runs both. See ADR 014, ADR 015 and ADR 032.

### Show the context size (Claude Code)

```bash
scripts/gates mod-test   # the mod's tests; they need the claude program, on the PATH or in the desktop app
```

A mod for the status line: green, yellow ("close after this slice") from 150k tokens, red ("clear now") from 200k. While the owner is away it adds "Away since" with the time and the note (ADR 026). The words about the size are for the owner; the assistant lets the tool compact and carries on (ADR 034). To load it, name the `adapters/claude/ctx` folder of the live copy (`../workflow-live`, a worktree that stays on main) by its absolute path in `CLAUDE_CODE_PLUGIN_DIRS`, in the `env` block of the Claude Code user settings, and open a new session. To try a change before its merge, start one session with the variable set to this checkout's folder. See ADR 027 and ADR 030.

### Switch a project's servers on and off (Claude Code)

A second mod draws one logo for each server a project lists, at the bottom of the chat beside the left side panel: bright is on, grey is off, faint is an error. A click starts or stops the server, and the arrow opens its site; a server that fails to start, or ends by itself later, says why in a short message, and so does a list that cannot be read. The logos stand in the empty margin of the desktop app, so a narrow window shows none. Servers keep running after `/clear` and after the session ends. Load it like the mod above, with both folders in `CLAUDE_CODE_PLUGIN_DIRS`, separated by a colon: `adapters/claude/ctx` and `adapters/claude/servers`. The list is `.claude/servers.json` in the project, which is not committed:

```json
[
  { "name": "Web app", "logo": "nextjs", "command": ["npm", "run", "dev"], "port": 3000, "cwd": "web" },
  { "name": "Slack", "logo": "slack", "command": [".venv/bin/mybot", "slack"] }
]
```

`logo` is `nextjs`, `vite` or `slack`; anything else draws a plain server (`make_shapes.py` adds one). Leave out `port` for a server that has none, and `cwd` for one that starts in the project's folder. The same from a terminal, or for another tool:

```bash
python3 adapters/claude/servers/servers.py <project folder> status   # or: start <name>, stop <name> [--any], open <name>
```

See ADR 033.

### Check the vault

```bash
python3 scripts/vault_lint.py <vault-path>
```

Read-only. Errors (bad frontmatter, a missing field, a broken link, a bad tag, a concept with no note) exit 1; warnings (a note with no links, an orphan, no tags, a topic not yet listed in `Tags.md`) nudge and exit 0. See ADR 010.

### Each slice of work

`docs/DEVELOPMENT_PROCESS.md` explains the whole path, from idea to merge, and why each step exists. In short: decide first (a decision record), then build with tests on the round's branch, then close the slice with `docs/CLOSING_A_SLICE.md`. The last step is the handoff: tell any assistant "follow `docs/sop/handoff.md`", then start the next session fresh from `docs/HANDOFF.md`.

Leaving while work is running? Type `/away`, with a note if you like (`/away back around 6`): sessions on this machine stop waiting on questions, log what they decide and park what is yours to decide. `/back` ends that and reports both lists (`docs/sop/away.md`, ADR 026).

### Planned (not built)

- The `/handoff` command for tools other than Claude Code (today they follow `docs/sop/handoff.md`).

## Where to read

- `docs/DEVELOPMENT_PROCESS.md`: how a piece of work moves, and why.
- `docs/SPEC.md`: the design.
- `docs/decisions/`: why each choice was made, with the alternatives rejected.
- `docs/sop/`: the step-by-step procedures.

## Not in this repository

No personal notes, transcripts or prompts. The vault is separate and personal; examples here are synthetic.
