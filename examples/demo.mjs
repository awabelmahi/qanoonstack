import { fixture } from './fixture.mjs'
import { rmSync } from 'node:fs'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
const { call, home, root, options, git } = fixture()
try {
  assert.equal(spawnSync(process.execPath, ['smoke.mjs'], { cwd: root }).status, 0)
  assert.equal(spawnSync(options.verify[0], options.verify.slice(1), { cwd: root }).status, 1)
  console.log('The smoke test passed on broken code. The independent check caught it.')
  const [r] = JSON.parse(call('run')).results
  assert.equal(r.state, 'verified')
  assert.equal(r.attempts, 2)
  console.log('The first patch trimmed spaces. The worker received feedback and corrected it.')
  console.log(call('handoff', '42'))
  assert.equal(JSON.parse(call('run')).results[0].head, r.head)
  assert.equal(git('rev-list', '--count', 'HEAD..qanoonstack/42'), '2')
  console.log('A fresh process reused the verified commit. The original branch is unchanged.')
} finally {
  rmSync(home, { recursive: true, force: true })
}
