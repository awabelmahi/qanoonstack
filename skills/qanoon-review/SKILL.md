---
name: qanoon-review
description: Independently evaluate a patch or pull request against acceptance criteria and report a verdict on a specific revision.
---

# Review the candidate

Read the acceptance criteria before the author's conclusions. Identify the repository, target, base and head commits. Check for local edits and confirm which revision each result covers. Keep the review read-only unless a separate correction or publication task is authorized.

## Challenge the implementation

- Map each claim to a concrete observation. Find a counterexample that would pass the obvious test. For an export preserving strings exactly, try both leading zeros and surrounding spaces.
- Inspect the affected callers and boundaries. Look for changed defaults, compatibility issues or tests that now accept weaker behavior. Compare equivalent fixtures under approved test infrastructure.
- Check outstanding review threads, required jobs and the integration candidate when applicable. With the optional runner, `qanoonstack checks 57` reports PR signals for the given PR number. Its snapshot cannot certify the repository's branch rules.
- Reread the base and head before deciding. A new commit invalidates conclusions that depend on the earlier diff. Mark unavailable or pending evidence explicitly.

## Give a verdict

Lead with the highest-impact reproducible issue. Include the affected location, triggering input, expected and actual results, and a focused retest. Distinguish required corrections from optional suggestions. If no findings remain, report the checked revision and residual uncertainty.

A pass requires adequate evidence for each required outcome. Name the missing evidence when a verdict is blocked. Leave approval, editing and merge decisions within the assigned authority.
