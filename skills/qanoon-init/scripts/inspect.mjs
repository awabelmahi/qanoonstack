import {
  existsSync,
  lstatSync,
  readFileSync,
  readdirSync,
  realpathSync,
  writeFileSync,
} from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

export function inspect(root) {
  const stacks = [],
    checks = [],
    warnings = []
  const has = (name) => existsSync(join(root, name))
  const files = (name) =>
    has(name) && lstatSync(join(root, name)).isDirectory() ? readdirSync(join(root, name)) : []
  const add = (stack, command) => {
    stacks.push(stack)
    if (command) checks.push(command)
  }
  if (has('package.json')) {
    const lock = [
      ['pnpm-lock.yaml', 'pnpm'],
      ['yarn.lock', 'yarn'],
      ['bun.lock', 'bun'],
      ['bun.lockb', 'bun'],
      ['package-lock.json', 'npm'],
    ].filter(([f]) => has(f))
    if (lock.length > 1)
      warnings.push('Multiple JavaScript lockfiles. Confirm which package manager CI uses.')
    let manifest = {}
    try {
      const file = join(root, 'package.json')
      if (!lstatSync(file).isFile()) throw Error()
      manifest = JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, '')) ?? {}
    } catch {
      warnings.push('Cannot read package.json. Check its format.')
    }
    const declared = String(manifest.packageManager || '').split('@')[0]
    const manager = ['npm', 'yarn', 'pnpm', 'bun'].includes(declared)
      ? declared
      : lock[0]?.[1] || 'npm'
    const test = manifest.scripts?.test
    add(
      'Node.js',
      typeof test === 'string' && test.trim() && !/no test specified/i.test(test)
        ? manager + ' run test'
        : null,
    )
  }
  if (['pyproject.toml', 'requirements.txt', 'setup.py', 'pytest.ini'].some(has))
    add('Python', has('pytest.ini') || has('tests') ? 'python -m pytest' : null)
  if (has('Cargo.toml')) add('Rust', 'cargo test')
  if (has('go.mod')) add('Go', 'go test ./...')
  if (has('pom.xml')) add('Java', 'mvn test')
  if (has('Gemfile')) add('Ruby', has('spec') ? 'bundle exec rspec' : null)
  if (files('.').some((f) => /\.(slnx?|csproj)$/.test(f))) add('.NET', 'dotnet test')
  if (!checks.length) warnings.push('No default test command detected. Check project docs and CI.')
  const guides = ['AGENTS.md', 'CLAUDE.md', 'CONTRIBUTING.md', 'README.md'].filter(has)
  return {
    stacks,
    checks,
    guides,
    workflows: files('.github/workflows').filter((f) => /\.ya?ml$/.test(f)),
    warnings,
  }
}

export function guide(root, info) {
  const lines = ['# Working in this repository', '']
  if (info.guides.includes('CONTRIBUTING.md'))
    lines.push('Follow [the contribution guide](CONTRIBUTING.md) for project conventions.', '')
  if (info.workflows.length)
    lines.push('See [CI workflows](.github/workflows/) for the required integration checks.', '')
  if (info.checks.length)
    lines.push(
      'Check which of these commands applies to the affected code.',
      '',
      ...info.checks.map((c) => '- `' + c + '`'),
      '',
    )
  lines.push(
    'For tracked work, keep the outcome and acceptance criteria in the issue. Record the tested commit, observed behavior and remaining gaps in the handoff.',
    '',
  )
  try {
    writeFileSync(join(root, 'AGENTS.md'), lines.join('\n'), { flag: 'wx' })
    return 'created'
  } catch (e) {
    if (e.code === 'EEXIST') return 'preserved'
    throw e
  }
}
if (
  process.argv[1] &&
  existsSync(process.argv[1]) &&
  pathToFileURL(realpathSync(process.argv[1])).href === import.meta.url
) {
  if (process.argv.length > 3 || (process.argv[2] && process.argv[2] !== '--guide'))
    throw Error('Usage: node inspect.mjs [--guide]')
  const info = inspect(process.cwd())
  if (process.argv[2]) info.guide = guide(process.cwd(), info)
  console.log(JSON.stringify(info, null, 2))
}
