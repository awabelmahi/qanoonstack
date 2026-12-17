# How QanoonStack works

An issue describes the requested change. A commit shows what changed. A check establishes which behavior passed on that commit. QanoonStack connects these records so a new session can pick up the work without replaying a conversation.

The [skills](skills.md) give an agent focused guidance for a task. The [runner](runner.md) is a separate local process that schedules work and enforces retry limits. You can use either independently.

## State

| Question | Where to look |
| --- | --- |
| What did we agree to build? | The current issue title and body or the local task |
| What goes first? | Project priorities, milestones and dependency links |
| Can this job start? | Ready label and open blockers, or the local hold flag |
| Who owns the worktree? | The per-issue lock and local run record |
| What did the worker change? | Git base, branch and candidate commit |
| What passed? | The candidate’s local check, CI and independent review |
| Did users get the fix? | The deployed artifact and runtime evidence |

Keep decisions that change acceptance criteria in the issue body. A comment or a board move alone cannot invalidate a local result. When handing work to another machine, share the commit and a current checkpoint through an approved channel. The scheduler’s journal and locks stay in the clone.

## Execution

Each eligible job gets a Git worktree. The dispatcher claims the issue, passes its requirements to the worker and checks for a committed change. A failed check can return a diagnostic to the next attempt. A successful check leaves a candidate for review.

One dispatcher controls concurrency in one clone. There is no distributed lock. Assign disjoint queues to different machines. A skill can help plan the split, but a prompt cannot keep a process alive after the host shuts down.

## Verification

The runner compares the task revision, command arguments, worktree, head and base before reusing a result. It cannot detect an external tool replaced at the same path or a service whose behavior changed. Use a versioned acceptance command and independent CI for critical checks.

The [review workflow](github.md) ties each correction to the reviewed SHA. Pushing a candidate is explicit. QanoonStack does not merge or deploy. After release, the observation skill helps an agent compare the deployed version with the intended outcome using the monitoring access you provide.

## Why these choices

- [OpenAI Symphony](https://github.com/openai/symphony/blob/main/SPEC.md) separates task discovery, dispatch and recovery. [Cursor’s experience with contention](https://cursor.com/blog/scaling-agents) informed the choice of per-issue claims. [Google’s scaling research](https://research.google/blog/towards-a-science-of-scaling-agent-systems-when-and-why-agent-systems-work/) supports limiting parallel work to independent tasks.
- [OpenAI’s prompting guidance](https://developers.openai.com/api/docs/guides/latest-model#prompting-best-practices) favors explicit outcomes and decision boundaries. Its [skill guidance](https://developers.openai.com/blog/rethinking-skills-and-prompts-for-gpt-6-astra) and [Vercel’s Next.js evaluation](https://vercel.com/blog/agents-md-outperforms-skills-in-our-agent-evals) informed the short entry points and explicit invocation examples.
- [Anthropic’s evaluation guide](https://www.anthropic.com/research/demystifying-evals-for-ai-agents) informed the independent behavior check in the demo. [DORA](https://dora.dev/capabilities/continuous-integration/) covers small integration batches. [OpenAI’s Performance Factory](https://openai.com/index/how-openai-performance-factory-keeps-chatgpt-fast/) and [Google SRE](https://sre.google/workbook/canarying-releases/) explain why verification continues after deployment.
- [GitHub Agentic Workflows](https://docs.github.com/en/copilot/concepts/agent-capabilities/agent-powered-workflows-and-operations/about-github-agentic-workflows) separates read access from permitted writes. QanoonStack separates dispatch from publication in the CLI. Enforce actual permissions on the host and in GitHub.

## Tools and integrations

Skills follow the [Agent Skills specification](https://agentskills.io/specification) and install through [Vercel Skills](https://github.com/vercel-labs/skills). The CLI uses Git and optionally [GitHub CLI](https://cli.github.com/manual/) and [Codex CLI](https://developers.openai.com/codex/noninteractive/). It has no runtime npm dependencies.

For visual evidence, [agent-browser](https://github.com/vercel-labs/agent-browser) can capture matching states. [Before and After](https://github.com/vercel-labs/before-and-after) attaches existing media to a PR. Check its [license](https://github.com/vercel-labs/before-and-after/blob/main/LICENSE) and redact private data before sharing.

For deployments that need more infrastructure, consider [Workflow](https://github.com/vercel/workflow) for durable execution, [Sandbox](https://vercel.com/docs/vercel-sandbox) for isolation, [Agent Eval](https://github.com/vercel-labs/agent-eval) for sandboxed trials or [Board](https://vercel.com/blog/introducing-vercel-board) for cross-tool messaging. These services are optional and run separately.
