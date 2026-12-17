---
name: patchbaton-review
description: Independently check a patch or pull request against issue acceptance criteria, including stale CI, review feedback, and before/after behavior. Use for a verdict on a specific revision.
---

# Verify a candidate

Read requirements before the author's conclusions. Record the repository, base and candidate commit IDs. Check for uncommitted edits. A dirty checkout cannot substantiate a committed revision. Keep reviews read-only unless explicitly assigned a correction or publication task.

## Test the claim

- Map each outcome to a concrete observation. Look for an input that distinguishes a real fix from the easiest incorrect implementation. For example, a postal code export should preserve `00123` as well as `12345`.
- Compare equivalent fixtures on the baseline and candidate in isolated environments. Use approved test infrastructure for unfamiliar code. Keep required integration checks distinct from focused experiments.
- For visual changes match data, viewport, theme and interaction state. Use the project's capture tools or [agent-browser](https://github.com/vercel-labs/agent-browser). Inspect both images. For timing, compare recordings of the same interaction. Keep captures local unless authorized to share redacted media. Vercel's [before-and-after](https://github.com/vercel-labs/before-and-after) can attach existing media to a PR.
- Inspect unresolved feedback, review decisions and CI on the current revision. When available use `patchbaton checks NUMBER` for PR signals. Check integration results against the current base or merge group when required. Reread the head and base before reporting. Discard stale evidence.

## Give a verdict

Lead with reproducible failures, affected locations and impact. Mark unverified requirements separately, including unavailable or pending checks. Report a pass only for criteria with current evidence. Include the tested revisions and how to repeat the checks.

For an authorized correction loop, retest the original failure and affected checks on the new revision. Stop cycling if the same blocker remains with no new evidence. A review never grants authority to merge or deploy.
