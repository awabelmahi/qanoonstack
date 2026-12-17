#!/usr/bin/env node
import { setTimeout as wait } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import {
  defaults,
  init,
  jsonFile,
  locations,
  queue,
  reconcile,
  validate,
} from '../packages/runner/queue.mjs'
import { run, status } from '../packages/runner/runner.mjs'
import { propose, checks } from '../packages/runner/github.mjs'
import { assessment, readFeedback } from '../packages/runner/review.mjs'

const help = `QanoonStack · Run from a trusted Git checkout

  init [--apply]   Detect project checks and preview or create local runner settings
  queue            Read current assignments
  run [issue]      Process one snapshot, optionally just one issue
  watch            Poll with startup settings until interrupted or cycles reached
  status           Check records against the local checkout and live queue
  handoff <issue>  Print a Markdown checkpoint for review
  revise <issue> <sha>  Apply reviewed feedback from stdin and verify locally
  propose <issue>  Push a verified branch and open or reuse its GitHub PR
  checks <pr>      Compare GitHub review and CI signals with local evidence
  demo             Run the offline example in a new temporary repository

Only propose publishes. Worker and verification commands run with your access.`

function print(value) {
  console.log(JSON.stringify(value))
}
function number(value) {
  if (!/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(Number(value)))
    throw Error('Expected a positive number')
  return Number(value)
}
function handoff(record) {
  const { id, state, base, branch, head, revision, attempts, reason, updatedAt } = record
  console.log(
    [
      '### QanoonStack · #' + id,
      'Local result **' + state + '** · ' + updatedAt,
      '- Task revision `' + revision + '`',
      '- Base `' + base + '` → `' + branch + '` at `' + head + '`',
      '- Attempts ' + attempts,
      reason && '- Inspect locally before sharing: ' + reason,
      state === 'verified'
        ? '- Next: review the diff and live integration checks.'
        : '- Next: resolve the reported condition and rerun against the current issue.',
    ]
      .filter(Boolean)
      .join('\n'),
  )
}

async function main([action, arg, ...extra]) {
  if (!action || ['help', '--help', '-h'].includes(action)) return console.log(help)
  if (action === 'revise') {
    if (extra.length !== 1 || !/^[a-f0-9]{40}$|^[a-f0-9]{64}$/.test(extra[0]))
      throw Error('Provide the full reviewed SHA')
  } else if (
    extra.length ||
    (arg && !['init', 'run', 'handoff', 'propose', 'checks'].includes(action))
  )
    throw Error(help)
  if (action === 'demo') return import('../examples/demo.mjs')
  if (
    !['init', 'queue', 'status', 'run', 'watch', 'handoff', 'propose', 'checks', 'revise'].includes(
      action,
    )
  )
    throw Error(help)
  const paths = locations()
  if (action === 'init') {
    if (arg && arg !== '--apply') throw Error(help)
    return print(await init(paths, arg === '--apply'))
  }
  const needsId =
    (action === 'run' && arg) || ['checks', 'handoff', 'propose', 'revise'].includes(action)
  const id = needsId ? number(arg) : null
  const config = validate(
    { ...defaults, label: paths.namespace + ':ready', ...(await jsonFile(paths.file)) },
    ['run', 'watch', 'propose', 'revise'].includes(action),
  )
  // Only the explicit CLI command can submit feedback, never a stored config.
  delete config.review
  if (action === 'revise')
    config.review = { head: extra[0], text: await readFeedback(process.stdin) }
  if (config.worker[0] === '@codex') {
    config.worker = [
      process.execPath,
      fileURLToPath(new URL('../packages/runner/codex.mjs', import.meta.url)),
      ...config.worker.slice(1),
    ]
  }
  if (['propose', 'checks'].includes(action) && !config.repo)
    throw Error('Configure a GitHub repo first')
  if (action === 'checks') {
    const pr = await checks(paths.root, config, id)
    const records = reconcile(await status(paths.root, config), await queue(paths, config))
    const report = assessment(pr, records, config.target)
    if (report.outcome !== 'observed-pass') process.exitCode = 1
    return print({ ...pr, assessment: report })
  }
  if (action === 'queue') return print(await queue(paths, config))
  if (['status', 'handoff', 'propose'].includes(action)) {
    const records = reconcile(await status(paths.root, config), await queue(paths, config))
    if (!id) return print(records)
    const record = records.find((r) => r.id === id)
    if (!record) throw Error('No run recorded for #' + id)
    if (action === 'handoff') return handoff(record)
    if (record.state !== 'verified') throw Error('A current verified candidate is required')
    return print(await propose(paths.root, config, record))
  }
  const controller = new AbortController()
  const stop = () => controller.abort()
  process.once('SIGINT', stop)
  process.once('SIGTERM', stop)
  const signal = controller.signal
  const cycles = action === 'watch' ? (config.cycles ?? Infinity) : 1
  if (cycles !== Infinity && (!Number.isSafeInteger(cycles) || cycles < 1))
    throw Error('Invalid cycles')
  let errors = 0
  for (let i = 1; i <= cycles && !signal.aborted; i++) {
    try {
      const rows = await queue(paths, config)
      const selected = id ? rows.filter((t) => t.id === id) : rows
      if (id && !selected.length) throw Error('No ready issue #' + id)
      const eligible = async (task) =>
        (await queue(paths, config)).some(
          (t) => t.id === task.id && !t.blocked && t.revision === task.revision,
        )
      const records = await run(paths.root, selected, { ...config, signal, eligible })
      const live = config.repo || records.length ? await queue(paths, config) : rows
      const results = reconcile(records, live)
      print({ at: new Date().toISOString(), cycle: i, results })
      process.exitCode = results.some(
        (r) => r.state !== 'verified' && (id || r.state !== 'blocked'),
      )
        ? 1
        : 0
      errors = 0
    } catch (e) {
      if (action !== 'watch' || ++errors >= 3 || i === cycles) throw e
      console.error(JSON.stringify({ at: new Date().toISOString(), error: e.message, cycle: i }))
    }
    if (i < cycles && !signal.aborted)
      await wait(config.pollMs, null, { signal }).catch((e) => {
        if (!signal.aborted) throw e
      })
  }
  if (signal.aborted) process.exitCode = 130
}
main(process.argv.slice(2)).catch((e) => {
  console.error('qanoonstack: ' + e.message)
  process.exitCode = 1
})
