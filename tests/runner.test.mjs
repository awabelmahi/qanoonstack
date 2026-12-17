import test from 'node:test'
import assert from 'node:assert/strict'
import { writeFileSync, readFileSync, mkdtempSync, rmSync, existsSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { run, status } from '../packages/runner/runner.mjs'

const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim()
const node = (code) => [process.execPath, '--input-type=commonjs', '-e', code]
const worker = node(
  [
    "const fs = require('node:fs'), task=JSON.parse(fs.readFileSync(0))",
    'if(!process.env.QANOONSTACK_ROOT) process.exit(1)',
    "const git=(...args)=>require('node:child_process').execFileSync('git',args)",
    "fs.writeFileSync('postal',task.feedback.includes('missing leading zero')?'02108':'2108')",
    "git('add','postal')",
    "git('commit','--allow-empty','-m','attempt '+task.attempt)",
  ].join(';'),
)
const verify = node(
  "if(require('fs').readFileSync('postal','utf8')!=='02108'){ console.error('missing leading zero'); process.exit(1) }",
)
const pass = node('process.exit(0)')
const config = { worker, verify, attempts: 2 }
const task = {
  id: 21,
  title: 'Keep postal codes intact',
  body: 'Retain leading zeros.',
  revision: 'a',
}

function repo(t) {
  const dir = mkdtempSync(join(tmpdir(), 'qanoonstack test-'))
  t.after(() => rmSync(dir, { recursive: true, maxRetries: 3, force: true }))
  const root = join(dir, 'project')
  git(dir, 'init', '-q', '-b', 'develop', root)
  git(root, 'config', 'user.email', 'test@example.org')
  git(root, 'config', 'user.name', 'Fixture')
  git(root, 'config', 'commit.gpgsign', 'false')
  git(root, 'commit', '-q', '--allow-empty', '-m', 'initial')
  return root
}

test('behavioral feedback repairs a wrong patch, then a fresh invocation resumes without another commit', async (t) => {
  const root = repo(t)
  const [r] = await run(root, [task], config)
  assert.equal(r.state, 'verified', r.reason)
  assert.equal(r.attempts, 2)
  assert.equal(readFileSync(join(r.workspace, 'postal'), 'utf8'), '02108')
  assert.equal(git(root, 'rev-parse', 'HEAD'), r.base)
  assert.deepEqual(await status(root), [r])
  assert.deepEqual(await run(root, [task], config), [r])
  const switched = { ...config, repo: 'example/repo' }
  assert.equal((await status(root, switched))[0].state, 'stale')
  assert.equal((await run(root, [task], switched))[0].state, 'stale')
  assert.deepEqual(await status(root, config), [r])
  assert.equal((await status(root, { ...config, verify: pass }))[0].state, 'stale')
  git(root, 'commit', '--allow-empty', '-m', 'moved base')
  assert.equal((await status(root))[0].state, 'stale')
  assert.equal((await run(root, [task], config))[0].state, 'stale')
})

test('an integrated candidate left in the queue does not trigger more commits', async (t) => {
  const root = repo(t)
  const [r] = await run(root, [task], { worker, verify: pass })
  assert.equal(r.state, 'verified')
  git(root, 'merge', '--ff-only', r.branch)
  for (let i = 0; i < 2; i++) {
    const [next] = await run(root, [task], { worker, verify: pass })
    assert.equal(next.state, 'stale')
    assert.match(next.reason, /Retire/)
    assert.equal(git(root, 'rev-parse', r.branch), r.head)
    git(root, 'commit', '--allow-empty', '-m', 'advance')
  }
})

test('two jobs run independently, a competing dispatcher sees busy and blocked tasks do not start', async (t) => {
  const root = repo(t)
  const tasks = [task, { ...task, id: 22 }, { ...task, id: 23, blocked: true }]
  const jobs = run(root, tasks, { ...config, verify: pass })
  assert.equal((await run(root, [task], config))[0].state, 'busy')
  const [a, b, c] = await jobs
  assert.deepEqual([a.state, b.state, c.state], ['verified', 'verified', 'blocked'])
  assert.notEqual(a.workspace, b.workspace)
  assert.ok(!existsSync(c.workspace))
  writeFileSync(join(a.workspace, 'unsaved'), 'mine')
  assert.equal((await status(root)).find((r) => r.id === a.id).state, 'stale')
  assert.equal((await run(root, [task], config))[0].state, 'stale')
  assert.equal(readFileSync(join(a.workspace, 'unsaved'), 'utf8'), 'mine')
})

test('exhausted attempts stop, a changed verifier rechecks the candidate, an edited task requires new work', async (t) => {
  const root = repo(t)
  const fail = { worker, verify: node('process.exit(1)'), attempts: 1 }
  const [bad] = await run(root, [task], fail)
  assert.equal(bad.state, 'failed')
  assert.deepEqual(await run(root, [task], fail), [bad])
  const [checked] = await run(root, [task], { worker, verify: pass })
  assert.equal(checked.head, bad.head)
  assert.equal(checked.state, 'verified')
  // Simulate a dead supervisor after committing but before its last check returned.
  const checkpoint = join(root, '.git', 'qanoonstack', '21.json')
  writeFileSync(checkpoint, JSON.stringify({ ...checked, state: 'running', phase: 'verify' }))
  const [resumed] = await run(root, [task], { worker, verify: pass, attempts: 1 })
  assert.equal(resumed.state, 'verified')
  assert.equal(resumed.head, checked.head)
  assert.equal(resumed.attempts, 1)
  const dirty = join(checked.workspace, 'draft')
  writeFileSync(dirty, 'keep')
  assert.equal(
    (await run(root, [{ ...task, revision: 'b' }], { worker, verify: pass }))[0].state,
    'stale',
  )
  rmSync(dirty)
  const [revised] = await run(root, [{ ...task, revision: 'b' }], { worker, verify: pass })
  assert.equal(revised.state, 'verified', revised.reason)
  assert.notEqual(revised.head, checked.head)
})

test('withdrawn work cannot start a worker after queue discovery', async (t) => {
  const root = repo(t)
  const [r] = await run(root, [task], { ...config, eligible: async () => false })
  assert.equal(r.state, 'stale')
  assert.equal(git(r.workspace, 'rev-parse', 'HEAD'), r.base)
})

test('foreign branches, absent commands, timeouts and changes made by a verifier cannot turn green', async (t) => {
  const root = repo(t)
  git(root, 'branch', 'qanoonstack/21')
  const runOne = async (id, overrides) =>
    (await run(root, [{ ...task, id }], { ...config, attempts: 1, ...overrides }))[0]
  assert.equal((await runOne(21)).state, 'stale')
  assert.equal((await runOne(22, { worker: ['no-such-qanoonstack-executable'] })).state, 'failed')
  assert.match(
    (await runOne(23, { worker: node('setTimeout(()=>{},30000)'), timeoutMs: 200 })).reason,
    /timed out/,
  )
  assert.equal(
    (await runOne(24, { verify: node("require('fs').writeFileSync('postal','oops')") })).state,
    'stale',
  )
})
