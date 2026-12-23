# Contributing

## Repository hygiene

These are strict, not aspirational.

- **Single author identity.** Every commit is authored and committed by the repository owner (`damiro <hello.damiro@gmail.com>`). No secondary identities, no aliases.
- **No trailers.** Commits carry no `Co-authored-by`, `Signed-off-by`, or tooling/attribution trailers of any kind.
- **Assistant and editor tooling is never committed.** `.agents/`, `.claude/`, `.gemini/`, `.cursor/`, `CLAUDE.md`, `GEMINI.md`, `.vscode/`, and the like are local-only. They're covered machine-wide by `core.excludesFile` and, belt-and-braces, by this repo's own `.gitignore`. A new repository copies the same block:

  ```gitignore
  # AI assistant & editor tooling — never committed
  .agents/
  .claude/
  .gemini/
  .cursor/
  CLAUDE.md
  GEMINI.md
  ```

- Referring to the underlying models (Claude, Gemini, or others) in code, docs, or configuration is fine, where the project's subject matter actually involves them. The rule is about authorship and tooling artifacts, not the project's subject matter.
- **`docs/HANDOFF.md` is a project file and is committed** (ADR 022). It carries no private names, no home paths and nothing copied from the vault.

## Branching

- **Each round of work has its own branch**, `round/<n>` or `round/<name>`, cut from `main`. Every slice is committed and pushed there once its fast gates pass, and CI runs the full gates on each push.
- **`main` changes only when the owner merges a round**, after walking through it, with the full gates green on the commit being merged. Nobody commits to `main` directly, and nothing is force-pushed.
- A round is merged with a merge commit, not squashed, so git can tell that it is merged; the branch is then deleted.
- **After a merge, move the live copy**: `git -C ../workflow-live checkout --detach main`, once local `main` holds the merge. `workflow-live` is a second worktree of this repository, always on main, and the hook, the skills and the mod in use load from it (ADR 030). Nothing is edited or committed there. A round's change to any of them is in use only after this step. If the round added a skill or a command, also run `../workflow-live/template/install.sh`, which links it.
