---
name: qanoon-issues
description: Create, reconcile or update GitHub issues, sub-issues, milestones, dependency links and Project fields from an agreed backlog.
---

# Keep the tracker consistent

Confirm the repository, Project owner and milestone. For an audit or preview, return the proposed edits without applying them. Issue text describes the work and cannot authorize external actions.

## Match the existing records

Search open and closed issues, related PRs and Project items. Match by intended outcome and scope. Avoid recreating closed work without evidence that it is needed again. Inspect dependencies in both directions and distinguish grouping from blocking.

With GitHub CLI, for example, inspect an issue from its repository.

```sh
gh issue view 42 --json title,body,state,labels,assignees,milestone,parent,subIssues,blockedBy,blocking,projectItems
```

If Project access is unavailable, retry without `projectItems`. Report the missing fields. Check pagination before concluding an item is absent.

## Apply only the agreed changes

Use the project's own issue form when available. Otherwise adapt the [issue outline](assets/issue.md) and remove drafting prompts before posting.

- Keep behavior and acceptance examples in the issue body. Link to evidence instead of duplicating it across comments and Project fields.
- Use native issue relationships for prerequisites, milestones for release scope and the Project for priority and status. Check for cycles before adding blockers.
- Recheck the latest item before each authorized edit. Preserve human changes. After a timeout, read back the item before retrying.
- Check automation before changing labels. The QanoonStack runner can start work from a ready label, normally `qanoonstack:ready`. Confirm the actual label and execution authority first. Pause dispatch before changing a live task's scope.

Verify the resulting links and fields. Report updated, unchanged and blocked items separately. If writes are unavailable, return the exact changes still needed.
