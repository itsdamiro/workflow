<!--
  Paste this section into a new project's CONTRIBUTING.md (create one if it doesn't exist yet). This is the durable, human-facing, committed record of the no-AI-trace policy — CLAUDE.md/GEMINI.md are gitignored and never committed (see docs/COLLABORATION_STANDARDS.md), so this is the file a human contributor (or a future audit) will actually find in the repo. Fill in the real name/email before use. -->

## Repository hygiene

These are strict, not aspirational.

- **Single author identity.** Every commit is authored and committed by the repository owner (`<name> <email>`). No secondary identities, no aliases.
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

- Referring to the underlying models (Claude, Gemini, or others) in code, docs, or configuration is fine, where the project's subject matter actually involves them. The rule is about authorship and tooling artifacts, not the product's subject matter.
- **`docs/HANDOFF.md` is a project file and is committed.** It says where the work stands, so it carries no private names, no home paths and nothing copied from a private note.

## Branching

- **Each round of work has its own branch**, `round/<n>` or `round/<name>`, cut from `main`. Every slice is committed and pushed there once its fast gates pass, and CI runs the full gates on each push.
- **`main` changes only when the owner merges a round**, after walking through it, with the full gates green on the commit being merged. Nobody commits to `main` directly, and nothing is force-pushed.
- A round is merged with a merge commit, not squashed, so git can tell that it is merged; the branch is then deleted.
