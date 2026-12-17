import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { github } from '../packages/runner/github.mjs'

const config = { repo: 'team/project' }
const issue = {
  number: 7,
  state: 'open',
  labels: [{ name: 'qanoonstack:ready' }],
  title: 'Retain postcodes',
  body: 'Keep 00712 as a string',
  issue_dependencies_summary: { blocked_by: 0 },
}

test('discovery pages, skips PRs, deduplicates and fails closed for unknown dependencies', async () => {
  const { issues } = github(async (_, bin, args) => {
    assert.equal(bin, 'gh')
    assert.ok(args.includes('--slurp') && args.includes('--paginate'))
    assert.match(args[3], /labels=qanoonstack%3Aready/)
    return JSON.stringify([
      [issue, { ...issue, number: 8, pull_request: {} }],
      [
        issue,
        { ...issue, number: 9, issue_dependencies_summary: { blocked_by: 2 } },
        { ...issue, number: 10, issue_dependencies_summary: null },
        { ...issue, number: 11, labels: [] },
      ],
    ])
  })
  const result = await issues('.', config)
  assert.deepEqual(
    result.map((t) => [t.id, t.blocked]),
    [
      [7, false],
      [9, true],
      [10, true],
      [11, true],
    ],
  )
  await assert.rejects(issues('.', { repo: 'abc/..' }), /owner/)
  const denied = github(async () => {
    throw Error('HTTP 403')
  })
  await assert.rejects(denied.issues('.', config), /403/)
})

test('checks returns the PR revision, review and checks without inferring approval', async () => {
  const { checks } = github(async (_, bin, args) => {
    assert.deepEqual(args.slice(0, 5), ['pr', 'view', '88', '--repo', 'github.com/team/project'])
    for (const key of ['headRefOid', 'reviewDecision', 'statusCheckRollup', 'mergeStateStatus'])
      assert.ok(args.at(-1).split(',').includes(key))
    return '{"statusCheckRollup":[],"reviewDecision":null}'
  })
  assert.equal((await checks('.', config, 88)).reviewDecision, null)
  await assert.rejects(checks('.', config, 0), /positive/)
})

function setup(t) {
  const root = mkdtempSync(join(tmpdir(), 'qanoonstack-propose-'))
  t.after(() => rmSync(root, { recursive: true, force: true, maxRetries: 5 }))
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim()
  git('init', '-q', '-b', 'trunk')
  git('config', 'user.name', 'Fixture')
  git('config', 'user.email', 'fixture@example.invalid')
  git('config', 'commit.gpgsign', 'false')
  git('remote', 'add', 'origin', 'git@github.com:team/project.git')
  git('commit', '--allow-empty', '-qm', 'base')
  const base = git('rev-parse', 'HEAD')
  git('checkout', '-qb', 'qanoonstack/7')
  writeFileSync(join(root, 'patch'), 'change')
  git('add', 'patch')
  git('commit', '-qm', 'fix')
  const head = git('rev-parse', 'HEAD')
  const data = {
    root,
    git,
    base,
    head,
    target: base,
    posts: 0,
    pushes: 0,
    row: issue,
    pulls: [],
    config: { ...config, base: 'trunk' },
  }
  const api = github(async (cwd, bin, args) => {
    if (bin === 'git') {
      if (args[0] === 'ls-remote') return data.target + '\trefs/heads/trunk'
      if (args[0] === 'push') {
        assert.deepEqual(args.slice(-2), ['origin', head + ':refs/heads/qanoonstack/7'])
        assert.ok(!args.some((s) => s.startsWith('--force')))
        data.pushes++
        return ''
      }
      return git(...args)
    }
    assert.equal(bin, 'gh')
    const path = args[3].slice('repos/team/project'.length)
    if (path === '') return '{"default_branch":"trunk"}'
    if (path.startsWith('/issues?')) return JSON.stringify([[issue]])
    if (path === '/issues/7') return JSON.stringify(data.row)
    if (path.startsWith('/pulls?')) return JSON.stringify([data.pulls])
    if (path === '/pulls') {
      assert.ok(args.includes('POST'))
      data.posts++
      data.pulls.push({
        number: 88,
        html_url: 'url',
        state: 'open',
        base: { ref: 'trunk', sha: base },
        head: { sha: head, repo: { full_name: 'team/project' } },
      })
    } else assert.equal(path, '/pulls/88')
    return JSON.stringify(data.pulls[0])
  })
  return { ...api, data }
}

async function fixture(t) {
  const { data, issues, propose } = setup(t)
  const [task] = await issues(data.root, data.config)
  const record = {
    ...task,
    base: data.base,
    head: data.head,
    workspace: data.root,
    state: 'verified',
    branch: 'qanoonstack/7',
  }
  return { data, send: (extra = {}) => propose(data.root, data.config, { ...record, ...extra }) }
}

test('propose pins the commit and reuses an open PR on retry', async (t) => {
  const { data, send } = await fixture(t)
  assert.deepEqual(await send(), { number: 88, url: 'url', head: data.head, created: true })
  assert.equal((await send()).created, false)
  assert.equal(data.posts, 1)
  data.pulls[0].state = 'closed'
  await assert.rejects(send(), /closed/)
  assert.equal(data.pushes, 2)
})

test('no mutation on changed requirements, unknown dependency, moved base, dirty worker or alternate push URL', async (t) => {
  const { data, send } = await fixture(t)
  await assert.rejects(send({ state: 'failed' }), /verified/)
  data.row = { ...issue, body: 'Changed' }
  await assert.rejects(send(), /changed/)
  data.row = { ...issue, issue_dependencies_summary: undefined }
  await assert.rejects(send(), /blocked/)
  data.row = issue
  data.target = data.head
  await assert.rejects(send(), /Target moved/)
  data.target = data.base
  writeFileSync(join(data.root, 'untracked'), 'x')
  await assert.rejects(send(), /dirty/)
  data.git('remote', 'set-url', '--push', 'origin', 'https://github.com/other/project.git')
  await assert.rejects(send(), /origin/)
  assert.equal(data.pushes, 0)
  assert.equal(data.posts, 0)
})
