# Upgrade from Patchbaton

QanoonStack continues the same GitHub repository. Existing users can keep working on their pinned version while they switch. Stop any running watcher before changing versions.

## Skills

Install [the new skills](skills.md), check local customizations and remove only the old skills you no longer need. The Skills CLI does not rename installed folders automatically.

| Old skill | Choose by intent |
| --- | --- |
| patchbaton-plan | qanoon-plan for design, qanoon-issues for tracker work |
| patchbaton-work | qanoon-resume for recovery, qanoon-work for implementation, qanoon-fix for defects |
| patchbaton-review | qanoon-evidence for comparisons, qanoon-review for independent assessment, qanoon-pr for PR work |
| patchbaton-release | qanoon-ship for readiness, qanoon-observe for live results |

After reviewing your changes, remove the old set from your project if you installed all four for Codex.

```sh
npx --yes skills@1.11.0 remove patchbaton-plan patchbaton-work patchbaton-review patchbaton-release -a codex -y
```

## Existing runner queues

[Install the new CLI](runner.md) in a separate tools directory if you want to keep both versions. Both packages provide the `patchbaton` executable, so installing them side by side into the same prefix can replace an existing command. Use `qanoonstack` for the new runner.

Run `qanoonstack init` without flags. A preview showing `"namespace":"patchbaton"` means the runner found the original queue and will reuse its config, locks, issue records, sibling worktrees, branch prefix and default label. A new clone uses `qanoonstack`. If both queue directories exist in the same Git common directory, the runner stops. Preserve both and reconcile ownership before selecting one. Never run both versions on one queue at once.

The new package includes the old command alias and passes both QANOONSTACK_ROOT and PATCHBATON_ROOT to workers. Old absolute paths in your own configuration may still need updating. In particular a changed Codex adapter path invalidates cached verification. Inspect `qanoonstack status` and review the affected worktrees before running the queue. A change to the worker command can trigger new implementation work.

For a source checkout of this project, the new origin is `https://github.com/awabelmahi/qanoonstack.git`. Do not change the remote of a consumer project.
