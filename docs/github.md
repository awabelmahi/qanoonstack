# From a ready issue to a pull request

Use a trusted GitHub.com repository with Git and an authenticated GitHub CLI. The adapter uses [gh api](https://cli.github.com/manual/gh_api) with pagination and [gh pr view](https://cli.github.com/manual/gh_pr_view). Tested with gh 2.96.0. Read access covers discovery and checks. Proposing needs Git push access and permission to open pull requests.

## Set up the queue

1. In the local configuration created by `patchbaton init --apply`, set `repo` to the GitHub owner and repository, such as `team/shop`. Set `base` to your local integration reference. Set `target` only if the remote integration branch differs from the repository default. For example, use `origin/main` and `main` after fetching. Patchbaton does not fetch or advance your local base.
2. Create the `patchbaton:ready` label or set `label` to a single existing label. Include the outcome and acceptance criteria in each issue body. Use [native issue dependencies](https://docs.github.com/en/rest/issues/issue-dependencies) to express blockers.
3. Have a maintainer review the issue before labeling it. Remove the label before changing scope or handing the work to a different host. Only run unattended workers on issues whose authors and editors you trust. Labels alone do not prevent later edits.
4. Optionally [auto-add issues to a GitHub Project](https://docs.github.com/en/issues/planning-and-tracking-with-projects/automating-your-project/adding-items-automatically) with a filter such as `is:issue label:"patchbaton:ready"`. Use milestones and sub-issues for grouping. Board columns and assignments do not schedule workers. Keep one scheduler per checkout and avoid overlapping queues across clones.

The adapter requests labeled open issues oldest first, filters out PRs, and uses the REST dependency summary. A missing open-blocker count blocks dispatch. Failed reads abort discovery. Issue number, repository, label, title and body determine the revision. Comments, milestones and Project fields do not change the work contract. Copy agreed changes into the issue body. Removing a label excludes later dispatches but does not kill an active subprocess.

## Propose and review

Inspect the verified change, including all commits being pushed. With separate authorization to push and open a PR, run `patchbaton propose 7` for **issue 7**. This requires one direct HTTPS or SSH GitHub origin matching the configured repository, a clean worker checkout and a target still at the verified base. The command pushes the verified commit to `patchbaton/7` without forcing and opens or reuses an open PR. It references the issue without auto-closing it. A closed PR on that branch requires manual reconciliation.

Git push and PR creation are separate operations. If the network fails, inspect the remote branch and PR first. Retry the same command if still appropriate. A successful push can survive a failed PR request. Never assume that a PR or a passing result is current after a revision changes.

Run `patchbaton checks 88` for **pull request 88**. Compare the head and base SHAs, review decision and check results with branch rules. Empty checks and missing review decisions provide no approval. The summary is a snapshot, not a complete policy engine. Keep merge protections, deployment gates and production monitoring in the host system. Record the PR link and any follow-up on the issue, then retire the ready label. The adapter does not merge, deploy, or update Project fields.

The JSON includes `assessment.outcome`. Failed checks, a stale candidate or requested changes yield `attention`. Missing evidence, pending checks, skipped jobs or no matching local record yield `incomplete`. Both exit nonzero. Only `observed-pass` exits zero. It covers reported checks and approval at that moment. It cannot certify branch rules or predict a future merge group.

## Respond to a finding

Use the full candidate SHA from the review. Confirm that the finding belongs to this task and the command can spend another local attempt budget. Pipe a concise, reviewed correction into the CLI. Replace the example SHA with your own.

```sh
echo "Preserve spaces in shipment references. Include a padded reference in the test." | patchbaton revise 7 0123456789012345678901234567890123456789
```

This also works with a local queue. It requires the original verified candidate, current base, unchanged issue and matching command configuration. The worker receives the correction in its feedback field. The new commit must pass the configured verifier. Repeat independent review and inspect the diff before proposing the new head. An old SHA cannot replay the correction on the new candidate. The CLI never sends raw PR comments to a worker automatically.

