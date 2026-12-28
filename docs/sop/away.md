# SOP: the owner is away

For any assistant (ADR 026). The flag is one file per machine, `$WORKFLOW_AWAY_FILE`, by default `~/.config/workflow/away`. It exists while the owner is away. Read this file only when the flag is set, or when the owner runs `/away` or `/back`. Only the owner sets or removes the flag, with those commands or the same in words; never do either on your own. If the owner moves the file with the variable, it holds an absolute path (no `~`) and has to be set where the assistant's hooks see it too, not only in a shell profile, or the git-safety hook looks in the default place.

## `/away`: set it

1. Write the flag, with this file's absolute path and the owner's note, if they gave one, in place of the brackets; with no note, leave the Note line out. Running it again keeps the time of the first flag, so that `/back` reports on the whole absence, and replaces the rest, the note included.

   ```
   flag="${WORKFLOW_AWAY_FILE:-$HOME/.config/workflow/away}"; mkdir -p "$(dirname "$flag")"
   since="$(grep '^Away since: [0-9]' "$flag" 2>/dev/null || date '+Away since: %Y-%m-%d %H:%M')"
   { echo "$since"; cat <<'NOTE'; } > "$flag"
   Procedure: [absolute path of this file]
   Note: [the owner's note]
   NOTE
   ```

2. Begin the reply with the new state, read back from the flag: "Away since <date, time>", with the note if there is one. If that is the time of an earlier flag, say that it was kept, and that `/back` and then `/away` starts from now. Then name anything already waiting on the owner, so that they can answer it before they leave. A session that already stopped at a question in another window does not notice the flag: remind them to answer it.
3. Go on with the work, by the rules below.

## While the flag is set

- **Never wait on a question.** Take the option you would recommend and log it in `docs/HANDOFF.md` under "Decisions made", marked "(away)", with the alternative.
- **Never guess what is the owner's to decide** (`docs/COLLABORATION_STANDARDS.md`, "When to ask", and "Owner decides" in the project's contents page). Put it under "Parked for the owner" in the handoff: the question, the options, your recommendation. Commit what passes the fast gates, note in the handoff what is unfinished, and take the next item under "Next, in order" that does not depend on it, never one from "Next round". If the unfinished part does not pass, stop there and notify instead of building on it.
- **Leave a doubtful file out.** Where a step says to stop or ask before committing a file (something private, a file you cannot place), do not commit it, and park the question.
- **Stay on the round's branch.** If the project has none, cut `round/<name>` first. Nothing merges to main, nothing is deleted that a commit on this branch cannot bring back (branches, data, untracked files), and nothing outside the branch is changed: no other branch, repository, vault, setting or service. Push only as `git push [-u] origin round/<name>`; the git-safety hook refuses the other forms. What needs more than this is parked.
- **Do not take over a branch another session may be on.** If the heartbeat names unfinished work that is not yours, and it or the branch's last commit is less than an hour old, leave that branch alone; with nothing else to do, stop and notify. A closed slice is free to continue from.
- **Notify the owner**, if your tool can, only when the run is done, stuck, or blocked because everything left depends on a parked decision. Not for progress.
- **The heartbeat line** ends with "Owner away since <time>", the time in the flag. Nothing goes between the time of the line and "doing:", which a script may read.
- If the owner writes in the session, answer them as usual. The flag stays until `/back`.

When nothing is left that can go on, close the slice light (`docs/sop/handoff.md`) and stop. The full close waits for the owner.

## `/back`: remove it and report

1. Read the flag, then remove that one file: `rm -f "${WORKFLOW_AWAY_FILE:-$HOME/.config/workflow/away}"`. If there was none, take the time from "Owner away since" in the handoff's heartbeat line, and still report.
2. Begin the reply with the new state: "Not away any more: the flag is removed", or that there was none. Then report, short, from the handoff and `git log` of the round's branch, not from memory:
   - what was done since that time, one line per slice, and whether CI is green;
   - each decision marked "(away)", to confirm or reverse;
   - each parked question, with its recommendation. Put them in one message.
3. Write the answers through, and take "Owner away since" out of the heartbeat line. A confirmed decision leaves the list, a reversed one becomes the next work, and an answered question leaves "Parked for the owner" and goes into its decision record or "Next, in order".

Under Claude Code the status line of every session shows "Away since <date, time>" while the flag exists, and drops it within ten seconds of its removal (the `ctx` mod). The report covers the project you are in. In another project, `/back` finds no flag and reports that project's lists.
