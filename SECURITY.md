# Operating boundary

Use Patchbaton in a trusted clone on a restricted worker account. Executables, Git hooks, tests, checkout filters and configured tools can run code. The worktree shares the repository, host identity, network access and inherited environment. The runner and verifier are **not** a sandbox. An independent test on the same host can catch mistakes but cannot establish integrity against a hostile worker. Use separate infrastructure and protected CI to verify untrusted contributions.

- Review the issue authors and everyone who can edit the issue. A ready label is a queue selector. A later edit can change the task without changing the label. For public intake, copy approved requirements to a controlled queue or use local tasks.
- Use a clean environment with only needed credentials. Keep push and deployment credentials off the worker host. Use a trusted workstation for proposal or manually transfer the reviewed commits and reverify. Never put secrets in task text, command arrays, tool output or check diagnostics.
- Review configured model, tool access, account usage and spending limits before enabling a worker. `@codex` requests workspace-write for Codex. This does not restrict other processes or a separate verifier. Local settings apply at process start. Stop watch before changing its authority.
- Treat checkpoints, worktrees and CLI output as private. They may contain local paths, issue titles and diagnostics. Inspect and redact handoffs or captures before sharing.
- Protect integration and deployment in the host system. Check branch rules, current CI, review and target again before merging. Stop workers and investigate unexpected revisions, changed commands or abandoned locks before resuming.

Report suspected security issues privately to the repository owner. Include a minimal reproduction with dummy data and the affected revision. Avoid disclosing credentials or private issue content.
