---
name: qanoon-evidence
description: Capture reproducible before-and-after evidence for runtime, visual, interaction or performance changes. Use when the deliverable is a comparison.
---

# Capture a fair comparison

Identify the claim and choose a signal that could disprove it. Record the baseline and candidate revisions, exact reproduction steps and a shared fixture. Use clean, isolated environments when evaluating commits. Label any uncommitted edits and preserve the user's workspace.

## Match the conditions

- For a user journey, start from equivalent accounts and data. Replay the same inputs. Inspect the resulting state, including persisted data after reload if relevant.
- For a visual change, match viewport, theme, fonts, data and interaction state. Wait for rendering to settle. Capture with existing project tools or [agent-browser](https://github.com/vercel-labs/agent-browser). Inspect both images. A layout diff alone cannot prove an interaction works.
- For motion or sound, compare recordings of the same sequence. Identify the timestamp of the behavior under review.
- For performance, use the same workload, environment and warm-up policy. Include sample size and variation. Distinguish inconclusive noise from an observed improvement.

If the baseline is unavailable, identify the missing comparison and report the candidate result on its own.

## Make the result reproducible

Pair each observation with its revision, artifact or command, and the expected result. Describe unexpected changes as well as the intended improvement. Keep raw artifacts local. Redact sensitive content before authorized sharing. [Before and After](https://github.com/vercel-labs/before-and-after) can attach existing media to a PR when that publication is permitted.
