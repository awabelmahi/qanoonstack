---
name: qanoon-work
description: Implement an assigned feature, refactor or behavior change against an existing work item. Use for scoped delivery rather than defect diagnosis or routine untracked edits.
---

# Deliver the assigned change

Read the work item and the project conventions that affect the change. Confirm the intended outcome, constraints, ownership and checkout. A request to estimate or explain a change stays read-only.

## Establish a useful baseline

Find the nearest working example, the caller that depends on it and the command or user path that exercises it. For a refactor, capture the behavior to preserve. For a new feature, define the visible result and one existing behavior that must remain intact.

Implement the smallest coherent change that covers the acceptance examples. Use current extension points where they fit. If the requested approach conflicts with the evidence, preserve the outcome and explain the trade-off. Surface material changes to the agreed scope before substituting a different result.

## Check the result

Exercise the changed path and its most exposed boundary. Inspect the final diff and separate pre-existing issues from new failures. Correct regressions within scope. Identify requirements that you could not verify and why.

Respect the assigned workspace and commit policy. A managed worker may rely on its adapter to stage and commit files. Do not start another scheduler. Keep unrelated edits intact. Report the exact revision or outstanding changes, evidence and any remaining delivery step. Publishing requires its own authority.
