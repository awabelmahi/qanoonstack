# Running a local queue

Use a trusted checkout with at least one commit. A running `watch` command owns its poll loop. Start it under your usual service manager if it should survive closing a terminal. Each cycle waits for the prior batch to finish. A job that becomes blocked mid-run can finish locally, but the CLI rechecks the queue before reporting the result. Stop the process for an immediate cancellation.

## Give a worker one issue

Run `patchbaton init --apply` and edit the two files it prints. They live under the Git common directory, outside the tracked tree. With `repo` omitted or null, tasks.json is a local queue. Each row needs a distinct positive integer id, a title and a body. Set `blocked` to true to hold an item.

```json
[
  {
    "id": 42,
    "title": "Preserve shipment references",
    "body": "Preserve every character in a nonempty shipment reference, including spaces and leading zeros. Retain input validation."
  }
]
```

For a trusted Node project with existing tests and an authenticated Codex CLI on PATH, a minimal config.json is

```json
{
  "worker": ["@codex", "gpt-6.3-astra"],
  "verify": ["node", "--test"],
  "attempts": 2,
  "cycles": 3
}
```

Choose a meaningful acceptance command for your project. A test discovery command can succeed with zero tests. Prefer an explicit test path and an independent check outside the editable tree. Worktrees start with tracked files only. Put any required build setup in your own trusted wrapper.

Omit the model argument to use your configured default. Codex usage counts against your account. The adapter calls `codex exec` with an ephemeral session and workspace-write access, asks for a list of edits and commits locally only when the list matches the unstaged and untracked files exactly. A mismatch leaves the worktree for inspection. A local commit requires a configured Git author. On Windows use the npm-installed Codex CLI or codex.exe. Test one issue with `patchbaton run 42` before enabling watch.

## Bring your own worker

Run `patchbaton init` to preview file locations, then `patchbaton init --apply` to create missing files. Keep these local files under the common Git directory. For example, a configuration for an existing noninteractive worker and a project with Node tests could look like this.

```json
{
  "worker": ["node", "/opt/team/worker.mjs"],
  "verify": ["node", "--test"],
  "base": "HEAD",
  "concurrency": 1,
  "attempts": 2,
  "timeoutMs": 900000,
  "pollMs": 60000
}
```

Replace the worker path and verification command. Both run in the job's Git worktree. Use an executable and individual arguments. No command shell parses these arrays. On Windows use an executable such as `node` with a script instead of a batch shim. Use absolute paths for tools outside the worktree. Both processes inherit the operator environment and receive `PATCHBATON_ROOT` pointing to the invoking checkout.

Each process receives one JSON object on standard input followed by a newline. An example worker request follows.

```json
{
  "id": 14, "title": "Keep postal codes intact",
  "body": "Export 02108 exactly.", "revision": "task-content-digest",
  "blocked": false, "base": "resolved-base-sha", "branch": "patchbaton/14",
  "attempt": 1, "feedback": ""
}
```

The worker should inspect the branch, change only the assigned behavior, commit its work on that branch, leave a clean tree and exit successfully. The verifier receives the same request plus `head`, the candidate commit. Exit zero only on acceptance. Check the actual behavior. For example, compare the exported postal code byte for byte against the input. For a stronger check keep the expected result and test harness outside the editable worktree.

On failure the next attempt in the same batch receives a diagnostic and up to the last 4,096 characters of combined process output. Keep output short and free of secrets. Treat feedback and task content as untrusted data. Raw output is not retained by the runner. After a restart only the checkpoint reason is available.

## Inspect and recover

Before integrating a candidate, remove its row from the local queue or retire its GitHub ready label. Existing records and branches stay available. The runner detects a candidate commit already in the base history and reports it as stale instead of starting another worker. Squash merges and cherry-picks may change the commit ID. Always retire completed work explicitly.

- `patchbaton run 14` takes one snapshot. `patchbaton status` shows the recorded revision, branch, workspace, state, attempts and timestamp. `patchbaton handoff 14` prints a checkpoint for a reviewer.
- Records live in `patchbaton/14.json` under the common Git directory. Branch `patchbaton/14` stays checked out in a sibling named `<primary-checkout>.patchbaton/14`. Keep the checkout and its name stable. Use a separate clone for a different queue. Never reuse an issue ID for unrelated work.
- A verified result applies to one task revision, clean worktree, commit, resolved base and pair of command arrays. A changed verifier rechecks a committed candidate. If you replace a tool in place, change its command arguments too, for example by passing a new version to a wrapper. The runner cannot detect changes inside external tools.
- A failure consumes an attempt. Repeated polls do not retry an exhausted unchanged job. Inspect the workspace, fix the problem and raise `attempts` to allow more tries. Each command has its own timeout. Set `cycles` to a positive integer to cap watch cycles. These limits are per invocation and cannot enforce a spending limit.
- A stale record needs investigation. Commit or safely preserve uncommitted edits before retrying. If the base moved, integrate it in the issue branch after review. The runner never resets or force-pushes a branch. Fetch current remote refs yourself when using a remote-tracking base.
- An exclusive `14.lock` containing the dispatcher's PID prevents duplicate local execution. After a host crash, confirm the dispatcher and its workers are gone and inspect the Git worktree before removing that specific orphaned lock. A new run can then resume. Do not break a live lock.
- Press Ctrl+C to stop claiming work and request termination of active processes. Shutdown is best effort. Workers should wait for their children and avoid detached background processes.

Watch reads configuration once at startup and rereads the queue each cycle and before work attempts. Restart it after editing settings. The default is a 60-second pause between batches with no cycle limit. Three consecutive polling errors stop the process. Monitor the newline-delimited JSON on stdout and errors on stderr. A failed, stale or busy result gives a nonzero exit on a single run. A skipped blocker only fails a run when selected individually. A verified result can be reused without rerunning commands. For changed acceptance logic version the verifier command.

To retire the runner, stop the process and preserve any needed commits. Inspect `git worktree list` and remove only reviewed, clean task worktrees with `git worktree remove <path>`. Branches remain available. Archive the printed settings and records privately. Skill removal is separate.

A worktree shares Git state and the host account's privileges. It provides separate files, not a security boundary. Run untrusted changes in isolated infrastructure. Use a single dispatcher per clone to enforce a shared concurrency budget. Independent clones do not share locks. Assign disjoint work before running multiple machines. Local verification alone does not authorize a merge or deployment.
