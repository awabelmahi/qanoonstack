---
name: qanoon-ship
description: Assess a versioned release candidate against its delivery gates, prepare release notes or carry out an explicitly authorized release.
---

# Decide whether a release can proceed

Identify the intended scope, exact commit, target environment and built artifact. Reconcile the milestone with changes that actually landed, including reverts, omitted dependencies and late fixes. Confirm the candidate still matches the intended release branch or tag.

## Check the deliverable

Use the project's required gates. Validate the actual package, binary or deployment artifact. For a distributable tool, exercise its documented first-use path from a clean environment and check an upgrade that preserves existing settings.

Check compatibility, rollout sequence, ownership, stop conditions and recovery steps where relevant. Link each required result to the candidate. Rebuild or retest affected evidence if the candidate changes.

## Report the decision

Recommend **GO** only when all required checks are current and passing. Otherwise report **NO-GO** with each missing result or failure, the smallest corrective action and the retest. Distinguish an evidence gap from a confirmed defect.

Readiness alone grants no release authority. For an authorized release, verify the destination, version and artifact identity immediately before publishing. Check existing tags and releases before retrying. Avoid replacing published artifacts silently.

Confirm the resulting release URL or deployment ID and verify the published bits against the candidate. Report the exact actions taken and the first runtime signal to inspect. Successful publication alone cannot establish user impact.
