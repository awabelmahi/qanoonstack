import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { realpath } from 'node:fs/promises'
import { promisify } from 'node:util'

const invoke = promisify(execFile)
async function command(cwd, program, args) {
  try {
    const { stdout } = await invoke(program, args, {
      cwd,
      maxBuffer: 32 * 1024 * 1024,
      timeout: 60000,
      windowsHide: true,
      env: { ...process.env, GH_PROMPT_DISABLED: '1', GIT_TERMINAL_PROMPT: '0' },
    })
    return stdout.trim()
  } catch (error) {
    // Keep command arguments, remote URLs and private API responses out of logs.
    const http = error.stderr?.match(/HTTP \d{3}/)?.[0]
    throw new Error(
      program +
        ' ' +
        args[0] +
        ' failed (' +
        (http || error.code || 'timeout') +
        '). Check permissions, connectivity and repository state before retrying.',
    )
  }
}

function requireThat(ok, message) {
  if (!ok) throw new Error(message)
}

function repository({ repo }) {
  requireThat(
    typeof repo === 'string' && /^[a-z0-9-]+\/[\w.-]+$/i.test(repo) && !/\/\.{1,2}$/.test(repo),
    'Expected a GitHub owner/name',
  )
  return repo
}

function numberOf(id) {
  requireThat(Number.isSafeInteger(id) && id > 0, 'Expected a positive GitHub number')
  return id
}

function task(repo, row, label) {
  const id = numberOf(row.number)
  const { title, body } = row
  requireThat(
    typeof title === 'string' && (body === null || typeof body === 'string'),
    'Malformed issue #' + id,
  )
  const deps = row.issue_dependencies_summary
  const ready =
    row.state === 'open' && !row.pull_request && row.labels?.some((item) => item.name === label)
  // GitHub's blocked_by counts *open* blockers. An absent count is unknown.
  const blocked = !ready || deps?.blocked_by !== 0
  const revision = createHash('sha256')
    .update(JSON.stringify([repo.toLowerCase(), id, title, body, label]))
    .digest('hex')
  return { id, title, body: body ?? '', revision, blocked }
}

function sameOrigin(url, repo) {
  const value = url.replace(
    /^(?:https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)/i,
    '',
  )
  return value !== url && [repo, repo + '.git'].some((s) => s.toLowerCase() === value.toLowerCase())
}

// A transport seam for offline tests. Never select executables from issue content.
export function github(exec = command) {
  async function api(root, repo, path = '', args = []) {
    const raw = await exec(root, 'gh', [
      'api',
      '--hostname',
      'github.com',
      'repos/' + repo + path,
      ...args,
    ])
    return JSON.parse(raw)
  }

  async function pages(root, repo, path) {
    const rows = await api(root, repo, path + '&per_page=100', ['--paginate', '--slurp'])
    requireThat(
      Array.isArray(rows) && rows.length && rows.every(Array.isArray),
      'Incomplete GitHub response',
    )
    return rows.flat()
  }

  async function issues(root, config) {
    const repo = repository(config)
    const label = config.label ?? 'qanoonstack:ready'
    requireThat(
      typeof label === 'string' && label.trim() && !label.includes(','),
      'Expected a single issue label',
    )
    const rows = await pages(
      root,
      repo,
      '/issues?state=open&sort=created&direction=asc&labels=' + encodeURIComponent(label),
    )
    return [
      ...new Map(
        rows.filter((row) => !row.pull_request).map((row) => [row.number, task(repo, row, label)]),
      ).values(),
    ]
  }

  async function checks(root, config, number) {
    const fields =
      'number,url,state,isDraft,baseRefName,baseRefOid,headRefName,headRefOid,' +
      'mergeable,mergeStateStatus,reviewDecision,statusCheckRollup,mergedAt,mergeCommit'
    return JSON.parse(
      await exec(root, 'gh', [
        'pr',
        'view',
        String(numberOf(number)),
        '--repo',
        'github.com/' + repository(config),
        '--json',
        fields,
      ]),
    )
  }

  async function propose(root, config, record) {
    const repo = repository(config)
    const { id, head, base, branch, workspace, revision, state } = record
    numberOf(id)
    requireThat(
      state === 'verified' &&
        ['qanoonstack/' + id, 'patchbaton/' + id].includes(branch) &&
        [head, base].every((sha) => typeof sha === 'string' && /^[a-f0-9]{40}$/.test(sha)) &&
        head !== base,
      'Expected a verified qanoonstack branch and commit',
    )
    const git = (...args) => exec(root, 'git', args)
    const work = (...args) => exec(workspace, 'git', args)
    const common = async (fn) =>
      realpath(await fn('rev-parse', '--path-format=absolute', '--git-common-dir'))
    requireThat(workspace && (await common(work)) === (await common(git)), 'Unexpected workspace')
    for (const extra of [[], ['--push']]) {
      const url = await git('remote', 'get-url', ...extra, '--all', 'origin')
      requireThat(sameOrigin(url, repo), 'Expected one direct GitHub origin matching config.repo')
    }
    const target = config.target ?? (await api(root, repo)).default_branch
    requireThat(
      typeof target === 'string' &&
        target &&
        !target.startsWith('-') &&
        !target.startsWith('qanoonstack/') &&
        !target.startsWith('patchbaton/') &&
        !target.includes('@{'),
      'Invalid target branch',
    )
    await git('check-ref-format', 'refs/heads/' + target)
    const tag = repo.split('/')[0] + ':' + branch
    const prs = await pages(root, repo, '/pulls?state=all&head=' + encodeURIComponent(tag))
    const existing = prs.find((p) => p.state === 'open')
    requireThat(
      !prs.length ||
        (existing &&
          existing.base.ref === target &&
          existing.head.repo?.full_name?.toLowerCase() === repo.toLowerCase()),
      'Existing PR closed or targets another branch',
    )
    const issue = await api(root, repo, '/issues/' + id)
    const now = task(repo, issue, config.label ?? 'qanoonstack:ready')
    requireThat(
      !now.blocked && now.revision === revision,
      'Issue changed or blocked. Refresh and verify again.',
    )
    const checkTarget = async () => {
      const refs = await git('ls-remote', '--refs', 'origin', 'refs/heads/' + target)
      requireThat(
        refs === base + '\trefs/heads/' + target,
        'Target moved. Reconcile and verify again.',
      )
    }
    await checkTarget()
    requireThat(
      (await git('rev-parse', '--verify', config.base ?? 'HEAD')) === base &&
        (await work('symbolic-ref', '--short', 'HEAD')) === branch &&
        (await work('rev-parse', 'HEAD')) === head &&
        !(await work('status', '--porcelain', '--untracked-files=all')),
      'Stale verification or dirty workspace',
    )
    await git('merge-base', '--is-ancestor', base, head)
    await git(
      'push',
      '--no-follow-tags',
      '--recurse-submodules=no',
      'origin',
      head + ':refs/heads/' + branch,
    )
    await checkTarget()
    const pr =
      existing ??
      (await api(root, repo, '/pulls', [
        '--method',
        'POST',
        '-f',
        'head=' + branch,
        '-f',
        'base=' + target,
        '-f',
        'title=' + issue.title.slice(0, 200),
        '-f',
        'body=Refs #' +
          id +
          '\n\nCheck the latest CI and review before merging. Local verification ran on ' +
          head +
          '.',
      ]))
    const current = await api(root, repo, '/pulls/' + numberOf(pr.number))
    requireThat(
      current.state === 'open' &&
        current.head.sha === head &&
        current.base.ref === target &&
        current.base.sha === base,
      'PR changed or still updating. Recheck GitHub before retrying.',
    )
    return { number: current.number, url: current.html_url, head, created: !existing }
  }
  return { issues, propose, checks }
}

export const { issues, propose, checks } = github()
