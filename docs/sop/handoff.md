# SOP: close with `/handoff`

For any assistant. There are two closes (ADR 023). Do the one the table gives; do not choose the other yourself.

| | Light | Full |
|---|---|---|
| When | a slice in the middle of a round | once, at the handoff for the owner's walk |
| Started by | `/handoff`, or by reaching the end of the slice checklist | the owner: `/handoff full` (`check` means the same), or in words |
| Does | commit, push the round's branch, handoff and heartbeat | that, plus every gate, the vault sync, the stats row, the pattern scan, note proposals, the checks and "Your walk" |
| Steps | below | `docs/sop/handoff-full.md`, all of it |

On a project with no round branch, every slice is its own round: read `docs/sop/handoff-full.md`, which says what plain `/handoff` runs there.

## The light close

1. **Finish the checklist.** Do the steps of `docs/CLOSING_A_SLICE.md` that are not ticked yet. Its steps 3, 7 and 9 are the close: fast gates, commit, handoff with its heartbeat, push. Nothing touches the vault. If a gate fails and you cannot fix it, commit nothing but the heartbeat that says so, and tell the owner.
2. **Report** in a line or two: what was pushed, what failed or was left out, and that a fresh session can start. After the round's last slice, say that the round is ready for `/handoff full`.

## Do not

- Use `git add .`, `-A` or `-u`, force-push, add an attribution trailer, or merge to main. Anything that reaches main waits for the owner's word.
- Commit a `docs/HANDOFF.md` that git does not track yet without asking the owner once: it may date from when the file was private.

Under Gemini CLI, also read `docs/sop/handoff-gemini.md`. An adapter (the Claude skill, the Gemini command) says "follow this file" and nothing more.
