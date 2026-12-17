# From a GitHub issue to a reviewed patch

Use a trusted GitHub.com checkout and an authenticated [GitHub CLI](https://cli.github.com/manual/). Reading the queue and checking a PR require read access. Only `propose` pushes a branch and opens a PR. Keep automatic merging, deployments and production credentials outside the runner.

## Choose work

Start with [a configured worker and verifier](runner.md). Add these fields to the local `config.json` using your repository and integration branch.

```json
{
  "repo": "team/shop",
  "label": "qanoonstack:ready",
  "base": "origin/main",
  "target": "main"
}
```

`base` is a local Git ref. Fetch it before dispatch. `target` is the branch on GitHub and defaults to the repository’s default branch. Check [migration](migration.md) before changing an existing queue.

1. Describe the expected behavior and acceptance examples in the issue body. Use [issue dependencies](https://docs.github.com/en/rest/issues/issue-dependencies) for blockers. Sub-issues and milestones group work.
2. Check ownership and any existing PR. Review who can edit the issue. Apply the ready label only when a worker may start. A running dispatcher can pick it up on the next poll.
3. Optionally [add labeled issues to a Project](https://docs.github.com/en/issues/planning-and-tracking-with-projects/automating-your-project/adding-items-automatically) with `is:issue label:"qanoonstack:ready"`. Use the board for priorities and visibility. The scheduler reads labeled open issues oldest first.

The runner skips PRs and blocks issues with open or unknown dependency counts. Failed reads stop discovery. Changes to the repository, issue number, label name, title or body invalidate the previous task revision. Move agreed requirements from comments into the body. Remove the label before changing scope or handing work to another machine. Removing it cannot cancel a running command.

## Verify locally

For issue **42**, fetch the base, check the queue and run just that issue.

```sh
git fetch origin
qanoonstack queue
qanoonstack run 42
qanoonstack handoff 42
```

Check the handoff for `verified`. Review every commit and the diff from the recorded base. Keep worktree paths, secrets and private diagnostics out of shared evidence.

## Open the pull request

When authorized to publish the branch and PR, run

```sh
qanoonstack propose 42
```

The command checks for a single direct GitHub origin matching the configured repository, a clean worker checkout, a current issue and a target still at the verified base. It pushes the exact commit without forcing and opens or reuses a PR for `qanoonstack/42`. The PR references the issue without auto-closing it.

A push can succeed while PR creation fails. Inspect the remote branch and PR before retrying. A closed PR on that branch requires manual reconciliation.

## Check the PR

Use the **PR number**, for example `qanoonstack checks 57`. The JSON includes `assessment.outcome`.

| Outcome | Meaning |
| --- | --- |
| `attention` | A reported check failed, a reviewer requested changes, or another blocking condition exists. Inspect `blockers`. |
| `incomplete` | Evidence is missing or pending. Inspect `unknown` for skipped jobs, absent approval or missing local records. |
| `observed-pass` | The reported checks, approval, integration signals and matching local record passed at inspection time. |

Only `observed-pass` exits zero. Recheck the target, head and branch policies before integration. A snapshot cannot establish a future merge group’s result.

## Respond to a finding

If the original issue remains unchanged, send the worker a reviewed correction for the verified commit. Replace the sample SHA with the full reviewed SHA. This starts another local attempt budget.

```sh
echo "Preserve spaces in shipment references. Add a padded reference to the test." | qanoonstack revise 42 0123456789012345678901234567890123456789
```

The worker receives the correction in its feedback field. Raw PR comments never go to the worker automatically. The base, candidate, task revision and configured commands must still match. The new commit must pass the verifier. Repeat independent review before proposing it. This command also works with local tasks.

Record the PR link and remaining work on the issue. Retire the label after final checks and before merging. The runner leaves board updates, integration and deployment to your team.

