# Patchbaton

Hand a GitHub issue to a coding agent. Pick it up in a fresh session with the branch, the exact commit and a check you can repeat.

Use **four [Agent Skills](docs/skills.md)** with your existing tools, or add the **[local runner](docs/runner.md)** to process a queue while you’re away. The runner gives each issue its own Git worktree, sends failed checks back to the worker and stops at a local candidate for review.

## Install the skills

Run this in the project where you want to use Patchbaton. Choose your agent and the skills you want to install.

```sh
npx skills add awabelmahi/patchbaton
```

For all four skills in Codex, [use the project install](#bring-the-skills-to-your-project). The CLI is optional.

## See a bad fix get caught

From a checkout of Patchbaton, with Git and Node.js 22.16 or later, run

```sh
npm run demo
```

A shipment label loses its leading zeros. The smoke test passes. A scripted worker restores the zeros but trims spaces. A separate check catches that second bug. Watch the worker correct it, then see a fresh process recover the same commit without repeating the work.

The demo runs in a temporary repository. It needs no account, network connection or model. [Read the check](examples/verify.mjs).

If you downloaded the CLI archive, use its absolute path instead of cloning the repository.

```sh
npx --offline --yes --package="/absolute/path/to/patchbaton-0.2.0.tgz" patchbaton demo
```

## Bring the skills to your project

From the project you want to work on, install all four skills for Codex. Review any existing skills with the same names before installation.

```sh
npx --yes skills@1.11.0 add awabelmahi/patchbaton -p -a codex -s '*' -y
```

Open a new session and try one of these prompts with your own issue numbers.

| Skill | Ask your agent |
| --- | --- |
| `$patchbaton-plan` | Which issue in the shipping milestone can start today? Check blockers and open PRs. Leave the board unchanged. |
| `$patchbaton-work` | Resume #42. Reproduce the missing zeros, fix the export and commit locally. Leave a handoff. |
| `$patchbaton-review` | Review PR #57 against #42. Look for an input the smoke test misses. |
| `$patchbaton-release` | Did the fix reach staging? Check the deployed revision and repeat the original export. |

[Install one skill, update or uninstall](docs/skills.md)

## Run a queue

Use the CLI directly from the checkout with `node /path/to/patchbaton/bin/patchbaton.mjs`, or run `npm pack` there and install the resulting archive in a separate tools directory with `npm install --prefix ./tools /path/to/patchbaton-0.2.0.tgz`. The executable is in `tools/node_modules/.bin`. The examples below assume it’s on your PATH.

In a **trusted** project with a committed baseline, preview the local settings and create them.

```sh
patchbaton init
patchbaton init --apply
```

Set the worker and acceptance command in the printed config file. [Start with a local task](docs/runner.md) or [connect a GitHub label](docs/github.md). Check the queue before starting a worker.

```sh
patchbaton queue
patchbaton run 42
patchbaton handoff 42
```

Run `patchbaton watch` to keep polling. Run `patchbaton status` from another terminal to compare records with live work. A local pass applies to one candidate. Review it before explicitly running `patchbaton propose 42` to push the branch and open or reuse a PR. Use `patchbaton checks 57` with the resulting PR number to inspect integration signals.

If a reviewer catches a bug, [send a correction to that exact commit](docs/github.md#respond-to-a-finding). The runner checks the new patch locally and leaves publication to you.

**Trust boundary.** Workers and verifiers execute with the host account’s privileges. A worktree isolates files, not processes. Use a disposable, restricted machine for untrusted work. The runner never schedules merges or deployments. [Read the operating limits](SECURITY.md).

## Further reading

- [How the pieces fit](docs/design.md) · [Evidence and evaluation](docs/evaluation.md)
- [Contributing](CONTRIBUTING.md) · [MIT license](LICENSE)
