---
type: decision
status: accepted
date: 2026-12-23
projects: [workflow]
concepts: [Session length]
amends: [027]
supersedes: []
tags: [type/decision, status/accepted, project/workflow, topic/architecture, topic/data-safety]
---

# 031 — The mod's tests are a gate, and CI installs the program they need

> **Summary.** The mod's tests become a line in `scripts/gates.conf` that fails when the `claude` program is missing, and CI installs a pinned version of that program. A broken mod then stops the full close and turns CI red. It costs an outside download on each CI run and a version to raise by hand.

## Context

- ADR 027 kept the tests out of the gates because the CI runner has no `claude`, and a gate that skips itself there cannot fail. They run by hand, so nothing stops a merge when nobody ran them.
- Tried on 2026-12-23 with Claude Code 2.1.355: the 27 tests pass in under a second, and pass the same with an empty home folder and no login. With the red limit changed in a scratch copy, the command exits with an error.
- The npm package `@anthropic-ai/claude-code` carries that version. That it runs these tests on the Linux runner has not been tried.

## Decision

1. `adapters/claude/ctx/run_tests.sh` finds `claude` on the PATH, else the newest copy inside the desktop app, and runs the tests. If it finds none, it says so and exits 1.
2. `scripts/gates.conf` gets `mod-test`, in the full tier. The full close stops on a failed gate already, so it needs no new step.
3. `.github/workflows/gates.yml` of this repository installs the pinned package before the gates. The template's copy does not change.

This adds a dependency to CI, so it waits for the owner's yes.

- **MODTEST-1.** Goal: a change to the mod cannot reach main untested. Mechanism: decision 1 to 3. Must not change: the other gates, and other projects' CI. Check: break one line of the mod; `scripts/gates mod-test` prints FAIL and exits 1, and so does a run where `claude` cannot be found.

## Consequences

- Easier: one command and one CI run answer for the mod too.
- Harder: CI depends on a package from outside, and the pinned version can fall behind the app's.
- Open: if the Linux trial fails, decision 3 is dropped and the first alternative below is taken instead.

## Alternatives rejected

- **A step in the full close only.** Nothing is installed in CI, but the step is a sentence someone can miss, and the close procedure serves every project while the mod is in one. Right if the package does not work on the runner.
- **A gate that passes with a warning where `claude` is missing.** It cannot fail there, which ADR 027 already refused.

**Accepted by the owner** on 2026-12-23, in chat: the gate, and the `claude` program installed in CI.
