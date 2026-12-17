# Install QanoonStack

Use the [Skills CLI](https://github.com/vercel-labs/skills) from the root of your own project. Installation adds instructions and supporting files. It does not start an agent, create issues or install the optional queue runner.

## Choose an installation

For an interactive selection, run `npx skills add awabelmahi/qanoonstack`. To see the available skills without installing them, run

```sh
npx skills add awabelmahi/qanoonstack --list
```

To install the full set in the current project for Codex, check for conflicting local skills first. The `-y` flag accepts the installer prompts.

```sh
npx --yes skills@1.11.0 add awabelmahi/qanoonstack -a codex -p -s '*' -y
```

For a smaller start, install just setup and review.

```sh
npx --yes skills@1.11.0 add awabelmahi/qanoonstack -a codex -p -s qanoon-init qanoon-review -y
```

For another supported agent, use the interactive picker. Clients vary in how they invoke skills and which tools they expose. The commands above were tested with the Codex target.

## First session

Open the consumer project in a fresh session. Try `$qanoon-init Inspect this repository and show me the test commands. Leave all files alone.` The included inspection script reads project metadata and suggests checks. It does not execute project scripts. If you want a starter guide, ask for one. The script preserves existing AGENTS.md files.

For a demonstration without your own project, try the [offline example](../examples/README.md). To set up a background queue, use the [runner guide](runner.md).

## Update and remove

Review upstream changes and repeat the install command for the skills you want. For local development, replace the GitHub slug with an absolute path to the source checkout. Refresh local-path installations by repeating `add`. Check lockfiles for private local paths before committing.

Remove individual skills from the consumer project by name. For example, undo the smaller install with

```sh
npx --yes skills@1.11.0 remove qanoon-init qanoon-review -a codex -y
```

Review the diff. The CLI may leave an empty skills-lock.json. Keep unrelated entries and any project guidance you wrote. See [migration](migration.md) for older names and runner state.
