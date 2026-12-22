#!/usr/bin/env python3
"""Add one row to a project's append-only stats note in the vault (ADR 014).

Usage: python3 scripts/stats_line.py <project-path> <vault-path> [--name NAME] [--ref REF] [--context-tokens N] [--dry-run]

Writes <vault>/Projects/NAME/NAME - Stats.md: the day, the head commit of REF, the number of commits since the previous
row, the oldest and newest of their subjects as git has them, the context size N the adapter passes in (a dash when
none), and, for each round merged since the previous row, the time from its first commit to its merge and the commits
after the handoff for the walk that touch more than the handoff (ADR 032). A round is found by the subject of its merge
commit, "Merge round/<name>" or as git and GitHub write it. Existing text is kept byte for byte and the row is added after
it, under a new table if the header is an older one, so the history survives; running it again on the same head changes
nothing. Only a note marked `generated: true` is written. Exit 0 clean, 1 if refused, 2 usage error.
"""

from __future__ import annotations

import argparse
import datetime
import os
import re
import subprocess
import sys

import vault_sync as vs

SUBJECT_MAX = 60
HEAD = ("| Day | Commit | Commits since the last row | First and last subject | Context at close | First commit to merge "
        "| Changed after the walk's handoff |\n|---|---|---|---|---|---|---|\n")
ROW = re.compile(r"^\|\s*\d{4}-\d{2}-\d{2}\s*\|\s*([0-9a-f]{8})\s*\|")
ROUND = re.compile(r"Merge (?:(?:remote-tracking )?branch |pull request #\d+ from [^\s/]+/)?'?(?:origin/)?round/([\w./-]*\w)")
HANDOFF = "docs/HANDOFF.md"
DASH = "–"


def cell(subject: str) -> str:
    """A commit subject as inline code that cannot break the table, make a link or make a tag."""
    subject = subject or "(no subject)"
    if len(subject) > SUBJECT_MAX:
        subject = subject[:SUBJECT_MAX].rsplit(None, 1)[0] + "…"
    return vs.span(subject).replace("|", "\\|")


class StatsReport(vs.Report):
    def __init__(self) -> None:
        super().__init__()
        self.row = ""


def is_ancestor(project: str, previous: str, head: str) -> bool:
    """Whether `previous` is in the history of `head`. A commit that is gone (a rewrite) is a plain no; any other git failure is an error."""
    if not vs.git(project, "rev-parse", "--verify", "--quiet", previous + "^{commit}", check=False).strip():
        return False
    done = subprocess.run(["git", "-C", project, "merge-base", "--is-ancestor", previous, head], capture_output=True, encoding="utf-8",
                          errors="replace")
    if done.returncode not in (0, 1):
        raise vs.SyncError(f"git merge-base: {done.stderr.strip()}")
    return done.returncode == 0


def since(project: str, previous: str, head: str) -> list[str]:
    """Subjects of the commits after `previous` up to `head`, newest first; [] when `previous` is not an ancestor of `head`."""
    if not is_ancestor(project, previous, head):
        return []
    return vs.git(project, "log", "--format=%s", f"{previous}..{head}").splitlines()


def duration(seconds: int) -> str:
    minutes = max(seconds, 0) // 60
    if minutes < 60:
        return f"{minutes} min"
    if minutes < 24 * 60:
        return f"{minutes // 60} h {minutes % 60} min"
    return f"{minutes // 1440} d {minutes % 1440 // 60} h"


def walk(project: str, commit: str) -> str:
    """The text of "Your walk" in a commit's handoff; empty when it has none."""
    return "\n".join(vs.section(vs.git(project, "show", f"{commit}:{HANDOFF}", check=False), "your walk")).strip()


def rework(project: str, merge: str) -> str:
    """How many commits after the round's handoff for the walk touch more than the handoff; a dash when no commit wrote a walk."""
    commits = f"{merge}^1..{merge}^2"
    for commit in vs.git(project, "rev-list", "--reverse", "--topo-order", "--full-history", "--no-merges", commits, "--", f":(top){HANDOFF}").split():
        if walk(project, commit) not in ("", walk(project, f"{commit}^")):  # new here, not carried along from main
            return vs.git(project, "rev-list", "--count", "--no-merges", "--full-history", commits, f"^{commit}", "--",
                          ":(top)", f":(top,exclude){HANDOFF}").strip()
    return DASH


def rounds(project: str, previous: str, head: str) -> tuple[str, str]:
    """The last two cells: each round merged after `previous`, oldest first, by name; a dash when there is none."""
    times, changes = [], []
    merges = vs.git(project, "log", "--reverse", "--first-parent", "--merges", "--format=%H %ct %s", f"{previous}..{head}")
    for merge, merged, subject in (line.split(" ", 2) for line in merges.splitlines()):
        found = ROUND.match(subject)
        if found:
            started = min(int(t) for t in vs.git(project, "log", "--format=%at", f"{merge}^1..{merge}^2").split())
            times.append(f"{found.group(1)} {duration(int(merged) - started)}")
            changes.append(f"{found.group(1)} {rework(project, merge)}")
    return ", ".join(times) or DASH, ", ".join(changes) or DASH


def make_row(project: str, head: str, previous: str, day: str, context: int | None) -> str:
    subjects = since(project, previous, head) if previous else []
    if subjects:
        count, shown = str(len(subjects)), cell(subjects[-1]) + (f" → {cell(subjects[0])}" if len(subjects) > 1 else "")
    else:  # the first row, or a previous commit that history no longer holds
        count, shown = DASH, cell(vs.git(project, "log", "-1", "--format=%s", head).strip())
    took, changed = rounds(project, previous, head) if subjects else (DASH, DASH)
    return f"| {day} | {head[:8]} | {count} | {shown} | {DASH if context is None else context} | {took} | {changed} |\n"


def render_new(name: str, day: str, row: str) -> str:
    fields = [("type", "reference"), ("status", "active"), ("created", day), ("projects", vs.flow([name])), ("source", vs.yq("git log")),
              ("generated", "true"), ("tags", vs.tags("reference", "active", name))]
    return (vs.frontmatter(fields) + f"\n# {name} — Stats\n\nOne row for each `/handoff`, added by `scripts/stats_line.py` and never rewritten. "
            f"Back to [[{name}]].\n\n" + HEAD + row)


def add_row(project: str, vault: str, name: str, ref: str | None = None, context: int | None = None, dry: bool = False,
            today: str | None = None) -> StatsReport:
    vs.check_inputs(project, vault, name)
    ref = ref or vs.default_ref(project)
    head = vs.git(project, "rev-parse", "--verify", ref + "^{commit}").strip()
    day, report = today or datetime.date.today().isoformat(), StatsReport()
    base = os.path.join(vault, "Projects", name)
    label, note = f"{name} - Stats", os.path.join(base, f"{name} - Stats.md")
    used = vs.taken_by(vs.names_elsewhere(vault, os.path.join(base, "decisions")), label, note, vault)
    if used:
        report.refused.append((label, f"the name is already used by {used}"))
        return report
    shown = os.path.relpath(note, vault)
    if os.path.exists(note):
        old = vs.read_text(note)
        if not vs.is_generated(old):
            report.refused.append((shown, "exists and is not marked generated: left alone"))
            return report
        last = old.rstrip("\n").splitlines()[-1]  # a note marked generated has frontmatter, so it has lines
        found = ROW.match(last)
        if not found:
            report.refused.append((shown, "its last line is not a row this script wrote: nothing was added"))
            return report
        if head.startswith(found.group(1)):
            report.unchanged.append(shown)
            return report
        row = make_row(project, head, found.group(1), day, context)
        text = old if old.endswith("\n") else old + "\n"
        if HEAD not in old:  # a table from before a column was added stays as it is, and a new one starts under it
            text += "\n" + HEAD
        text += row
    else:
        row = make_row(project, head, "", day, context)
        text = render_new(name, day, row)
    vs.write_note(note, text, os.path.realpath(vault), dry, report)
    report.row = row.rstrip("\n")
    hub = os.path.join(base, f"{name}.md")
    if os.path.exists(hub) and f"[[{label}" not in vs.read_text(hub):  # the hub is the owner's: say so, never edit it
        report.hints.append(f"{os.path.relpath(hub, vault)} does not link to [[{label}]]: add the link if you want it")
    return report


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("project")
    ap.add_argument("vault")
    ap.add_argument("--name")
    ap.add_argument("--ref")
    ap.add_argument("--context-tokens", type=int)
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args(argv)
    if args.context_tokens is not None and args.context_tokens < 0:
        ap.error("--context-tokens must not be negative")
    try:
        report = add_row(args.project, args.vault, args.name or os.path.basename(os.path.realpath(args.project)), args.ref,
                         args.context_tokens, args.dry_run)
    except vs.SyncError as e:
        print(f"stats_line: {e}", file=sys.stderr)
        return 2
    prefix = "would " if args.dry_run else ""
    print(f"{prefix}created {len(report.created)}, updated {len(report.updated)}, unchanged {len(report.unchanged)}, refused {len(report.refused)}")
    if report.created or report.updated:
        print(f"row: {report.row}")
    for label, reason in report.refused:
        print(f"refused: {label}: {reason}")
    for hint in report.hints:
        print(f"hint: {hint}")
    return 1 if report.refused else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
