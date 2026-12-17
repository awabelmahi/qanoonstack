import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import {
  mkdtempSync,
  writeFileSync,
  renameSync,
  statSync,
  symlinkSync,
  readFileSync,
  existsSync,
  mkdirSync,
  rmSync,
} from 'node:fs'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { fixture } from '../examples/fixture.mjs'

const script = resolve('skills/qanoon-init/scripts/inspect.mjs')
test('linked installation runs the same setup helper in the consumer directory', (t) => {
  const cwd = project(t)
  const link = join(cwd, 'linked skill')
  symlinkSync(
    resolve('skills/qanoon-init'),
    link,
    process.platform === 'win32' ? 'junction' : 'dir',
  )
  const output = execFileSync(process.execPath, [join(link, 'scripts', 'inspect.mjs'), '--guide'], {
    cwd,
    encoding: 'utf8',
  })
  assert.equal(JSON.parse(output).guide, 'created')
  assert.ok(existsSync(join(cwd, 'AGENTS.md')))
})
function project(t) {
  const root = mkdtempSync(join(tmpdir(), 'qanoon setup '))
  t.after(() => rmSync(root, { recursive: true, force: true, maxRetries: 3 }))
  return root
}

test('standalone onboarding detects CI and tests without running scripts or overwriting guidance', (t) => {
  const cwd = project(t)
  const inspect = (...args) =>
    JSON.parse(execFileSync(process.execPath, [script, ...args], { cwd, encoding: 'utf8' }))
  mkdirSync(join(cwd, '.github', 'workflows'), { recursive: true })
  writeFileSync(join(cwd, '.github', 'workflows', 'ci.yml'), '')
  writeFileSync(
    join(cwd, 'package.json'),
    JSON.stringify({ scripts: { test: 'node never-run.mjs' } }),
  )
  writeFileSync(
    join(cwd, 'never-run.mjs'),
    "import fs from 'node:fs'; fs.writeFileSync('executed','oops')",
  )
  writeFileSync(join(cwd, 'pnpm-lock.yaml'), '')
  writeFileSync(join(cwd, 'go.mod'), 'module shop')
  const preview = inspect()
  assert.deepEqual(preview.checks, ['pnpm run test', 'go test ./...'])
  assert.deepEqual(preview.workflows, ['ci.yml'])
  const guide = join(cwd, 'AGENTS.md')
  assert.ok(!existsSync(guide))
  assert.equal(inspect('--guide').guide, 'created')
  assert.match(readFileSync(guide, 'utf8'), /pnpm run test/)
  writeFileSync(guide, 'my existing rules')
  assert.equal(inspect('--guide').guide, 'preserved')
  assert.equal(readFileSync(guide, 'utf8'), 'my existing rules')
  assert.ok(!existsSync(join(cwd, 'executed')))
})
test('old queues keep settings, label, branch, worktree and ownership across restarts', (t) => {
  const { home, root, call, config } = fixture()
  t.after(() => rmSync(home, { recursive: true, force: true, maxRetries: 3 }))
  const old = join(root, '.git', 'patchbaton')
  const next = join(root, '.git', 'qanoonstack')
  const before = readFileSync(config)
  renameSync(next, old)
  assert.equal(JSON.parse(call('init')).preview.label, 'patchbaton:ready')
  assert.deepEqual(JSON.parse(call('init', '--apply')).created, [])
  assert.deepEqual(readFileSync(join(old, 'config.json')), before)
  const [result] = JSON.parse(call('run', '42')).results
  assert.equal(result.branch, 'patchbaton/42')
  // Windows can expose TEMP via its short name while Git reports a full path.
  const identity = (path) => {
    const { dev, ino } = statSync(path, { bigint: true })
    return [dev, ino]
  }
  assert.deepEqual(identity(result.workspace), identity(join(root + '.patchbaton', '42')))
  assert.equal(result.state, 'verified')
  assert.equal(JSON.parse(call('run')).results[0].head, result.head)
  assert.ok(!existsSync(next))
  mkdirSync(next)
  assert.throws(() => call('init', '--apply'), /Both Patchbaton and QanoonStack/)
  assert.ok(!existsSync(join(next, 'config.json')))
})
