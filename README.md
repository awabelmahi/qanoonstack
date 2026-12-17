# QanoonStack

[![Release](https://img.shields.io/github/v/release/awabelmahi/qanoonstack?label=release)](https://github.com/awabelmahi/qanoonstack/releases/latest)
[![CI](https://github.com/awabelmahi/qanoonstack/actions/workflows/check.yml/badge.svg?branch=main)](https://github.com/awabelmahi/qanoonstack/actions/workflows/check.yml)
[![Language](https://img.shields.io/github/languages/top/awabelmahi/qanoonstack)](https://github.com/awabelmahi/qanoonstack/search?l=javascript)
[![License](https://img.shields.io/github/license/awabelmahi/qanoonstack)](LICENSE)
[![Stars](https://img.shields.io/github/stars/awabelmahi/qanoonstack?style=flat)](https://github.com/awabelmahi/qanoonstack/stargazers)

**A GitHub workflow for coding agents, from the first issue to the release check.**

QanoonStack gives your agent 12 skills for planning work, making changes and checking what shipped. Start a new chat halfway through a feature and the next agent can pick up the issue, find the branch and see which checks still need to run.

## Get started

Run this in the project you want to work on. Choose your coding agent and the skills you need. Include **qanoon-init** for the guided setup.

```sh
npx skills add awabelmahi/qanoonstack
```

Open a new session in that project and ask your agent to inspect it.

> Initialize QanoonStack here. Find the build and test commands, check how CI runs and show me a first task. Preview changes before writing anything.

You can use the skills on their own. Add the [optional runner](#run-a-queue) when you want a process to pick up issues and run checks while you're away.

[Install for Codex](docs/skills.md) | [Upgrade from Patchbaton](docs/migration.md) | [Connect GitHub](docs/github.md)

## How it works

```mermaid
flowchart LR
  A["State<br/>Issue, owner and acceptance criteria"] --> B["Execution<br/>Branch, worktree and commit"]
  B --> C["Verification<br/>Tests, PR review and rollout"]
  C -->|Correction| B
  C -->|Follow-up issue| A
```

- **State** lives in GitHub and Git. Issues describe the outcome, Projects show priorities and commits record the work.
- **Execution** happens in your agent session or in separate Git worktrees managed by the runner.
- **Verification** ties evidence to a specific change. Reviewers can send a correction back to the worker or check whether a deployed fix reached users.

## Pick a skill

Use the skill that fits the task. A small fix can start at `qanoon-fix` and go straight to review.

| State | When to use it |
| --- | --- |
| [qanoon-init](skills/qanoon-init/SKILL.md) | Set up a project around its existing tools and conventions. |
| [qanoon-plan](skills/qanoon-plan/SKILL.md) | Break an objective into changes with testable outcomes. |
| [qanoon-issues](skills/qanoon-issues/SKILL.md) | Organize issues, dependencies, milestones and GitHub Projects. |
| [qanoon-resume](skills/qanoon-resume/SKILL.md) | Reconstruct unfinished work or leave a handoff. |

| Execution | When to use it |
| --- | --- |
| [qanoon-work](skills/qanoon-work/SKILL.md) | Implement a scoped feature or change. |
| [qanoon-fix](skills/qanoon-fix/SKILL.md) | Reproduce a defect, fix it and check for regressions. |
| [qanoon-orchestrate](skills/qanoon-orchestrate/SKILL.md) | Assign independent work and coordinate integration. |

| Verification | When to use it |
| --- | --- |
| [qanoon-evidence](skills/qanoon-evidence/SKILL.md) | Capture comparable behavior before and after a change. |
| [qanoon-review](skills/qanoon-review/SKILL.md) | Check a candidate independently against the issue. |
| [qanoon-pr](skills/qanoon-pr/SKILL.md) | Prepare a pull request or respond to review findings. |
| [qanoon-ship](skills/qanoon-ship/SKILL.md) | Check a release candidate and its rollout plan. |
| [qanoon-observe](skills/qanoon-observe/SKILL.md) | Check production behavior and turn regressions into follow-up work. |

## Try a handoff

Imagine customers report that an export drops the leading zeros in their shipment references. In Codex, start with the issue.

> $qanoon-fix Reproduce #42 with a padded reference. Fix the export, commit locally and leave the failing example for review.

In a fresh session, give a second agent the issue number.

> $qanoon-resume Find the candidate for #42. Tell me what changed, what passed and what still needs review.

> $qanoon-review Check that commit against #42. Try spaces and leading zeros together. Report a counterexample if you find one.

The reviewer can follow the evidence without reading the first conversation. For a runnable version, see the [offline example](examples/README.md).

## Run a queue

The optional CLI runs on one host with Git and Node.js 22.16 or later. Try its self-contained demo without installing a model or connecting GitHub.

```sh
npx --yes --package=https://github.com/awabelmahi/qanoonstack/releases/download/v0.3.0/qanoonstack-0.3.0.tgz qanoonstack demo
```

For real work, [configure a worker and a verifier](docs/runner.md), then run `qanoonstack watch`. The runner polls a local queue or labeled GitHub issues, skips blocked tasks, checks each candidate and retries failures within your limits. Publishing a PR is a separate command. Merging and deployment stay under your existing controls.

Worktrees share the host's permissions. Read the [operating boundaries](SECURITY.md) before running unattended.

## Project guide

[Architecture](docs/design.md) | [Tests and trials](docs/evaluation.md) | [Contributing](CONTRIBUTING.md) | [MIT license](LICENSE)
