# The development process

> How a piece of work moves from an idea to main, and why each step exists. For the owner, and for any assistant starting cold. This page explains; the rules themselves are in the files it links to, and where they differ from this page, they win. "ADR NNN" is a decision record of the workflow repository, the home of this template, and so are the procedures named without a link.

## Contents

1. The path in one view
2. From an idea to criteria
3. A round and its slices
4. The fast tier
5. The fresh reviewer
6. The looking pass
7. The full gates and CI
8. The branch and the merge
9. The handoff and the owner's walk
10. The three kinds of memory
11. What waits for the owner
12. How long things take, and what makes a round slow

## 1. The path in one view

| Step | What comes out of it | Who |
|---|---|---|
| Idea to criteria | a short list of criteria, each with an ID and a check | owner and assistant |
| Decision record | why this way, and what was turned down | assistant writes, owner accepts |
| Slice, repeated | code with tests, fast gates passed, reviewed, closed light: pushed to the round's branch | assistant |
| CI, after each push | every gate, on a clean machine | a script |
| Full close | full gates green, vault updated, "Your walk" written | owner starts it, assistant does it |
| The walk | accepted, or a list of what to change | owner |
| Merge | main has the round | owner's word |

## 2. From an idea to criteria

An idea arrives as a description: "saving should feel safe". Before any code, it is turned into criteria. Each has an ID, what the user wants, the mechanism that gives it to them, and a Check line that says how someone would find out.

```
SAVE-1  Nothing typed is lost: closing the window writes unsaved text to a draft file first.
        Check: type a line, close the window, open it again; the line is there.
SAVE-2  A failed save is noticed: a red bar above the text gives the reason; the text stays editable.
        Check: make the folder read-only, save; a message appears and the text stays.
```

The rules for writing them are step 1 of [CLOSING_A_SLICE.md](CLOSING_A_SLICE.md). They go in the slice's decision record; a small slice that needs no record keeps them in the handoff. Tests, commits, the reviewer and the owner's walk all use the IDs.

**Why:** two people can agree on a description and mean different things, and neither finds out until the work is built. A criterion can be failed, so the disagreement shows up while it is still a sentence. The Check line is the test of the criterion itself: if nobody can write one, the idea is not settled yet. The mechanism is named because an adjective ("clearly visible") passes for whoever built it and fails for whoever looks, and because a mechanism on paper shows a trap, such as a mode with no way out, before it is built. A mock settles in minutes what a finished screen settles in a day.

A choice that will outlive the task also gets a decision record before the code: [write-an-adr.md](sop/write-an-adr.md).

**Why:** the code shows what was chosen and never what was turned down. Written afterwards, a record describes what was done, not what was weighed.

## 3. A round and its slices

A round is the work between two walks by the owner: a set of slices that together are worth looking at. A slice is one shippable step, about one decision record's worth, and it is closed with the checklist in [CLOSING_A_SLICE.md](CLOSING_A_SLICE.md). A slice that changes no behaviour a test would pin runs the short form of it. A round has three to five criteria by default. New work for later goes under "Next round" in the handoff, which is read at each slice boundary; there is no separate queue file.

**Why:** a slice is small enough to review properly and to undo on its own. A round is big enough to be worth the owner's time. If the owner were asked at every slice, the work would stop at every slice. With ten criteria in a round, the feedback on the first comes a day after it was built.

Each new test is seen to fail once before it is trusted, generated output is committed apart from its source, and every document a slice made untrue is corrected in the same slice.

**Why:** a test that cannot fail is the commonest way a green run lies. A reviewer cannot read a diff buried in built files. A document that disagrees with the code is worse than none, because the next session believes it.

A round of two or more slices is run by a coordinating session. It gives each slice to a fresh subagent with a full brief: the criterion, its Check, the files and the closing checklist. The subagent builds, reports and gets back what a gate or a review finds. The coordinator hands out the slices, has them reviewed, runs the gates, commits, pushes the round's branch and keeps the handoff. A single small slice may be done directly, and a tool without subagents works through the slices in one session (ADR 034).

**Why:** a session that builds every slice fills with files and test output that the next slice does not need. A coordinator holds only briefs and reports, so it can see a whole round through. The price is more tokens per round: each subagent starts from nothing, and its work is read again for the review.

Slices that do not touch the same files can run side by side, each in its own git worktree, rebased onto the round's branch: [CODE_REVIEW_STANDARDS.md](reference/CODE_REVIEW_STANDARDS.md), "Parallel slices".

**Why:** git already knows how to join such work and says when it cannot. A clone in a temp folder joined by a home-made script loses work twice: when the script guesses wrong, and when the folder is cleared.

## 4. The fast tier

Each slice runs `scripts/gates --fast`, then the tests of what it touched. The fast tier holds the checks that finish quickly, plus a small smoke set the project names. What belongs in it, and how to find the tests a slice touched, is in [CLOSING_A_SLICE.md](CLOSING_A_SLICE.md), "The two tiers".

**Why:** most mistakes are caught by the quick checks and by the tests nearest the change. Waiting for every slow test on every slice buys little more, and the assistant does nothing meanwhile. The smoke set covers the one thing nearby tests miss, which is that the project no longer starts.

The fast tier is not a lower standard. The slow gates still run on every push and still stand between the work and main (section 7).

## 5. The fresh reviewer

Before a slice is committed, readers who did not write it go over the whole diff, once for correctness and once for things that did not need building. They get the diff, the criteria and the repository. They do not get the conversation in which the work was made.

**Why:** whoever watched the work being made already knows what each line was meant to do, and reads the intention instead of the line. A reader without that has only what the next session will have: the code and the documents. If they cannot follow it, that is a finding too. The two questions are asked separately because a reader looking for bugs tends to accept needless code that works.

A review is a claim, not proof. Each finding is checked, then fixed or declined with one line saying why. [CODE_QUALITY_STANDARDS.md](CODE_QUALITY_STANDARDS.md) §13 says how to brief a reviewer.

## 6. The looking pass

Anything with a screen is opened in the real environment and looked at: each state the slice changed, at a narrow and a wide window, with long text and with none. Scripts drive it there and take the pictures, then someone looks at them.

**Why:** a script checks what someone thought to assert. It confirms that the button exists and does not mention that the button sits on top of the title. Overlaps, cut-off text, a flash of the wrong colour, an empty state that looks broken: each passes every test until someone looks. What the pass finds becomes a test where a script could have caught it, so it is found by eye only once.

## 7. The full gates and CI

`scripts/gates` with no option runs everything. CI runs it on every push, on a clean machine, while the next slice is already under way (ADR 019, ADR 022). A red run is the next slice's first job. The full gates must also pass on the exact commit handed over for the walk, and again on the one that is merged if anything has changed.

**Why:** a clean machine catches what a working one hides, such as a file never committed or a tool installed by hand months ago. Running there costs no waiting. The price is that a slow failure arrives one slice late, which is why it goes first: every slice built on top of it makes the cause harder to find.

No gate is skipped, loosened or retried until it passes. If the full run is slow, make it faster: [CODE_REVIEW_STANDARDS.md](reference/CODE_REVIEW_STANDARDS.md), "Making the full gates faster".

## 8. The branch and the merge

A round lives on its own branch, `round/<n>` or `round/<name>`, cut from main. Each slice is committed there and pushed as soon as its fast tier and review are done, without asking. Main changes only when the owner merges the round after the walk, or tells the assistant to. The branch is then deleted.

**Why:** work that exists on one machine is lost with that machine, and a second clone or a scratch folder on the same disk is no safer. Pushing every slice fixes that, and the branch makes it harmless: nothing anyone relies on has moved. The owner's decision moves to the one place where it matters.

A git hook may still ask the owner to confirm a push, or refuse it while they are away (section 11). That is the hook doing its job, not a question about the work.

## 9. The handoff and the owner's walk

A slice inside a round closes light: commit, push, and `docs/HANDOFF.md` rewritten and committed on the branch. Everything else (the full gates, the vault, the pattern scan, the test of the handoff) is the full close, which runs once, when the owner asks for it before the walk (`docs/sop/handoff.md`, ADR 023). The handoff says where the work stands, the exact next action, what waits on the owner and which decisions were made without asking. A new session finds the active branch, reads the handoff there and begins (`docs/sop/start-a-fresh-session.md`). The full close tests it by giving it to a reader who has seen nothing else: [check-a-handoff.md](sop/check-a-handoff.md).

**Why:** an assistant starts every session knowing nothing, and a long session gets dearer with each message. A good handoff makes stopping cheap, so work can stop at any slice, on purpose or not. The vault and the pattern scan are about the round, so doing them for every slice cost reading and judgment and told nobody anything new.

The first line under "Now" is the heartbeat: when the assistant was last active, what it was doing and the exact next step. It is rewritten before every slice, at every commit, gate run, review and merge, and before any stop.

**Why:** a stopped session looks the same as a busy one from outside, and hours went by before anyone noticed. A time that has stopped moving shows it at a glance, and one "continue" is then enough to go on. Nothing restarts by itself yet (ADR 019).

A session does not stop because its context is filling. It lets the tool compact the conversation and carries on from the heartbeat (ADR 034).

**Why:** a session that stops at its limit waits for someone to notice. Compaction drops detail from the conversation, which costs little when the state is already in files and the rules are read again.

The round ends with the owner's walk. The owner uses the real thing, follows "Your walk" (one line per criterion: what to do, what to expect), and reads the "Decisions made" list. Each decision is accepted or reversed. What the walk turns up becomes new criteria, and those are the start of the next slice.

**Why:** gates and reviewers can say whether the work matches what was asked for. Only the owner can say whether it was the right thing to ask for. The list is written for them because a walk that starts from nothing begins with working out what changed.

## 10. The three kinds of memory

| Where | What goes in it | What does not |
|---|---|---|
| `docs/HANDOFF.md`, for now | where the work stands, the next action, what waits, the active branch | reasons, recipes, anything still true next month |
| `docs/decisions/`, for why | what was decided, the facts behind it, what was turned down and when that would become right | progress, plans, how-to |
| The owner's vault, across projects | cards made from the records by a script, patterns and ideas that link one project to another | anything a project needs in order to work |

Traps and recipes that belong to one project go in `docs/reference/GOTCHAS.md`. Nothing flows from the vault back into a repository. The sync reads the default branch, so a round's records reach the vault at the first full close after its merge.

**Why:** the three go stale at different speeds. The handoff is wrong within a day, a record stays right until it is replaced, and an idea in the vault can outlive the project. Kept in one file, the parts that change would bury the parts that last. And whatever is only in a conversation is gone when the conversation ends.

## 11. What waits for the owner

Few things do, and they are listed in one place: [COLLABORATION_STANDARDS.md](COLLABORATION_STANDARDS.md), "When to ask", plus "Owner decides" in the project's contents page. Merging to main, a new dependency, a visual design not yet seen as a mock, and a change to an accepted record are on it. Everything else is decided, done and logged as one line under "Decisions made" in the handoff, with the alternative (ADR 021).

**Why:** a question stops the work until it is answered, and most of the answers were yes. Logging keeps the owner's say and moves it to the walk, where the decisions can be read together, next to the result. The cost is that a wrong call is found after it was built, which is acceptable because slices are small and easy to reverse.

When the owner leaves, they type `/away`, with a note if they like, and `/back` when they return (`docs/sop/away.md`, ADR 026). In between, no session on the machine waits on a question. What is not on the list is decided and logged as usual; what is on it is parked in the handoff with a recommendation, and the work goes on with the next item. `/back` gives a short report: what was done, which decisions to confirm or reverse, and which questions were parked.

**Why:** a session cannot tell whether anyone is there. Without a sign it either waits all night on one question or guesses at something that was the owner's to decide. The sign is for the owner to give, because an hour of reading and an hour of sleep look the same from inside a session.

## 12. How long things take, and what makes a round slow

| Step | How long |
|---|---|
| Fast tier | aim for a minute or two; if it takes longer, move the slowest gate to the full tier |
| Smoke set | aim for about a minute |
| Full gates | differs widely: under a minute for a small set of scripts, about 45 minutes in one project whose browser tests ran one at a time. The handoff has the project's own last figure |
| Review and its fixes | allow for one round of fixes after every review |
| The walk | as long as the owner takes, so it is planned for and nothing else waits on it |

The first two are aims, not measurements. Three things usually make a round slow, and none of them is writing the code:

- **Pauses.** A question asked in the middle of a slice costs the time until someone sees it, not the time to answer it. A session that stopped unnoticed costs more still. *What helps: the heartbeat, the short ask-list, questions put together in one message, and going on with work that does not depend on the answer.*
- **Merges.** Two lines of work that touch the same files are paid for twice, once to write and once to reconcile, and the reconciled result has to pass the gates again. A branch left open for weeks drifts from main in the same way. *What helps: rounds of three to five criteria, and worktrees rebased onto the round's branch, for slices that do not share files.*
- **Serial tests.** Tests that run one after another spend most of their time waiting for pages to load, and whoever waits on them does the same. *What helps: the two tiers, CI running while the next slice starts, and splitting the slow suite across workers.*

**Why write the times down:** a run that grows by a minute a week is never the reason for one bad day, so nobody fixes it. A dated figure in the handoff is what makes it visible.
