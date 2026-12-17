---
name: patchbaton-release
description: Assess release readiness across a milestone or verify a deployed change against production signals. Use for release decisions, rollout checks and regression follow-up.
---

# Trace a release to its outcome

Separate readiness to release from observed production behavior. A merged PR, published tag or successful build alone cannot establish what users experience.

## Before release

Identify the intended scope, target environment, candidate commit and built artifact. Reconcile milestone issues with what actually landed, including reverts and omitted dependencies. Check the repository's release gates against that exact candidate. Include relevant migration compatibility, rollout owner, stop conditions and recovery path.

Give a go recommendation only with current evidence for every required gate. Otherwise list failures or unavailable checks with the smallest corrective action and retest. A readiness request does not authorize rollout.

## After deployment

Match the running version to the artifact using deployment records. Repeat the original acceptance scenario through authorized probes. Compare affected signals to a comparable baseline or control, including sample size, observation window and relevant segments. Explain gaps such as low traffic, mixed versions or missing telemetry. A quiet alert feed alone is inconclusive.

If the effect regresses, identify the observed impact, likely revision range, reproduction and recovery options. Separate suspected cause from confirmed evidence. Link to redacted evidence without copying sensitive logs. With explicit tracker authorization, search existing incidents and update the matching issue or open one scoped follow-up. Otherwise return a ready-to-file report.

Keep release, rollback, tracker writes and permission changes within the operator's authorization. Report exactly which actions occurred and which remain recommendations.
