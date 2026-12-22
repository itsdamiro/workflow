#!/usr/bin/env bash
# Regression test for scripts/gates. Usage: test_gates.sh [path-to-gates]   (default: the gates next to this file)
# Checks, on a config whose last line has no trailing newline and whose comment holds an apostrophe:
#   - the last line still runs and its failure is reported,
#   - the comment prints no warning,
#   - the script exits 1 when a gate fails.
# And on a config with tiers: --fast runs only gates marked fast, a gate with no tier is full, a plain run is every gate,
# names still filter (alone and with --fast), and a misspelled tier a name not in the list or a run that
# matches no gate exits 2. A gate that reads standard input does not hide the gates after it.
set -u
gates="${1:-$(cd "$(dirname "$0")" && pwd)/gates}"
tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT
mkdir -p "$tmp/scripts"; cp "$gates" "$tmp/scripts/gates"
printf "# a comment with an apostrophe isn't a gate\npass | . | true\nfail | . | false" > "$tmp/scripts/gates.conf"
out="$("$tmp/scripts/gates" 2>&1)"; code=$?
bad=0
[ "$code" = 1 ] || { echo "FAIL: expected exit 1, got $code"; bad=1; }
printf '%s\n' "$out" | grep -q '^PASS  pass' || { echo "FAIL: the passing gate did not report"; bad=1; }
printf '%s\n' "$out" | grep -q '^FAIL  fail' || { echo "FAIL: the last line (no trailing newline) did not run"; bad=1; }
printf '%s\n' "$out" | grep -qi 'xargs' && { echo "FAIL: a quote in a comment printed a warning"; bad=1; }

ok() { [ "$1" = 0 ] || { echo "FAIL: $2"; bad=1; }; }
run() { out="$("$tmp/scripts/gates" "$@" 2>&1)"; code=$?; ran="$(printf '%s\n' "$out" | awk '/^(PASS|FAIL)/ {printf "%s ", $2}')"; }
printf 'quick fast | . | true\nslow full | . | false\nplain | . | echo a | grep -q a\nspaced \t fast | . | true\n' > "$tmp/scripts/gates.conf"
run --fast;            [ "$code/$ran" = "0/quick spaced " ]; ok $? "--fast runs only the fast gates (got $code/$ran)"
run;                   [ "$code/$ran" = "1/quick slow plain spaced " ]; ok $? "a plain run is every gate (got $code/$ran)"
run quick plain;       [ "$code/$ran" = "0/quick plain " ]; ok $? "names filter, without the tier in them (got $code/$ran)"
run plain --fast quick; [ "$code/$ran" = "0/quick " ]; ok $? "--fast with names runs the fast ones of them (got $code/$ran)"
run --fast plain;      [ "$code/$ran" = "2/" ]; ok $? "a gate with no tier is full, and a run of nothing exits 2 (got $code/$ran)"
run fast;              [ "$code/$ran" = "2/" ]; ok $? "a name that matches no gate exits 2 (got $code/$ran)"
run quick zzz;         [ "$code" = 2 ] && printf '%s' "$out" | grep -q "no gate named zzz"; ok $? "a name not in the list exits 2 even when another matched (got $code/$ran)"
printf 'reads | . | cat\nafter | . | false\n' > "$tmp/scripts/gates.conf"
run;                   [ "$code/$ran" = "1/reads after " ]; ok $? "a gate that reads stdin does not swallow the next one (got $code/$ran)"
printf 'typo fsat | . | true\n' > "$tmp/scripts/gates.conf"
run;                   [ "$code/$ran" = "2/" ] && printf '%s' "$out" | grep -q "fsat"; ok $? "a misspelled tier exits 2 and is named (got $code/$ran)"
[ "$bad" = 0 ] && echo "gates test ok"
exit "$bad"
