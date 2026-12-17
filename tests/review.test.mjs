import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { writeFileSync, rmSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { cli, fixture } from '../examples/fixture.mjs'
import { assessment } from '../packages/runner/review.mjs'

const good = {
  state: 'OPEN',
  isDraft: false,
  reviewDecision: 'APPROVED',
  mergeable: 'MERGEABLE',
  mergeStateStatus: 'CLEAN',
  headRefName: 'qanoonstack/42',
  headRefOid: 'head',
  baseRefOid: 'base',
  statusCheckRollup: [
    { name: 'unit', status: 'COMPLETED', conclusion: 'SUCCESS' },
    { context: 'legacy', state: 'SUCCESS' },
  ],
}
const record = { state: 'verified', branch: 'qanoonstack/42', head: 'head', base: 'base' }

test('CI and review observations cannot pass with an unresolved check, rejection or stale revision', () => {
  const result = (edits) => assessment({ ...good, ...edits }, [record]).outcome
  assert.equal(result({}), 'observed-pass')
  for (const edits of [
    { headRefOid: 'old' },
    { baseRefOid: 'new' },
    { reviewDecision: 'CHANGES_REQUESTED' },
    { state: 'MERGED' },
    { isDraft: true },
    { mergeable: 'CONFLICTING' },
    { statusCheckRollup: [...good.statusCheckRollup, { context: 'deploy', state: 'ERROR' }] },
    { statusCheckRollup: [{ name: 'test', status: 'COMPLETED', conclusion: 'FAILURE' }] },
  ]) {
    assert.equal(result(edits), 'attention')
  }
  for (const edits of [
    { reviewDecision: null },
    { mergeable: 'UNKNOWN' },
    { statusCheckRollup: [] },
    { mergeStateStatus: 'UNKNOWN' },
    { statusCheckRollup: [{ name: 'test', status: 'IN_PROGRESS' }] },
    { statusCheckRollup: [{ name: 'test', conclusion: 'SKIPPED' }] },
  ]) {
    assert.equal(result(edits), 'incomplete')
  }
  assert.equal(assessment(good, []).outcome, 'incomplete')
  assert.equal(assessment({ ...good, baseRefName: 'other' }, [record], 'main').outcome, 'attention')
})

test('a reviewer can request a local correction once at a specific commit', (t) => {
  const { call, root, home, config, options, git } = fixture()
  t.after(() => rmSync(home, { recursive: true, force: true, maxRetries: 3 }))
  // Initial worker passes smoke but violates the issue. Review catches the whitespace case.
  const worker = [
    "const fs=require('node:fs'),{execFileSync:exec}=require('node:child_process')",
    'const task=JSON.parse(fs.readFileSync(0))',
    "const patch=task.feedback==='Preserve spaces'?'return ref':'return ref.trim()'",
    "fs.writeFileSync('label.mjs',fs.readFileSync('label.mjs','utf8').replace(/return .*/,patch))",
    "exec('git',['commit','-am','Label'])",
  ].join(';')
  writeFileSync(
    config,
    JSON.stringify({
      ...options,
      worker: [process.execPath, '--input-type=commonjs', '-e', worker],
      verify: [process.execPath, 'smoke.mjs'],
      attempts: 1,
    }),
  )
  const [first] = JSON.parse(call('run', '42')).results
  const revise = (sha, input) =>
    spawnSync(process.execPath, [cli, 'revise', '42', sha], { cwd: root, input, encoding: 'utf8' })
  assert.equal(first.state, 'verified')
  assert.equal(spawnSync(process.execPath, [options.verify[1]], { cwd: first.workspace }).status, 1)
  assert.equal(revise(first.head, ' ').status, 1)
  assert.equal(revise('0'.repeat(40), 'wrong candidate').status, 1)
  const journal = join(root, '.git', 'qanoonstack', '42.json')
  const before = readFileSync(journal)
  const scratch = join(first.workspace, 'scratch')
  writeFileSync(scratch, 'in progress')
  assert.equal(revise(first.head, 'Preserve spaces').status, 1)
  assert.deepEqual(readFileSync(journal), before)
  assert.equal(readFileSync(scratch, 'utf8'), 'in progress')
  rmSync(scratch)
  assert.equal(JSON.parse(call('run', '42')).results[0].head, first.head)
  assert.equal(JSON.parse(call('status'))[0].head, first.head)
  const result = revise(first.head, 'Preserve spaces')
  assert.equal(result.status, 0, result.stderr)
  const [next] = JSON.parse(result.stdout).results
  assert.equal(next.reviewedHead, first.head)
  assert.notEqual(next.head, first.head)
  assert.equal(next.state, 'verified')
  assert.equal(spawnSync(process.execPath, [options.verify[1]], { cwd: first.workspace }).status, 0)
  assert.equal(revise(first.head, 'Preserve spaces').status, 1)
  assert.equal(git('rev-list', '--count', 'trunk..qanoonstack/42'), '2')
})
