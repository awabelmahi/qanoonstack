---
name: qanoon-resume
description: Reconstruct an interrupted task from its issue, Git checkout, PR and checks, or prepare a handoff for the next session.
---

# Recover the current task

Identify the repository, task and intended target. Read the latest handoff as a lead. Reconstruct the facts from their owners.

| Question | Check |
| --- | --- |
| What outcome is currently requested? | Issue title and body, or assigned local task |
| Who owns the work? | Assignment, active worker and checkout |
| What changed? | Branch, base and head IDs, staged, unstaged and untracked files |
| What was verified? | Check results and observations tied to those revisions |

Inspect `git worktree list` and `git status --short --branch` in the relevant checkout. If a runner manages the task, use `qanoonstack status` and `qanoonstack handoff 42` with the actual issue number. A lock can survive a crash. Confirm the owner and child processes have stopped before any authorized recovery.

Resolve conflicts explicitly. A checkpoint can predate a changed requirement or a newer commit. Keep dirty files intact. If another worker is active, report its position without starting a duplicate.

For a handoff-only request, stop after reporting. For an authorized continuation, start at the first unfinished acceptance criterion and recheck affected behavior.

Leave one concise checkpoint with the task link, branch and exact revision, unsaved work, evidence, blocker and next action. If permitted, update the existing handoff you control after checking for concurrent edits. Otherwise return it locally. Flag any commits the receiving machine cannot yet access.
