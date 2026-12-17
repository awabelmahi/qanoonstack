# Use Patchbaton with a coding agent

Install the skills in the **project you want to work on**. The source is a separate, reviewed checkout of Patchbaton. Each skill works on its own, with the Git, tracker and test tools your agent already uses. Installing skills does not start workers or grant access to GitHub.

## Install

With Node and npm available, replace `/path/to/patchbaton` with the absolute path to that checkout. First list the skills, then install for Codex in this project.

```sh
npx --yes skills@1.11.0 add "/path/to/patchbaton" --list
npx --yes skills@1.11.0 add "/path/to/patchbaton" -p -a codex -s '*' -y
```

For review alone, replace `-s '*'` with `-s patchbaton-review`. Check for local edits or name collisions before using `-y`. Inspect the installed files in `.agents/skills/` and the lockfile diff. A local source in `skills-lock.json` can point outside the repository. Review it before sharing. For other agents, consult [Vercel's Skills CLI](https://github.com/vercel-labs/skills) for supported targets.

## Try a handoff

Start a fresh session from your project. These are example requests for a sample issue. Replace the numbers with your own.

| When | Prompt |
| --- | --- |
| Choosing work | `$patchbaton-plan Which export issue can start today? Check blockers and existing PRs. Leave the tracker unchanged.` |
| Implementing | `$patchbaton-work Fix #42 in the assigned checkout. CSV export must preserve leading zeros. Commit locally and leave a handoff. Do not push.` |
| Resuming in a new session | `$patchbaton-work Resume #42 from the issue and Git. Report any mismatch before editing.` |
| Reviewing in a separate checkout | `$patchbaton-review Check PR #57 against #42. Try to find a case the existing tests miss. Report findings here.` |
| Checking rollout | `$patchbaton-release Did the deployed export fix reach users? Check the artifact and the original scenario. Read only.` |

For a handoff across machines, make the commit and checkpoint accessible to the next worker through approved channels. A local commit alone stays on that machine. A typical checkpoint records the issue, branch, revision, remaining edits, exact verification and next action. Prefer a single updated checkpoint to a series of summaries.

Keep required branch rules in CI. If an agent misses a skill, invoke it explicitly. [Vercel's Next.js evaluation](https://vercel.com/blog/agents-md-outperforms-skills-in-our-agent-evals) found unreliable implicit activation in that setting. For a project that needs persistent navigation, add a short pointer to the existing guide rather than copying every procedure into it.

## Update or remove

Update the source checkout, review changes and rerun the same `add` command. In our local-path trial, `skills update` skipped the source. Reinstalling with `add` refreshed the changed file.

Run removal from the consumer repository, naming only the skills you installed.

```sh
npx --yes skills@1.11.0 remove patchbaton-plan patchbaton-work patchbaton-review patchbaton-release -a codex -y
```

Check the diff. The CLI can leave an empty `skills-lock.json`. Remove it only if it was created by this installation and no other entries depend on it.

## Reproduce the installation check

Use disposable Git repositories. On a fresh one, install only review and inspect its `SKILL.md`. In a second one, commit an existing `AGENTS.md` and an unrelated skill. Install all four, edit a skill in a temporary copy of the source, then repeat installation from that copy. Confirm the change appears, remove all four and verify that `git diff HEAD` is empty and only the expected lockfile may remain untracked.

Tested on Windows with Node 24 and Skills CLI 1.11.0. This tests file installation and preservation. It does not measure model quality or prove automatic skill selection.
