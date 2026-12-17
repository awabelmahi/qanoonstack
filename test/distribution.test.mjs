import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'

test('packaged skill names and discovery text match their directories', () => {
  const names = readdirSync('skills')
  assert.ok(names.length)
  const descriptions = new Set()
  for (const name of names) {
    const body = readFileSync(join('skills', name, 'SKILL.md'), 'utf8').replaceAll('\r', '')
    const match = body.match(/^---\nname: ([a-z0-9-]+)\ndescription: ([^\n]+)\n---\n/)
    assert.equal(match?.[1], name)
    assert.ok(match[2].length <= 1024)
    descriptions.add(match[2])
  }
  assert.equal(names.length, descriptions.size)
})

test('all relative documentation links work in the source and packaged CLI', () => {
  for (const path of [
    'README.md',
    'CONTRIBUTING.md',
    'SECURITY.md',
    ...readdirSync('docs').map((n) => join('docs', n)),
  ]) {
    for (const [, href] of readFileSync(path, 'utf8').matchAll(/\]\(([^)]+)\)/g)) {
      if (href.startsWith('https:')) continue
      assert.ok(existsSync(resolve(dirname(path), href.split('#')[0])), path + ' → ' + href)
    }
  }
})
