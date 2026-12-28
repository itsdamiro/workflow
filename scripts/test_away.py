"""Runs the command that `/away` uses, as it stands in docs/sop/away.md (ADR 026, AWAY-6)."""

import os
import re
import subprocess
import tempfile
import textwrap
import unittest

PROCEDURE = os.path.join(os.path.dirname(__file__), "..", "docs", "sop", "away.md")
NOW = r"Away since: \d{4}-\d\d-\d\d \d\d:\d\d"
FIRST = "Away since: 2026-01-15 22:10"


def command() -> str:
    with open(PROCEDURE, encoding="utf-8") as f:
        section = f.read().split("## `/away`: set it")[1].split("\n## ")[0]
    blocks = re.findall(r"^ *```\n(.*?)^ *```$", section, re.S | re.M)
    assert len(blocks) == 1, "the procedure should hold one command that sets the flag"
    return textwrap.dedent(blocks[0])


class SetTheFlag(unittest.TestCase):
    def away(self, before=None):
        """Run the command over a flag that holds `before` (None: no flag, nor its folder); return the new flag's lines."""
        with tempfile.TemporaryDirectory() as tmp:
            flag = os.path.join(tmp, "a folder", "away")
            if before is not None:
                os.mkdir(os.path.dirname(flag))
                with open(flag, "w", encoding="utf-8") as f:
                    f.write(before)
            run = subprocess.run(["sh", "-c", command()], env={**os.environ, "WORKFLOW_AWAY_FILE": flag}, capture_output=True, text=True)
            self.assertEqual((run.returncode, run.stderr), (0, ""))
            with open(flag, encoding="utf-8") as f:
                return f.read().splitlines()

    def test_the_first_away_takes_the_time_from_the_clock(self):
        lines = self.away()
        self.assertRegex(lines[0], f"^{NOW}$")
        self.assertEqual([line.split(":")[0] for line in lines], ["Away since", "Procedure", "Note"])

    def test_a_second_away_keeps_the_first_time_and_replaces_the_rest(self):
        lines = self.away(f"{FIRST}\nProcedure: /old/away.md\nNote: old note\n")
        self.assertEqual(lines[0], FIRST)
        self.assertEqual(len(lines), 3)
        self.assertNotIn("old", "\n".join(lines[1:]))

    def test_a_flag_without_a_time_gets_one(self):
        for before in ("", "Away since: \nProcedure: /old/away.md\n", "Note: Away since: 2026-01-15 22:10\n"):
            with self.subTest(before=before):
                lines = self.away(before)
                self.assertRegex(lines[0], f"^{NOW}$")
                self.assertNotEqual(lines[0], FIRST)


if __name__ == "__main__":
    unittest.main()
