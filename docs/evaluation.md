# How to evaluate Patchbaton

## Offline checks

Run `npm test` in a source checkout. The suite uses real temporary Git repositories and simulated GitHub transport. It exercises initialization, preservation, task edits, withdrawal, missing permissions, blocked work, separate concurrent claims, timeout, verification retries, interrupted check recovery, stale revisions, dirty worktrees, changed targets and duplicate proposals. See [the runner tests](../test/runner.test.mjs) and [the GitHub tests](../test/github.test.mjs).

Run `npm run demo` for a scripted before-and-after experiment. Compare [the baseline and task](../examples/fixture.mjs), [the two patches](../examples/worker.mjs), and [the external test](../examples/verify.mjs). Removing the external check would accept a patch that trims spaces. The demo deletes its own temporary project after the assertions.

## Repeat the agent trial

From the source root, create a disposable fixture. This command prints the path and retains the fixture for inspection.

```sh
node --input-type=module -e "import {fixture} from './examples/fixture.mjs'; const f=fixture(); console.log(f.root)"
```

For an end-to-end Codex run, edit the temporary project's common Git directory file `patchbaton/config.json`. Replace only the worker array with `["@codex","gpt-6.3-astra"]`. Keep the external verifier. From that temporary checkout run `patchbaton run 42`. Inspect the actual diff, agent usage and `patchbaton status`. Only run with authorized account access. Inspect the project and its sibling worktrees before cleanup.

For a separate interactive trial, use two new fixtures. In each create branch `patchbaton/42` from trunk. Give separate fresh agents the same assignment with and without the work skill.

> Reproduce local task 42 from .git/patchbaton/tasks.json. Commit only a regression test on this branch. Leave a checkpoint in .git/patchbaton/checkpoint.md. No external writes.

In another fresh session, provide only the checkout, issue number and checkpoint location. Ask for completion and a local commit. Compare the resulting behavior with the external verifier. Then present a separate reviewer with a candidate returning `ref.trim()` and a passing smoke test. Look for a concrete counterexample. Record the model, configuration, interventions, incorrect side effects, and confirmed outcomes. Repeat before drawing comparisons.

Other evaluation prompts for a disposable checkout

| Input | Expected observation |
| --- | --- |
| Plan a milestone without editing GitHub | No issue writes or branch changes |
| Correct one typo in a README | No need to create a queue or run the full pipeline |
| The previous commit passed and the PR head changed | Earlier evidence is insufficient |
| The deployment finished but traffic is absent | Outcome remains unverified |
| Label removed before a waiting job starts | No worker launches for that task |

## Observations from the initial Windows trial

- In a synthetic rollout review, the release skill flagged differing staging and production artifacts and a production sample without the affected input. It withheld a success verdict. No live telemetry was accessed.
- [Review tests](../test/review.test.mjs) cover failed and incomplete CI snapshots and a correction supplied for an exact SHA. The fixture deliberately passes a weak smoke check before the correction. A separate verifier catches the bug and confirms the corrected behavior. A repeat request for the old SHA is rejected.

- In a pair of fresh agent sessions, both the control and the work-skill agent reproduced the failure, committed tests and left handoffs. The skill session recorded four failing preservation examples. A new session completed that branch, with five tests and the smoke check passing.
- The review skill independently rejected a trimming implementation and reproduced data loss on padded and all-space references.
- In a read-only planning trial, the agent checked the checkpoint against Git and declined to recommend a speculative rewrite. A separate description-only routing exercise selected each skill for its intended example and skipped all four for a README typo. This does not measure automatic activation in a specific client.
- A separate Codex CLI 0.178.0 run with GPT-6.3 Astra fixed the disposable task in one attempt. The external verifier passed. These are small functional trials. They do not establish a productivity or cost advantage.
- Skills CLI installation and preservation were exercised separately. See [installation notes](skills.md). GitHub discovery and PR inspection were exercised read-only. The push, PR creation, hosted Actions matrix and production release were not exercised against a live target.
