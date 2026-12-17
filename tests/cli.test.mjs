import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { fixture, task } from '../examples/fixture.mjs'
import { localTasks, validate, defaults } from '../packages/runner/queue.mjs'
import { commitFiles } from '../packages/runner/codex.mjs'

function setup(t) {
  const f = fixture()
  t.after(() => rmSync(f.home, { recursive: true, force: true }))
  return f
}
test('queue rejects duplicate identities, empty requirements and invalid execution limits', () => {
  assert.throws(() => localTasks([task, task]))
  assert.throws(() => localTasks([{ ...task, body: ' ' }]))
  assert.throws(() => validate({ ...defaults, concurrency: 0 }))
  assert.throws(() => validate(defaults, true))
  assert.notEqual(
    localTasks([task])[0].revision,
    localTasks([{ ...task, title: 'different' }])[0].revision,
  )
})
test('initialization leaves existing files and settings alone', (t) => {
  const { call, config, root, git, queue } = setup(t)
  const guide = join(root, 'AGENTS.md')
  writeFileSync(guide, 'keep me')
  const original = readFileSync(config, 'utf8')
  assert.deepEqual(JSON.parse(call('init', '--apply')).created, [])
  assert.equal(readFileSync(config, 'utf8'), original)
  assert.equal(readFileSync(guide, 'utf8'), 'keep me')
  assert.equal(git('status', '--porcelain'), '?? AGENTS.md')
  rmSync(queue)
  assert.ok(JSON.parse(call('init')).preview)
  assert.equal(existsSync(queue), false)
  assert.deepEqual(JSON.parse(call('init', '--apply')).created, [queue])
})
test('bounded watch corrects once, fresh process detects edited and retired tasks', (t) => {
  const { call, queue, git } = setup(t)
  writeFileSync(queue, JSON.stringify([task, { ...task, id: 43, blocked: true }]))
  const cycles = call('watch')
    .trim()
    .split('\n')
    .map((s) => JSON.parse(s))
  assert.equal(cycles[0].results[1].state, 'blocked')
  assert.equal(cycles.length, 2)
  const [r] = cycles[0].results
  assert.equal(r.state, 'verified')
  assert.equal(r.head, cycles[1].results[0].head)
  assert.ok(call('handoff', '42').includes(r.head))
  assert.equal(git('rev-list', '--count', 'HEAD..' + r.branch), '2')
  writeFileSync(queue, JSON.stringify([{ ...task, body: 'New requirement' }]))
  assert.equal(JSON.parse(call('status'))[0].state, 'stale')
  writeFileSync(queue, '[]')
  assert.equal(JSON.parse(call('status'))[0].state, 'stale')
  assert.throws(() => call('propose', '42'), /Configure a GitHub repo/)
})
test('Codex commit adapter accepts an exact edit manifest only', (t) => {
  const { root, git } = setup(t)
  const cwd = process.cwd()
  process.chdir(root)
  try {
    git('switch', '-c', 'qanoonstack/42')
    writeFileSync('label.mjs', 'export const label = String\n')
    writeFileSync('extra.txt', 'unrequested')
    for (const list of [['label.mjs'], ['../file'], ['.git/config'], ['.'], []])
      assert.throws(() => commitFiles(42, list))
    assert.equal(git('diff', '--cached', '--name-only'), '')
    rmSync('extra.txt')
    commitFiles(42, ['label.mjs'])
    assert.equal(git('status', '--porcelain'), '')
    assert.equal(git('diff', '--name-only', 'trunk'), 'label.mjs')
  } finally {
    process.chdir(cwd)
  }
})
test('demo exercises the shipped entry point', () => {
  const output = execFileSync(process.execPath, ['bin/qanoonstack.mjs', 'demo'], {
    encoding: 'utf8',
  })
  assert.ok(output.includes('verified'))
})
