#!/usr/bin/env bash
# Tests for run_tests.sh with stand-in `claude` programs, so they need no real one. Usage: test_run_tests.sh
set -u
here="$(cd "$(dirname "$0")" && pwd)"
tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT
bad=0; ok() { [ "$1" = 0 ] || { echo "FAIL: $2"; bad=1; }; }
fake() { mkdir -p "$(dirname "$1")"; printf '#!/bin/sh\necho "%s ran: $*"\nexit %s\n' "$2" "$3" > "$1"; chmod +x "$1"; }
app="$tmp/home/Library/Application Support/Claude/claude-code"
run() { HOME="$tmp/home" PATH="$1" "$here/run_tests.sh" 2>&1; }  # /usr/bin:/bin holds no claude
sys=/usr/bin:/bin

out="$(run $sys)"; [ $? = 1 ]; ok $? "no claude anywhere exits 1"
case "$out" in *"no claude program"*) ;; *) ok 1 "a missing claude is said" ;; esac

fake "$app/2.1.9/a/claude.app/Contents/MacOS/claude" old 0
fake "$app/2.1.100/b/claude.app/Contents/MacOS/claude" new 0
out="$(run $sys)"; ok $? "the app's copy is run, and a pass exits 0"
case "$out" in *"new ran: plugin test $here"*) ;; *) ok 1 "the newest version is used, by number, on this folder: $out" ;; esac

out="$(HOME="$tmp/home" PATH=$sys "$here/run_tests.sh" /some/mod 2>&1)"
case "$out" in *"new ran: plugin test /some/mod"*) ;; *) ok 1 "a folder that is named is the one tested: $out" ;; esac

fake "$tmp/bin/claude" path 3
out="$(run "$tmp/bin:$sys")"; [ $? = 3 ]; ok $? "a failing test run keeps its exit code"
case "$out" in *"path ran"*) ;; *) ok 1 "claude on the PATH comes first: $out" ;; esac

[ "$bad" = 0 ] && echo "run_tests.sh: all checks passed"
exit $bad
