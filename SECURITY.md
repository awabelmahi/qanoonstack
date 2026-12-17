# Operating QanoonStack safely

Use a trusted clone on an account with limited access. A Git worktree gives each worker separate files. **It shares Git state, host permissions, network access and the inherited environment.** Run untrusted contributions in isolated infrastructure with protected CI.

## Before enabling a queue

- Review who can edit labeled issues. A ready label can launch work and later edits can change that work. For public intake, copy approved requirements into a controlled queue or use local tasks.
- Check the worker, verifier, Git hooks, checkout filters and tests. They can run code on the host. Codex workspace-write restrictions apply to the Codex session only.
- Limit credentials and set account spending controls. Keep deployment access off the worker host. Grant push access only for an authorized proposal after stopping workers and reviewing the diff. Never include secrets in prompts, configuration, task text, check output or feedback.
- Restart the dispatcher after changing its settings. Confirm previous workers have stopped before recovering an abandoned lock.

## Before sharing a result

Inspect handoffs, screenshots and logs for private paths, diagnostics and customer data. Use independent infrastructure for high-risk checks. A hostile worker with access to the verifier can compromise local evidence.

Check the target branch, current commit, CI and approvals before merging. Enforce publication and deployment permissions in your host systems. The [runner guide](docs/runner.md) covers recovery and cleanup.

## Report a concern

Contact the repository owner privately. Include the affected revision and a minimal reproduction with dummy data. Keep credentials and private issues out of public reports.
