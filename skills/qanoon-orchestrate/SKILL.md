---
name: qanoon-orchestrate
description: Coordinate multiple engineering tasks, allocate isolated workers or operate a bounded QanoonStack queue. Use for dispatch and recovery across jobs.
---

# Coordinate independent work

Start with the authorized scope, integration target and stopping condition. A request for a dispatch plan stays read-only. Confirm that worker execution, delegation and any account usage are permitted.

## Decide what can run together

Check dependencies, open PRs, live ownership and local checkouts. Sequence changes that share a contract or edit the same critical files. Assign each independent worker one outcome, an isolated checkout, a base revision, acceptance evidence and a clear handoff. Reserve a single owner for integration.

## Dispatch within limits

Use the available task host. If the optional runner is configured, inspect `qanoonstack queue` and `qanoonstack status`. Check the worker and verifier commands, attempt budget, timeout and concurrency. Run `qanoonstack run 42` for one approved issue or `qanoonstack run` for the eligible batch. Substitute the actual issue number.

Use `qanoonstack watch` only for approved continuous operation. Inspect the queue's trust boundary and polling limits first. Worktrees share host privileges. A local claim covers a single clone. Keep different machines on disjoint queues. An assigned worker must not launch a nested dispatcher.

## Reconcile

Before restarting, check the live process, retained changes and locks. A missing chat does not prove a worker stopped. Preserve work after interruption. Report exhausted attempts with the last actionable failure.

Check the combined candidate against the current target before integration. Track outcomes per issue, retire completed work from dispatch and leave unresolved blockers visible. Completion of a worker does not grant permission to push, merge or deploy.
