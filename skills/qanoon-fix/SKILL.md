---
name: qanoon-fix
description: Reproduce a reported defect, isolate its cause, implement the correction and prove the original failure is gone.
---

# Fix the failing behavior

Establish the expected result from the report and the product contract. Record the affected version, environment, exact input, observed result and impact. If asked only to diagnose, report findings and stop before editing.

## Separate cause from symptoms

Use the narrowest path that still exercises the failure. Compare a known good case with a failing one. Follow the first point where their behavior diverges. If reproduction is intermittent, record the sample size and frequency, isolate variables and keep the trigger available for retest.

For example, when an export drops zeros, compare the stored string, serialized bytes and reader output. A spreadsheet may coerce a correct file on import. Confirm which layer changed the value before patching it.

## Correct and retest

Add a regression case where practical. Show that it fails for the original reason on the baseline. Correct the responsible behavior without loosening the assertion. Rerun the same case, a neighboring success path and the checks required by the project.

Document the reproduction, cause, fix and evidence against the final revision. If the symptom cannot be reproduced, distinguish an evidence-backed preventive change from a confirmed fix. Avoid claiming resolution from a passing unrelated suite.
