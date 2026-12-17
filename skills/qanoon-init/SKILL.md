---
name: qanoon-init
description: Set up QanoonStack in a new or existing repository. Inspect the stack, test commands, CI and agent instructions before proposing or applying onboarding changes.
---

# Start in the repository

Identify the root and existing guidance. From the root, run `node <skill-directory>/scripts/inspect.mjs` using the absolute directory containing this skill. This reads local metadata without running project code. If Node is unavailable, inspect manifests, lockfiles, task runners and CI directly.

Check the detected commands against the contributing guide, workspace boundaries and the CI jobs that actually run. A checked-in script name alone does not prove a test exists. Identify the shortest way to exercise one real user outcome. Flag missing infrastructure explicitly.

## Set up only what the user requested

- For an assessment, return the commands, their sources, any gaps and a suggested first task. Leave files unchanged.
- For initialization, preserve existing rules. If the repository has no agent guide, the script's `--guide` option creates a starter AGENTS.md without replacing an existing file. Review and tailor it. If guidance exists, integrate only missing information within the user's scope. Avoid duplicating an existing guide or embedding board status.
- When GitHub work is requested, inspect the actual remote, issue conventions and branch protections. Suggest a bounded first issue with one observable outcome. Creating issues or activating a queue requires permission. A ready label can start a worker.
- The optional runner is separate from these skills. For requested unattended work, use `qanoonstack init` to preview, then `qanoonstack init --apply` to create missing local settings. Choose a trusted worker and a meaningful verifier before dispatch. Never start a paid or unattended run on installation.

Show the changed files and one next action the developer can try now. Distinguish commands you discovered from checks you ran.
