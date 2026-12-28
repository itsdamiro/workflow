# Decision records

Lightweight records for anything durable. Format: `TEMPLATE.md`. Standard: `docs/CODE_QUALITY_STANDARDS.md` §9.

| # | Decision | Status |
|---|---|---|
| [001](001-context-length-not-code-graphs.md) | Spend effort on session length, not on a code graph | Accepted |
| [002](002-portable-by-layers.md) | Portable by layers: files and scripts, procedures, optional adapters | Accepted |
| [003](003-vault-is-personal-output.md) | The repo is the source of truth; the vault is personal output | Accepted |
| [004](004-vault-notes-names-frontmatter-tags.md) | Vault notes: names, frontmatter, links, tags | Accepted |
| [005](005-one-handoff-command.md) | One `/handoff` procedure closes a slice | Accepted |
| [006](006-pattern-scan-every-handoff.md) | Scan each slice's diff for reusable patterns | Accepted |
| [007](007-graphify-optional-later.md) | Graphify is not part of the core; try it later for outside sources | Accepted |
| [008](008-template-lives-in-this-repo.md) | The project template and its scripts live in this repository | Accepted |
| [009](009-vault-sync-rules.md) | `vault_sync.py`: what it reads, what it writes, and when it refuses | Accepted |
| [010](010-vault-lint-rules.md) | `vault_lint.py`: what it checks, and what it never does | Accepted |
| [011](011-concept-names-and-aliases.md) | Concept names: readable, with aliases that survive a rename | Accepted |
| [012](012-decision-records-and-vault-conventions-travel-with-the-template.md) | Decision records and vault conventions travel with the template | Accepted |
| [013](013-code-map-from-module-docstrings.md) | The code map is the committed Python module docstrings, copied unchanged | Superseded by 016 |
| [014](014-stats-line-append-only-note.md) | The stats line is a row added to an append-only note, never rewritten | Accepted |
| [015](015-context-size-from-the-session-transcript.md) | The Claude adapter reads the context size from the session's own transcript, and gives a dash when it cannot | Accepted |
| [016](016-the-workflow-reads-documents-not-code.md) | The workflow reads documents, not code | Accepted |
| [017](017-vault-notes-by-proposal-and-approval.md) | Notes on the owner's side of the vault are proposed, shown in full and written only on the owner's approval | Accepted |
| [018](018-brands-and-the-board-in-the-vault.md) | Brands have their own vault folder, and their images live in a gitignored `Board/` folder beside it | Accepted |
| [019](019-gates-in-ci-cloud-and-routines-deferred.md) | Gates run in CI for every project; cloud sessions and routines wait for a job that needs them | Accepted |
| [020](020-the-close-commits-the-vaults-generated-notes.md) | The close commits the vault's generated notes by path, and pushes the vault beside the project | Accepted |
| [021](021-ask-only-for-listed-decisions.md) | The assistant asks only for decisions on a short list, and logs the rest for review at the close | Accepted |
| [022](022-tiered-gates-and-a-branch-per-round.md) | Gates have a fast tier for each slice, and each round of work has its own pushed branch | Accepted |
| [023](023-light-slices-and-a-full-close-at-the-walk.md) | A slice inside a round closes light, and the full close runs once, at the owner's walk | Accepted |
| [026](026-away-and-back.md) | `/away` and `/back` tell a session whether the owner can answer | Accepted |
| [027](027-the-context-size-mod-lives-here.md) | The context-size mod lives in this repository, and at the hard limit it tells the assistant too | Accepted |
| [028](028-clear-and-continue-is-one-press.md) | One press clears the session and continues from the handoff, offered only when nothing would be lost | Accepted |
| [029](029-a-plain-push-to-a-round-branch-is-not-asked-about.md) | A plain push to a round's branch is not asked about | Accepted |
| [030](030-the-live-copy-is-a-worktree-on-main.md) | The hook, the skills and the mod in use load from a second checkout that stays on main | Accepted |
| [031](031-the-mods-tests-are-a-gate.md) | The mod's tests are a gate, and CI installs the program they need | Accepted |
| [032](032-the-stats-row-shows-round-time-and-rework.md) | The stats row shows how long a round took and what changed after the walk's handoff | Accepted |
| [033](033-server-toggles-beside-the-chat.md) | A project's servers are switched on and off by their logos beside the chat | Accepted |
| [034](034-sessions-compact-and-a-coordinator-runs-the-round.md) | A session never stops for its context size, and a coordinating session runs each round | Accepted |
