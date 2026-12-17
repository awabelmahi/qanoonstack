---
name: qanoon-observe
description: Verify production behavior after deployment, investigate runtime regressions or prepare a follow-up from logs, traces and metrics.
---

# Verify the outcome in the running system

Identify the environment, user-visible claim and deployment window. Match the live version to the intended artifact and commit. Check for mixed versions, staged rollout, cache effects or flags that can keep the changed path inactive.

## Measure the affected path

Use authorized read-only telemetry and safe probes. Reproduce the original scenario when possible. Avoid real purchases, destructive operations and changes to customer data.

Compare against a relevant control or baseline. Record the time window, sample size, affected cohort, units and expected threshold. Check whether the sample actually exercises the changed behavior. Eight successful exports without a padded reference say little about a fix for missing leading zeros.

Distinguish an observed regression from missing telemetry or insufficient traffic. A quiet alert feed cannot substitute for evidence of recovery.

## Close the loop

Report whether the outcome is confirmed, regressed or unverified. Include the running revision, measured difference, evidence and uncertainty. For a regression, identify likely impact, suspected causes and a concrete mitigation or retest. Keep rollback and deployment changes within explicit authorization.

With tracker authorization, search for a matching incident before updating or opening an issue. Otherwise return a ready-to-file report with redacted links. Preserve private logs and user data outside public artifacts.
