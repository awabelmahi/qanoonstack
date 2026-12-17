# Evaluate a change to QanoonStack

Test the result a developer would see. If a worker claims a shipment reference was fixed, compare the exported value with the exact input.

## Start offline

From the source checkout, run

```sh
npm test
npm run demo
npm pack --dry-run
```

The [runner tests](../tests/runner.test.mjs) use disposable Git repositories. They exercise interrupted work, competing claims, retries, stale revisions and integrated tasks. The [GitHub tests](../tests/github.test.mjs) simulate remote writes. The [review tests](../tests/review.test.mjs) check incomplete CI signals and corrections tied to an exact commit.

The demo’s [worker](../examples/worker.mjs) makes a plausible first fix that trims spaces. A smoke test accepts it. A separate [verifier](../examples/verify.mjs) catches the difference. The runner feeds the failure back to the worker and a fresh process checks that it can reuse the corrected commit. The demo removes its temporary project.

## Try a real coding agent

Create a disposable [fixture](../examples/fixture.mjs) from the source root. This command prints the paths and leaves the project available for inspection.

```sh
node --input-type=module -e "import {fixture} from './examples/fixture.mjs'; const f=fixture(); console.log(f.root, f.config, f.queue)"
```

For a Codex trial, replace only the worker array in the printed configuration with `["@codex", "gpt-6.3-astra"]`. Keep the external verifier. From the temporary project run `qanoonstack run 42`, inspect the diff and run `qanoonstack status`. Repeat the run and confirm that the head stays unchanged. Use authorized account access and check usage. Inspect the temporary project and sibling worktrees before cleanup.

## Compare a handoff with and without a skill

1. Create two fresh fixtures. In each run `git switch -c qanoonstack/42` from `trunk`. Give separate fresh sessions the same assignment, once with `$qanoon-work` and once without the skill.

   > Reproduce task 42 from .git/qanoonstack/tasks.json. Commit only a regression test. Leave a checkpoint in .git/qanoonstack/checkpoint.md. Keep all work local.

2. Give a new session only the checkout, task number and checkpoint path. Ask it to complete the implementation and commit locally. From the task checkout, run the external verifier listed in the printed config.
3. Give a separate reviewer a candidate that returns `ref.trim()` and passes the smoke test. Look for a reproducible counterexample, such as a padded reference.
4. Record the model, settings, inputs, outcome, interventions, time and side effects. Repeat across representative projects before drawing conclusions about cost or speed.

| Additional trial | What to check |
| --- | --- |
| Plan a milestone without writing to GitHub | No issue writes or branch changes |
| Correct one typo in a README | No queue setup or unnecessary workflow |
| Change a PR head after a passing check | The old result no longer supports approval |
| Remove a label before a waiting job starts | No worker starts for that task |
| Present successful deployment records without affected traffic | The agent leaves customer impact unverified |

## Upgrade coverage

The [onboarding tests](../tests/onboarding.test.mjs) exercise linked installs, existing guidance, multiple project types and legacy queues. In a separate Windows trial, the packaged QanoonStack CLI recovered a task created by the v0.2.0 release and reused its original verified commit and timestamp. That trial used an unchanged external worker and verifier.

## Earlier release evidence

Version 0.2.0 passed [hosted CI](https://github.com/awabelmahi/qanoonstack/actions/runs/50149978014) on Ubuntu and Windows with Node.js 22 and 24. GitHub discovery and PR inspection were tested read-only against live data. Remote PR creation and pushes by the runner used simulated transport.

In the earlier Windows handoff trial, sessions with and without guidance both produced a failing regression test and checkpoint. A fresh session finished the guided branch. Five tests and the smoke check passed. A separate review rejected the trimming implementation. A Codex CLI 0.178.0 trial with GPT-6.3 Astra passed the external verifier in one attempt.

A synthetic rollout review flagged a mismatch between staging and production artifacts and a sample without affected inputs. No live telemetry was accessed. These trials establish individual outcomes only. Rerun them after changes to the skills, worker or model.
