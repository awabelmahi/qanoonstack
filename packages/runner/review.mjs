// Summarize observable PR signals. GitHub still owns integration policy.
export function assessment(pr, records, target) {
  const blockers = []
  const unknown = []
  const failures = new Set([
    'FAILURE',
    'ERROR',
    'CANCELLED',
    'TIMED_OUT',
    'ACTION_REQUIRED',
    'STARTUP_FAILURE',
    'STALE',
  ])
  const checks = Array.isArray(pr.statusCheckRollup) ? pr.statusCheckRollup : []
  if (!checks.length) unknown.push('No CI results')
  for (const check of checks) {
    const name = check?.name || check?.context || 'Unnamed check'
    const result = check?.conclusion || check?.state || check?.status || 'UNKNOWN'
    if (failures.has(result)) blockers.push(name + ' ' + result)
    else if (result !== 'SUCCESS' || (check.status && check.status !== 'COMPLETED')) {
      unknown.push(name + ' ' + result)
    }
  }
  if (pr.state !== 'OPEN' || pr.isDraft) blockers.push('PR is closed or a draft')
  if (pr.reviewDecision === 'CHANGES_REQUESTED') blockers.push('Changes requested')
  else if (pr.reviewDecision !== 'APPROVED') unknown.push('No approval reported')
  if (pr.mergeable === 'CONFLICTING') blockers.push('Merge conflict')
  else if (pr.mergeable !== 'MERGEABLE') unknown.push('Mergeability unknown')
  if (target && pr.baseRefName !== target) blockers.push('Unexpected target branch')
  if (pr.mergeStateStatus !== 'CLEAN')
    unknown.push('Integration state ' + (pr.mergeStateStatus || 'unknown'))
  const match = records.find((r) => r.branch === pr.headRefName)
  if (!match) unknown.push('No corresponding local record')
  else if (
    !pr.headRefOid ||
    !pr.baseRefOid ||
    pr.headRefOid !== match.head ||
    pr.baseRefOid !== match.base ||
    match.state !== 'verified'
  ) {
    blockers.push('Local verification missing or stale')
  }
  return {
    outcome: blockers.length ? 'attention' : unknown.length ? 'incomplete' : 'observed-pass',
    blockers,
    unknown,
  }
}

export async function readFeedback(stream) {
  if (stream.isTTY) throw Error('Pipe a reviewed correction on stdin')
  let feedback = ''
  stream.setEncoding('utf8')
  for await (const chunk of stream) {
    feedback += chunk
    if (feedback.length > 8192) throw Error('Keep feedback under 8192 characters')
  }
  if (!feedback.trim()) throw Error('Expected a reviewed correction on stdin')
  return feedback.trim()
}
