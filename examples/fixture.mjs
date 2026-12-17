import { execFileSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = (name) => fileURLToPath(new URL(name, import.meta.url))
export const cli = here('../bin/qanoonstack.mjs')
export const task = {
  id: 42,
  title: 'Preserve shipment reference strings',
  body: 'In label.mjs, label(ref) must preserve a nonempty string exactly, including leading zeros and spaces. Keep rejecting non-string or empty input. Export the same API.',
}
export function fixture() {
  const home = mkdtempSync(join(tmpdir(), 'qanoonstack-example-'))
  const root = join(home, 'shop')
  mkdirSync(root)
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim()
  git('init', '-b', 'trunk')
  git('config', 'core.autocrlf', 'false')
  git('config', 'user.name', 'QanoonStack Example')
  git('config', 'user.email', 'demo@example.invalid')
  git('config', 'commit.gpgsign', 'false')
  writeFileSync(
    join(root, 'label.mjs'),
    `export function label(ref) {
  if (typeof ref !== 'string' || !ref) throw TypeError('Missing reference')
  return String(Number(ref))
}
`,
  )
  writeFileSync(
    join(root, 'smoke.mjs'),
    "import {label} from './label.mjs'\nif (label('123') !== '123') throw Error('Bad label')\n",
  )
  git('add', 'label.mjs', 'smoke.mjs')
  git('commit', '-m', 'Initial export')
  const call = (...args) =>
    execFileSync(process.execPath, [cli, ...args], { cwd: root, encoding: 'utf8' })
  const { config, queue } = JSON.parse(call('init', '--apply'))
  const options = {
    worker: [process.execPath, here('worker.mjs')],
    verify: [process.execPath, here('verify.mjs')],
    pollMs: 1000,
    cycles: 2,
  }
  writeFileSync(config, JSON.stringify(options))
  writeFileSync(queue, JSON.stringify([task]))
  return { home, root, git, call, config, queue, options }
}
