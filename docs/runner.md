# Run one task in a Git worktree

Use the runner when you want a process to pick up work, run an agent, check its commit and retry a failed check. For a single interactive session, the [skills](skills.md) work on their own.

Start in a trusted Git checkout with at least one commit and a Git author configured. Use Git and Node.js 22.16 or later. The examples assume `qanoonstack` is on your PATH. From a source checkout, you can substitute `node /path/to/qanoonstack/bin/qanoonstack.mjs` for `qanoonstack`.

To install the CLI in your project, run the following from its root with npm. This adds a development dependency and may update your lockfile. Prefix the commands below with `npx` for a local install.

```sh
npm install --save-dev https://github.com/awabelmahi/qanoonstack/releases/download/v0.3.0/qanoonstack-0.3.0.tgz
npx qanoonstack demo
```

The demo uses a scripted worker and a disposable repository. It needs no model or GitHub account.

## Configure your project

```sh
qanoonstack init
qanoonstack init --apply
```

Inspect the detected commands and paths in the preview. Applying it creates missing local settings under the common Git directory. It leaves existing files in place. Use the printed paths, especially in [an upgraded project](migration.md).

In `config.json`, set a worker and a command that tests the requested behavior. This example assumes an authenticated Codex CLI on PATH and an existing Node test for shipment labels. Substitute a test that exists in your project.

```json
{
  "worker": ["@codex", "gpt-6.3-astra"],
  "verify": ["node", "--test", "tests/label.test.mjs"],
  "attempts": 2,
  "cycles": 3
}
```

Omit the model argument to use the Codex default. Codex usage counts against your account. The adapter starts an ephemeral workspace-write session. It commits only when the reported file list matches the unstaged and untracked edits. If they differ, inspect the worktree. On Windows use the npm-installed Codex CLI or `codex.exe`.

Keep `repo` unset or null for a local queue. In `tasks.json`, add an item with a unique positive integer ID, title and acceptance criteria. Set `blocked` to true to hold it. Use a separate clone for a different queue.

```json
[
  {
    "id": 42,
    "title": "Preserve shipment references",
    "body": "Keep every character in a nonempty shipment reference, including spaces and leading zeros. Retain input validation."
  }
]
```

For a shared backlog, [connect GitHub Issues](github.md) instead.

## Run and inspect

```sh
qanoonstack queue
qanoonstack run 42
qanoonstack status
qanoonstack handoff 42
```

The worker edits a separate checkout and commits to `qanoonstack/42`. The verifier runs there. On failure, the worker gets the diagnostic for another attempt. If verification passes, inspect the diff against the base SHA in the handoff. Nothing has been pushed.

The checkout stays in `<primary-checkout>.qanoonstack/42`. A record in `qanoonstack/42.json` under the common Git directory lets a new process resume. Keep the checkout path stable. Never reuse an ID for unrelated work.

## Keep a queue running

Run `qanoonstack watch` under your usual supervisor if it needs to outlive your terminal. It reads settings at startup and refreshes the queue between batches and before attempts. Restart it after changing settings. Monitor JSON lines on stdout and errors on stderr. Three consecutive polling errors stop the process.

| Setting | Default | Scope |
| --- | --- | --- |
| `base` | `HEAD` | Starting ref in the invoking checkout |
| `concurrency` | 1 | Jobs per dispatcher |
| `attempts` | 2 | Attempts for unchanged work |
| `timeoutMs` | 900000 | Each worker or verifier process |
| `pollMs` | 60000 | Pause after a batch finishes |
| `cycles` | Unlimited | Batches per watch invocation |

Run one dispatcher per clone. Locks are local. Assign separate queues to different machines. These limits do not cap spending. A job already in progress may finish after its label is removed. Ctrl+C stops new claims and requests cancellation of running processes. Confirm child processes stopped before recovering a job.

## Read the result

| State | What to do |
| --- | --- |
| `verified` | Review the candidate. A repeat run can reuse the result for the same task revision, clean checkout, head, base and commands. |
| `blocked` | Resolve the dependency or clear the local hold. A batch skips blocked jobs. Selecting a blocked task by number exits nonzero. |
| `failed` | Inspect the worker and verifier. After correcting the cause, raise `attempts` to retry an exhausted job. Polling alone cannot renew its budget. |
| `stale` | Check the task, Git refs and worktree. Preserve pending edits. Fetch remote refs yourself and integrate a moved base into the issue branch after review. |
| `busy` | Check the dispatcher PID in the issue’s lock file. Only remove an abandoned lock after confirming the dispatcher and all workers have stopped and inspecting the checkout. |

A single run exits nonzero for failed, stale or busy work. A verifier command change rechecks a candidate. For an external tool replaced in place, change its command arguments too, for example by passing a new version to a wrapper. The runner cannot see changes inside external tools.

## Bring your own worker

Use arrays of executable names and arguments. For example, set `worker` to `["node", "/opt/team/worker.mjs"]`. No shell parses the array. On Windows use an executable such as Node with a script instead of a batch shim. Supply absolute paths for external tools.

Both commands run in the task worktree, inherit the host environment and receive `QANOONSTACK_ROOT` pointing to the invoking checkout. A fresh worktree starts with tracked files. Put dependency setup in a trusted wrapper. Read [the operating boundaries](../SECURITY.md) before running unattended.

Each process receives one JSON object on standard input followed by a newline. Example worker input follows.

```json
{
  "id": 42,
  "title": "Preserve shipment references",
  "body": "Keep spaces and leading zeros.",
  "revision": "task-content-digest",
  "blocked": false,
  "base": "resolved-base-sha",
  "branch": "qanoonstack/42",
  "attempt": 1,
  "feedback": ""
}
```

The worker must commit a scoped change on the assigned branch, leave a clean tree and exit successfully. The verifier receives the candidate SHA in an additional `head` field. Exit zero only if the behavior passes. Test discovery alone may succeed with zero tests. Keep critical checks outside the editable tree.

On failure the next attempt in the batch can receive up to the last 4,096 characters of combined output. Keep diagnostics free of secrets. The checkpoint retains a reason, not full output. Wait for child processes to finish.

## Retire a task

After final review, remove the local row or GitHub ready label before integration. The runner detects a candidate already in the base history, but squash merges and cherry-picks can change commit IDs.

To retire the runner, stop it and preserve needed commits. Inspect `git worktree list`. Use `git worktree remove <path>` only for clean, reviewed task checkouts. Branches remain available. Archive local records privately. [Skill removal](skills.md) is separate.
