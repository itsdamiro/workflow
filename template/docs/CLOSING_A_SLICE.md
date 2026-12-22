# Closing a slice

> A slice is one shippable step of a plan (one decision record's worth). Copy this checklist into the working notes and tick it as you go. The "return to" lines are part of it: a check that fails sends the work back, it does not get noted and carried on.

Size the close to the slice, and say which size it is when the slice starts. A **small slice** changes no behaviour a test would pin: prose, docs, user-facing copy, comments. It needs no decision record and runs steps 3, 7, 8 and 9. Every other slice is a **full slice** and runs all nine. A small slice that grows new behaviour becomes a full one.

## Contents
1. The checklist
2. The two tiers
3. Why each step is there

## 1. The checklist

- [ ] **1. Decision first.** The choice is written down (an ADR, or the project's equivalent) *before* the code. The owner's yes is needed only for what is on the list in `COLLABORATION_STANDARDS.md`, "When to ask". *If a real choice turns up mid-slice and it is on that list, stop and return to 1. Otherwise add it to the decision record and to "Decisions made" in the handoff, then carry on.*
- [ ] **2. Tests with the code.** Every behaviour has a test; every new test has been seen to fail (mutation check: `python3 scripts/mutate.py mutants.json`). A survivor gets a test, or one line saying why it is an equivalent change. *If a mutant survives and the code is wrong, return to 2.*
- [ ] **3. Gates.** `scripts/gates --fast` passes, and so do the tests of what the slice touched (section 2). The full gates (`scripts/gates`) pass before every handoff for the owner's walk and before any merge to main. Do not pipe a gate through `tail` or `head` (it hides the exit code). *If a gate fails, fix the cause and return to 3; never skip or loosen the gate. If CI is red on an earlier slice of the round, fixing it is this slice's first job.*
- [ ] **4. The real thing.** Anything a mock cannot judge (layout, drag and drop, a real server, a real model) is checked in the real environment, driven by a script, not by eye. Then, for anything with a screen, look at it as well: a script checks only what someone thought to assert. *If it disagrees with the mocked tests, the tests were wrong: return to 2.*
- [ ] **5. Review, two lenses.** Both run over the whole diff of the slice, by readers who did not write it. Subagents may be used for either, briefed per `CODE_QUALITY_STANDARDS.md` §13; one focused agent, not several, unless the level warrants it.
      - **5a. Correctness: `/code-review`**, at `high` by default; `xhigh` or `max` only for a slice that touches data, links, permissions or a real user's files and where `high` leaves doubt. Say the level before running it: higher levels and subagents cost more tokens. It is required for a slice that changes code you will rely on (`/handoff full` runs it); a slice that changes only prose may skip it, and the report says so. A subagent never replaces it. (`ultra`, the billed cloud review, is the owner's to launch.)
      - **5b. Over-engineering:** is every new thing earning its place? Look for duplicated logic that could be one function, walks or requests done twice, options nothing uses, abstractions with one caller, defensive code for a case that cannot happen, a new file where an edit would do (`/simplify`, or a subagent with that brief). *Every real finding returns to 2, then 3 again; a finding you decline gets one line saying why. A simplification is a change like any other: tests first, gates after, and behaviour the tests pin must not move.*
- [ ] **6. Generated output.** Anything built from source (a bundle, a lockfile, a vendored build) is rebuilt and committed as **its own commit**, after the source commits. Never stage a directory that mixes source and output.
- [ ] **7. Commits.** One commit per logical item; authored as the owner, no trailer. Commit on the round's branch (`round/<n>` or `round/<name>`), never on main. This needs no go-ahead: it is part of the slice. Nothing reaches main without the owner's word.
- [ ] **8. Stale-statement sweep.** `grep` the repo's docs for each claim this slice made false ("not built", "not remapped", the old behaviour) and fix every hit, including the decision record's own Status and index line. Include what ships to users or is read by the product itself (a help or reference library the assistant quotes, user-facing messages): a stale line there is repeated to users as fact.
- [ ] **9. Handoff.** Rewrite `docs/HANDOFF.md` (volatile facts only), move anything durable to `docs/reference/` or a decision record, clear "Decisions made" once the owner has reviewed it, and, for a `/handoff full` close, run the handoff check. *If the check fails, fix the handoff and run it again.* Read it for private names and home paths, commit it on its own, then push the round's branch (never forced): CI runs the full gates there while the next slice starts.

## 2. The two tiers

Each gate in `scripts/gates.conf` is `fast` or `full`, written after its name (`lint fast | . | ruff check .`); a gate with no tier is full.

- **Fast** is what a slice can afford to wait for: format and Markdown checks, the record check, lint, typecheck, unit tests and the smoke set. A gate that grows slow moves to the full tier; it never leaves the list.
- **The tests of what the slice touched** are three things: every test file the slice added or changed; the tests of each source file it changed, found by the project's naming or by searching the tests for the file's name; and the end-to-end test of each screen or command whose behaviour it changed. Run them by name (`pytest -q tests/test_merge.py`). They are not a gate, because they differ each time. If you cannot tell which tests cover a file, run the whole suite of its folder.
- **The smoke set** is the few end-to-end tests that show the project still starts and its main path works. The project names them, as one gate marked fast: `smoke fast | ui | npx playwright test --grep @smoke`, or a command that lists the test files. Keep it to about a minute. Add a test when a full run catches a break of the main path that the fast tier missed.
- **Full** is every gate, both tiers: `scripts/gates` with no option. It counts when it passes locally, or as a green CI run of the exact commit being handed over or merged, which is the same command on a clean checkout. A gate that cannot run in CI is run locally at that point. A pass of an earlier commit counts for nothing, unless only `docs/HANDOFF.md` has changed since and the fast gates pass on it.

A slice closed on the fast tier is reported as that: "fast gates and the slice's tests pass; full run pending in CI". Making the full run faster: `docs/reference/CODE_REVIEW_STANDARDS.md`, "Making the full gates faster".

## 3. Why each step is there

- **1 and 8** keep the written record true. A record that disagrees with the code is worse than none.
- **2** catches tests that cannot fail, which is the commonest way a green suite lies.
- **3** is the only evidence that "done" means done (`CODE_QUALITY_STANDARDS.md` §7). It has two tiers because a full run can take longer than the slice did, and an assistant waiting on it does nothing else; the slow gates run in CI meanwhile and still stand between the work and main.
- **4** exists because mocks pass while the real page or process shows something else.
- **5** finds what the author cannot see; budget for a round of fixes after it. Correctness and simplicity are different questions and a reader holding one tends to miss the other, so they are asked separately.
- **6** keeps reviewable diffs reviewable.
- **7 and 9** push every slice because work on one machine is one reboot away from gone. The branch is what makes that safe to do without asking: main does not move.
- **9** is how the next session, possibly with no memory of this one, starts in the right place.
