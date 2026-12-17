import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { layout } from './layout.mjs'
import { inspect } from '../../skills/qanoon-init/scripts/inspect.mjs'
import { issues } from './github.mjs'

export function locations() {
  const git = (flag) =>
    execFileSync('git', ['rev-parse', '--path-format=absolute', flag], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trim()
  const root = git('--show-toplevel')
  return { root, ...layout(git('--git-common-dir')) }
}

export const defaults = {
  repo: null,
  label: 'qanoonstack:ready',
  base: 'HEAD',
  worker: [],
  verify: [],
  concurrency: 1,
  attempts: 2,
  timeoutMs: 900000,
  pollMs: 60000,
}

export async function init(paths, apply) {
  const initial = { ...defaults, label: paths.namespace + ':ready' }
  const result = {
    config: paths.file,
    queue: paths.tasks,
    created: [],
    namespace: paths.namespace,
    project: inspect(paths.root),
    next: 'Review the detected commands. Configure worker and verify in config.json before running a task.',
  }
  if (!apply) return { ...result, preview: initial }
  await mkdir(paths.dir, { recursive: true })
  for (const [file, value] of [
    [paths.file, initial],
    [paths.tasks, []],
  ]) {
    try {
      await writeFile(file, JSON.stringify(value, null, 2) + '\n', { flag: 'wx', mode: 0o600 })
      result.created.push(file)
    } catch (e) {
      if (e.code !== 'EEXIST') throw e
    }
  }
  return result
}

export const jsonFile = async (file) => {
  try {
    return JSON.parse((await readFile(file, 'utf8')).replace(/^\uFEFF/, ''))
  } catch (e) {
    throw new Error(
      'Cannot read JSON at ' +
        file +
        ' (' +
        (e.code || 'invalid syntax') +
        '). Check init --apply.',
    )
  }
}

export function validate(config, execute = false) {
  if (config.repo !== null && !/^[\w.-]+\/[\w.-]+$/.test(config.repo))
    throw Error('Expected repo owner/name or null')
  for (const k of ['base', 'label'])
    if (typeof config[k] !== 'string' || !config[k].trim() || config[k].startsWith('-'))
      throw Error('Invalid ' + k)
  for (const [k, min, max] of [
    ['attempts', 1, 20],
    ['concurrency', 1, 16],
    ['timeoutMs', 100, 2147483647],
    ['pollMs', 1000, 2147483647],
  ]) {
    if (!Number.isSafeInteger(config[k]) || config[k] < min || config[k] > max)
      throw Error('Invalid ' + k)
  }
  for (const k of ['worker', 'verify']) {
    if (
      !Array.isArray(config[k]) ||
      config[k].some((s) => typeof s !== 'string') ||
      (execute && !config[k][0]?.trim())
    )
      throw Error('Set ' + k + ' to a command array in local config.json')
  }
  return config
}

export function localTasks(rows) {
  if (!Array.isArray(rows)) throw Error('Expected an array in tasks.json')
  const ids = new Set()
  return rows.map((row) => {
    const { id, title, body, blocked = false } = row
    if (
      !Number.isSafeInteger(id) ||
      id < 1 ||
      ids.has(id) ||
      typeof title !== 'string' ||
      !title.trim() ||
      typeof body !== 'string' ||
      !body.trim() ||
      typeof blocked !== 'boolean'
    )
      throw Error('Invalid or duplicate local task ' + id)
    ids.add(id)
    const revision = createHash('sha256')
      .update(JSON.stringify([id, title, body]))
      .digest('hex')
    return { id, title, body, blocked, revision }
  })
}

export async function queue(paths, config) {
  return config.repo ? issues(paths.root, config) : localTasks(await jsonFile(paths.tasks))
}

export function reconcile(records, tasks) {
  const eligible = new Map(tasks.map((task) => [task.id, task]))
  return records.map((r) => {
    const t = eligible.get(r.id)
    if (t?.blocked && r.state === 'blocked' && r.revision === t.revision) return r
    if (!t || t.blocked || r.revision !== t.revision)
      return { ...r, state: 'stale', reason: 'Task changed, blocked or no longer ready' }
    return r
  })
}
