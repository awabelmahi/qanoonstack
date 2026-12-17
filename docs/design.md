# Engineering decisions

## Who owns each fact?

| Question | Authority | What Patchbaton does |
| --- | --- | --- |
| What outcome is wanted? | Current issue title and body, or a local task | Hash the contract. Changed text invalidates old evidence. |
| What can start? | Maintainer label and open blockers | Skip unknown dependencies. The planning skill considers milestones, Projects and existing ownership. |
| Who is executing? | Local per-issue lock and checkout | One claim in a clone. Keep machine queues disjoint. |
| What changed? | Git base and head | Preserve the worktree and expose the exact pair for review. |
| What passed? | Local command record, then independent CI at the candidate revision | Recheck freshness. No local record grants merge approval. |
| Did the release work? | Deployment and runtime evidence | The release skill compares a real scenario with the intended result. |

A board can display progress but it cannot tell whether a process is alive. A single issue checkpoint can cross machines if the linked commits are available. The scheduler’s lock and restart journal stay local. If a requirement changes in a comment, reflect it in the issue body before retrying.

## Why these components

- [OpenAI Symphony](https://github.com/openai/symphony/blob/main/SPEC.md) separates tracker state, scheduling, retries and reconciliation. We adopted that separation with a GitHub adapter and local filesystem claims. There is no distributed lease or hosted service. [Cursor’s coordination experiments](https://cursor.com/blog/scaling-agents) describe contention in a shared work file. Claims here are per issue. [Google’s multi-agent study](https://research.google/blog/towards-a-science-of-scaling-agent-systems-when-and-why-agent-systems-work/) found task-dependent gains. Start at one worker and parallelize independent contracts.
- [Astra prompting guidance](https://developers.openai.com/api/docs/guides/latest-model#prompting-best-practices) favors clear acceptance and decision boundaries. [OpenAI’s skill guidance](https://developers.openai.com/blog/rethinking-skills-and-prompts-for-gpt-6-astra) and [Vercel’s Next.js evaluation](https://vercel.com/blog/agents-md-outperforms-skills-in-our-agent-evals) point to two distinct problems. Irrelevant procedures cost context, and useful skills can go undiscovered. Offer narrow explicit skills and an optional one-line pointer in the project's own instructions. The installer leaves the user's guide alone.
- [Anthropic’s evaluation guide](https://www.anthropic.com/research/demystifying-evals-for-ai-agents) emphasizes observable results. Our example uses an independent behavior check. [OpenAI’s Performance Factory](https://openai.com/index/how-openai-performance-factory-keeps-chatgpt-fast/) and [Google SRE](https://sre.google/workbook/canarying-releases/) inform the post-deployment check. [DORA](https://dora.dev/capabilities/continuous-integration/) motivates small integration batches. Keep target-specific CI and rollout policy in the host project.
- [GitHub Agentic Workflows](https://docs.github.com/en/copilot/concepts/agent-capabilities/agent-powered-workflows-and-operations/about-github-agentic-workflows) shows how to constrain writes. In this CLI dispatch and proposal are separate commands. That separation is an interface, not an operating-system access control.

## Reuse and alternatives

Patchbaton uses the [Agent Skills format](https://agentskills.io/specification) and installs through [Vercel Skills](https://github.com/vercel-labs/skills). The runner invokes Git, GitHub CLI and optionally [Codex CLI](https://developers.openai.com/codex/noninteractive/). No vendor source or runtime npm dependencies are bundled.

For visual work, [agent-browser](https://github.com/vercel-labs/agent-browser) can capture equivalent states. [Before and After](https://github.com/vercel-labs/before-and-after) attaches existing media to a PR. It has a [separate license](https://github.com/vercel-labs/before-and-after/blob/main/LICENSE) and uploads may disclose private data. Neither is required or automatically invoked.

[Vercel Workflow](https://github.com/vercel/workflow) provides durable orchestration for deployed apps. [Sandbox](https://vercel.com/docs/vercel-sandbox) provides isolated compute. [Agent Eval](https://github.com/vercel-labs/agent-eval) can run evaluations in sandboxes. [Board](https://vercel.com/blog/introducing-vercel-board) offers cross-tool communication. Those solve different deployment problems. A local Git workflow can operate without additional message stores, Docker or cloud accounts. Use isolated infrastructure when a trusted host is unavailable. This release does not provide managed cloud execution.

## Scope of the result

Verification records identify the configured commands, not the contents of external tools, environment variables or remote services. Issue changes trigger new implementation attempts. A verifier-only command change rechecks a candidate first. Review findings can be supplied as a revised task body. A local checkpoint is not a substitute for CI. No process here merges, deploys, updates a board automatically, or has access to application telemetry without your existing tools.
