#!/usr/bin/env bash
# Run a mod's tests with `claude` from the PATH, else with the newest copy inside the desktop app (macOS). ADR 031.
# Usage: run_tests.sh [mod folder], by default this one. Exits 1 when the tests fail and when no `claude` is found: a gate that skipped itself could not fail.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
claude="$(command -v claude)" || claude="$(printf '%s\n' "$HOME/Library/Application Support/Claude/claude-code"/*/*/claude.app/Contents/MacOS/claude | sort -V | tail -n 1)"
[ -x "$claude" ] || { echo "no claude program on the PATH or in the desktop app: install Claude Code to run the mod's tests" >&2; exit 1; }
echo "using $claude"
exec "$claude" plugin test "${1:-$here}"
