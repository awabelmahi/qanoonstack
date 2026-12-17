import { createHash, randomUUID } from 'node:crypto'
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  realpathSync,
  renameSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs'
import { resolve, join, dirname } from 'node:path'
import { spawnSync } from 'node:child_process'
import { invoke } from './command.mjs'

function git(cwd, ...args) {
  const result = spawnSync('git', args, { cwd, windowsHide: true, encoding: 'utf8' })
  if (result.status !== 0)
    throw Error(
      'git ' +
        args[0] +
        ' failed: ' +
        (result.stderr || result.error).toString().trim().slice(0, 300),
    )
  return result.stdout.trim()
}

const commit = (dir, ref) =>
  git(dir, 'rev-parse', '--verify', '--end-of-options', ref + '^{commit}')
const digest = (array) => createHash('sha256').update(JSON.stringify(array)).digest('hex')
const read = (file) => JSON.parse(readFileSync(file, 'utf8'))
const stale = (r, reason) => ({ ...r, state: 'stale', reason })
const source = (config) => config.repo?.toLowerCase() ?? 'local'

function paths(root) {
  const common = realpathSync(git(root, 'rev-parse', '--path-format=absolute', '--git-common-dir'))
  return { dir: join(common, 'patchbaton'), work: dirname(common) + '.patchbaton' }
}

function inspect(r) {
  const dir = r.workspace
  if (
    realpathSync(git(dir, 'rev-parse', '--show-toplevel')) !== realpathSync(dir) ||
    git(dir, 'symbolic-ref', '--short', 'HEAD') !== r.branch
  )
    throw Error('Unexpected workspace or branch')
  if (git(dir, 'status', '--porcelain=v1', '--untracked-files=all'))
    throw Error('Uncommitted changes in worker workspace')
  return commit(dir, 'HEAD')
}

function current(root, r, config) {
  if (config && r.source !== source(config)) return 'Task belongs to another queue'
  if (commit(root, config?.base ?? r.baseRef) !== r.base) return 'Base changed'
  if (config && (r.worker !== digest(config.worker) || r.verify !== digest(config.verify)))
    return 'Commands changed'
  if (inspect(r) !== r.head) return 'Worker HEAD changed'
}

export async function status(root, config) {
  const { dir } = paths(root)
  if (!existsSync(dir)) return []
  return readdirSync(dir)
    .filter((f) => /^\d+\.json$/.test(f))
    .map((f) => {
      const r = read(join(dir, f))
      if (existsSync(join(dir, r.id + '.lock')))
        return { ...r, state: 'busy', reason: 'Check lock owner' }
      if (r.state === 'running') return stale(r, 'Interrupted')
      if (r.state !== 'verified') return r
      try {
        const reason = current(root, r, config)
        return reason ? stale(r, reason) : r
      } catch (e) {
        return stale(r, e.message)
      }
    })
}

async function handle(root, { dir, work }, task, config) {
  const { id, title, revision } = task
  const file = join(dir, id + '.json')
  const lock = join(dir, id + '.lock')
  const branch = 'patchbaton/' + id
  const workspace = join(work, String(id))
  let r = {
    id,
    title,
    revision,
    branch,
    workspace,
    source: source(config),
    attempts: 0,
    head: null,
  }
  if (task.blocked) return { ...r, state: 'blocked' }
  try {
    writeFileSync(lock, String(process.pid), { flag: 'wx' })
  } catch (e) {
    if (e.code === 'EEXIST') return { ...r, state: 'busy', reason: 'Check lock owner' }
    throw e
  }
  function save(state, reason) {
    r = { ...r, state, updatedAt: new Date().toISOString() }
    if (state !== 'running') delete r.phase
    if (reason) r.reason = reason
    else delete r.reason
    const tmp = file + '.' + randomUUID()
    writeFileSync(tmp, JSON.stringify(r, null, 2) + '\n', { flag: 'wx' })
    renameSync(tmp, file)
    return r
  }
  try {
    const prev = existsSync(file) ? read(file) : null
    if (
      config.review &&
      (!prev?.owned ||
        prev.state !== 'verified' ||
        prev.head !== config.review.head ||
        prev.revision !== revision ||
        current(root, prev, config))
    ) {
      return stale(r, 'Review requires a current verified issue and matching head')
    }
    if (prev && prev.source !== r.source)
      return stale(r, 'Task belongs to another queue. Use a separate clone.')
    r.owned = !!prev?.owned
    // A failed preflight must not associate a previous commit with a new request.
    r.candidate = prev?.candidate
    const base = commit(root, config.base)
    Object.assign(r, {
      base,
      baseRef: config.base,
      worker: digest(config.worker),
      verify: digest(config.verify),
    })
    // Never adopt a branch or directory without a record of creating it.
    if (!prev?.owned) {
      if (existsSync(workspace) || git(root, 'branch', '--list', branch)) {
        return save('stale', 'Existing branch or workspace is not managed by Patchbaton')
      }
      git(root, 'worktree', 'add', '-b', branch, workspace, base)
    }
    r.owned = true
    r.head = inspect(r)
    if (
      git(root, 'rev-parse', '--path-format=absolute', '--git-common-dir') !==
      git(workspace, 'rev-parse', '--path-format=absolute', '--git-common-dir')
    )
      return save('stale', 'Unexpected Git repository')
    const shared = git(workspace, 'merge-base', base, r.head)
    if (r.candidate && shared === r.head) {
      return save(
        'stale',
        'Candidate already included in base. Retire the task before polling again.',
      )
    }
    if (shared !== base) {
      return save('stale', 'Integrate the current base in the worker branch first')
    }
    const same = prev && prev.revision === revision && prev.worker === r.worker
    const unchanged = same && prev.base === base && prev.head === r.head && prev.verify === r.verify
    if (config.review && (!unchanged || r.head !== config.review.head))
      return stale(r, 'Reviewed candidate changed')
    if (unchanged && prev.state === 'verified' && !config.review) return prev
    if (unchanged && !config.review) r.attempts = prev.attempts
    // A crash while checking a committed result did not complete the attempt.
    const resumeCheck =
      unchanged && prev.state === 'running' && prev.phase === 'verify' && r.candidate
    if (resumeCheck && r.attempts > 0) r.attempts--
    if (r.attempts >= config.attempts) {
      return prev.state === 'running' ? save('failed', 'Interrupted before completion') : prev
    }

    // Recheck an existing candidate when only its verifier, head or base changed.
    const proven = r.candidate?.revision === revision && r.candidate.worker === r.worker
    let recheck =
      proven &&
      r.head !== base &&
      (!unchanged || prev.state === 'running' || prev.state === 'stale')
    let feedback = config.review?.text ?? prev?.reason ?? ''
    if (config.review) r.reviewedHead = config.review.head
    while (r.attempts < config.attempts && !config.signal?.aborted) {
      if (config.eligible && !(await config.eligible(task)))
        return save('stale', 'Task no longer ready or changed')
      const moved = current(root, r, config)
      if (moved) return save('stale', moved)
      r.attempts++
      r.phase = recheck ? 'verify' : 'work'
      if (!recheck) delete r.candidate
      save('running')
      const input = { ...task, branch, base, feedback, attempt: r.attempts }
      if (!recheck) {
        const result = await invoke(config.worker, workspace, root, input, config)
        const before = r.head
        r.head = inspect(r)
        if (result.error || r.head === before) {
          const reason = result.error ? 'Worker ' + result.error : 'Worker did not commit'
          feedback = reason + '\n' + (result.feedback || '')
          save('failed', reason)
          if (result.error === 'timed out' || current(root, r, config)) break
          continue
        }
      }
      r.candidate = { revision, worker: r.worker }
      recheck = false
      if (
        git(workspace, 'merge-base', base, r.head) !== base ||
        !git(workspace, 'diff', '--name-only', base, r.head)
      ) {
        return save('failed', 'Expected a non-empty change based on the requested commit')
      }
      const changed = current(root, r, config)
      if (changed) return save('stale', changed)
      r.phase = 'verify'
      save('running')
      const check = await invoke(config.verify, workspace, root, { ...input, head: r.head }, config)
      const reason = current(root, r, config)
      if (reason) return save('stale', reason)
      if (!check.error) return save('verified')
      feedback = 'Verifier ' + check.error + '\n' + check.feedback
      save('failed', 'Verifier ' + check.error)
      if (check.error === 'timed out') break
    }
    return config.signal?.aborted ? save('failed', 'Cancelled') : r
  } catch (e) {
    if (e instanceof SyntaxError) throw e
    // Rejected reviews and unreadable journals must leave the prior claim intact.
    if ((config.review && !r.reviewedHead) || r.owned === undefined) return stale(r, e.message)
    return save('stale', e.message)
  } finally {
    unlinkSync(lock)
  }
}

export async function run(root, tasks, config) {
  root = resolve(root)
  const opts = { attempts: 2, concurrency: 2, base: 'HEAD', timeoutMs: 600000, ...config }
  if (
    ![opts.worker, opts.verify].every(
      (a) => Array.isArray(a) && a[0] && a.every((s) => typeof s === 'string'),
    )
  ) {
    throw Error('Provide worker and verify command arrays')
  }
  for (const key of ['attempts', 'concurrency', 'timeoutMs']) {
    if (!Number.isInteger(opts[key]) || opts[key] < 1 || opts[key] > 2147483647)
      throw Error('Invalid ' + key)
  }
  const ids = new Set()
  for (const t of tasks) {
    if (
      !Number.isSafeInteger(t.id) ||
      t.id < 1 ||
      ids.has(t.id) ||
      typeof t.revision !== 'string' ||
      !t.revision
    ) {
      throw Error('Expected unique positive task IDs and nonempty revisions')
    }
    ids.add(t.id)
  }
  const dirs = paths(root)
  mkdirSync(dirs.dir, { recursive: true })
  let cursor = 0
  const records = []
  async function claim() {
    while (cursor < tasks.length && !opts.signal?.aborted) {
      const index = cursor++
      records[index] = await handle(root, dirs, tasks[index], opts)
    }
  }
  await Promise.all(Array.from({ length: Math.min(tasks.length, opts.concurrency) }, claim))
  return records
}
