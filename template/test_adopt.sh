#!/usr/bin/env bash
# Tests for adopt.sh on a throwaway repository. Usage: test_adopt.sh
set -u
here="$(cd "$(dirname "$0")" && pwd)"
tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT
proj="$tmp/p"; mkdir "$proj" && git -C "$proj" init -q -b main
bad=0; ok() { [ "$1" = 0 ] || { echo "FAIL: $2"; bad=1; }; }

out="$("$here/adopt.sh" "$proj" --name "A/B & C" 2>&1)"
echo "$out" | grep -q 'created  git hook commit-msg'; ok $? "the commit-msg hook is installed"
[ -x "$proj/.git/hooks/commit-msg" ]; ok $? "the installed hook is executable"
head -1 "$proj/CLAUDE.md" | grep -qF '# A/B & C'; ok $? "a name with / and & reaches CLAUDE.md"
[ ! -e "$proj/CLAUDE.md.bak" ]; ok $? "no .bak file is left behind"
grep -q 'CLAUDE.md' "$proj/.gitignore"; ok $? "the no-trace block is in .gitignore"
[ -x "$proj/scripts/gates" ]; ok $? "scripts/gates is executable"
[ -x "$proj/scripts/md_wrap_check.py" ]; ok $? "the markdown wrap checker is installed and executable"
grep -q md_wrap_check "$proj/scripts/gates.conf"; ok $? "the wrap checker is a gate in the project's list"
[ -x "$proj/scripts/adr_check.py" ]; ok $? "the decision-record shape check is installed and executable"
grep -q '^adr-check fast .*adr_check.py' "$proj/scripts/gates.conf"; ok $? "the shape check is a gate in the project's list"
for f in docs/DEVELOPMENT_PROCESS.md docs/VAULT_CONVENTIONS.md docs/decisions/TEMPLATE.md docs/sop/write-an-adr.md docs/sop/rename-a-concept.md docs/sop/check-a-handoff.md; do
  [ -s "$proj/$f" ]; ok $? "$f is installed"
done
grep -q VAULT_CONVENTIONS "$proj/CLAUDE.md"; ok $? "the contents page points at the conventions"
grep -q 'scripts/gates' "$proj/.github/workflows/gates.yml"; ok $? "the CI workflow is installed and runs the gates"
grep -q 'contents: read' "$proj/.github/workflows/gates.yml"; ok $? "the CI workflow asks for read access only"
[ "$(cat "$proj/docs/.template-version")" = "$(cat "$here/VERSION")" ]; ok $? "the version is recorded"

echo 'edited' >> "$proj/CLAUDE.md"; printf '#!/bin/sh\necho mine\n' > "$proj/.git/hooks/commit-msg"
out="$("$here/adopt.sh" "$proj" 2>&1)"
echo "$out" | grep -q 'differs  CLAUDE.md'; ok $? "an edited file is reported, not overwritten"
grep -q edited "$proj/CLAUDE.md"; ok $? "an existing file is kept"
echo "$out" | grep -q 'differs  git hook commit-msg'; ok $? "another hook is reported"
grep -q mine "$proj/.git/hooks/commit-msg"; ok $? "another hook is never overwritten"

echo "$out" | grep -q 'has no adr-check gate'; [ $? != 0 ]; ok $? "no hint while the shape check is in the project's gate list"
sed -i.bak '/^adr-check/d' "$proj/scripts/gates.conf" && rm -f "$proj/scripts/gates.conf.bak"
"$here/adopt.sh" "$proj" 2>&1 | grep -q 'note     scripts/gates.conf has no adr-check gate'; ok $? "a gate list without the shape check gets a hint"
"$here/adopt.sh" "$proj" --check 2>&1 | grep -q 'has no adr-check gate'; ok $? "--check gives the hint too"
grep -q adr-check "$proj/scripts/gates.conf"; [ $? != 0 ]; ok $? "the gate list is not edited"

echo "$out" | grep -qE 'marks no gate fast|HANDOFF.md is not tracked'; [ $? != 0 ]; ok $? "no tier or handoff hint on a fresh project"
printf 'docs/HANDOFF.md\n' >> "$proj/.gitignore"
printf '# lint fast | . | a comment is not a gate\nlint | . | echo fast | true\nadr-check | . | true\n' > "$proj/scripts/gates.conf"
echo 21 > "$proj/docs/.template-version"; rm "$proj/docs/DEVELOPMENT_PROCESS.md"; cp "$proj/.gitignore" "$tmp/ignore"
out="$("$here/adopt.sh" "$proj" --check 2>&1)"
echo "$out" | grep -q 'project is on: 21'; ok $? "--check says which version the project is on"
echo "$out" | grep -q 'missing  docs/DEVELOPMENT_PROCESS.md'; ok $? "--check reports the process document a version 21 project lacks"
echo "$out" | grep -q 'marks no gate fast'; ok $? "--check says when no gate is fast"
echo "$out" | grep -q 'docs/HANDOFF.md is not tracked'; ok $? "--check says when the handoff is still ignored"
sed -i.bak '/HANDOFF.md/d' "$proj/.gitignore" && rm -f "$proj/.gitignore.bak"
"$here/adopt.sh" "$proj" --check 2>&1 | grep -q 'docs/HANDOFF.md is not tracked'; ok $? "--check says when an older project's handoff is untracked, not ignored"
git -C "$proj" add docs/HANDOFF.md; "$here/adopt.sh" "$proj" --check 2>&1 | grep -q 'docs/HANDOFF.md is not tracked'; [ $? != 0 ]; ok $? "no handoff note once git tracks it"
cp "$tmp/ignore" "$proj/.gitignore"
echo "$out" | grep -q 'has no adr-check gate'; [ $? != 0 ]; ok $? "an adr-check gate with no tier is still seen"
cmp -s "$proj/.gitignore" "$tmp/ignore" && [ "$(cat "$proj/docs/.template-version")" = 21 ]; ok $? "--check edits neither .gitignore nor the version"

cp "$proj/scripts/gates" "$tmp/gates"; printf '#!/usr/bin/env bash\nexit 0\n' > "$proj/scripts/gates"
"$here/adopt.sh" "$proj" 2>&1 | grep -q 'scripts/gates does not know --fast'; ok $? "a gates script without --fast gets a note"
[ "$(cat "$proj/docs/.template-version")" = 21 ]; ok $? "a gates script without --fast holds the version back"
cp "$tmp/gates" "$proj/scripts/gates"; out="$("$here/adopt.sh" "$proj" 2>&1)"
echo "$out" | grep -q 'does not know --fast'; [ $? != 0 ]; ok $? "no note for a gates script that knows --fast"
[ "$(cat "$proj/docs/.template-version")" = "$(cat "$here/VERSION")" ]; ok $? "the version moves once the gates script is current"

rm "$proj/.git/hooks/commit-msg"
"$here/adopt.sh" "$proj" --check 2>&1 | grep -q 'missing  git hook commit-msg'; ok $? "--check reports a missing hook"
[ ! -e "$proj/.git/hooks/commit-msg" ]; ok $? "--check changes nothing"
echo '# mine' >> "$proj/.github/workflows/gates.yml"
"$here/adopt.sh" "$proj" 2>&1 | grep -q 'differs  .github/workflows/gates.yml'; ok $? "an edited CI workflow is reported"
grep -q '# mine' "$proj/.github/workflows/gates.yml"; ok $? "an edited CI workflow is never overwritten"
rm "$proj/.github/workflows/gates.yml"
"$here/adopt.sh" "$proj" --check 2>&1 | grep -q 'missing  .github/workflows/gates.yml'; ok $? "--check reports a missing CI workflow"
[ ! -e "$proj/.github/workflows/gates.yml" ]; ok $? "--check does not restore the CI workflow"
rm "$proj/docs/sop/rename-a-concept.md"
"$here/adopt.sh" "$proj" --check 2>&1 | grep -q 'missing  docs/sop/rename-a-concept.md'; ok $? "--check reports a missing procedure"
[ ! -e "$proj/docs/sop/rename-a-concept.md" ]; ok $? "--check does not restore it"

[ "$bad" = 0 ] && echo "adopt tests ok"
exit "$bad"
