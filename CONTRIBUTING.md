# Contribute to QanoonStack

Start with a developer task and a way to tell whether it succeeded. For a bug, include a small input that fails before the change and passes afterward.

## Check the change

Use Git and Node.js 22.16 or later. The CLI has no runtime package dependencies.

```sh
npm test
npm run demo
npm pack --dry-run
```

Tests use temporary repositories and simulate GitHub writes. The demo exercises the first-run experience without a model. Check the package contents for missing files or private data before submitting a packaging change.

- **Skills** — Try one request that needs the skill and a nearby one that should skip it. Keep each skill’s resources inside its own directory.
- **Runner** — Exercise interruptions, retries and stale results. A new process must preserve user files and reject obsolete evidence.
- **Documentation** — Try the commands from a fresh checkout. Show the expected result and any permissions a developer needs.

See [the evaluation guide](docs/evaluation.md) for repeatable trials. Keep account-dependent runs opt-in.

## Open a pull request

Describe the behavior change, include the commands and results, and identify any environment you could not test. Remove private paths and tracker data from examples. Use the [security reporting guidance](SECURITY.md) for sensitive findings.
