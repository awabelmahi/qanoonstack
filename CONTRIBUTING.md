# Contributing

Use Git and Node.js 22.16 or later. The CLI has no runtime package dependencies. Run `npm test` from the checkout. The tests create disposable repositories and simulate GitHub writes. Run `npm run demo` for the same handoff a first-time user sees. Inspect `npm pack --dry-run` for packaging changes.

Describe the user-visible failure and the smallest scenario that distinguishes the fix from a plausible wrong result. Include the commands you ran and any environment you could not check. Preserve existing user files and keep public examples free of private paths or tracker data.

For skill changes, compare a task that should use the skill with a nearby one that should skip it. Follow [the trial guide](docs/evaluation.md). For runner changes, test interruption and replay as well as success. A fresh process must be able to reject stale evidence. Keep account-dependent tests separate and opt-in.
