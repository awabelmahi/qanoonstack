// Deterministic stand-in. Only use on the disposable demo.
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
const { feedback } = JSON.parse(readFileSync(0, 'utf8'))
const source = readFileSync('label.mjs', 'utf8')
const fixed = feedback.includes('Verifier')
writeFileSync('label.mjs', source.replace(/return .*/, fixed ? 'return ref' : 'return ref.trim()'))
execFileSync(process.execPath, ['smoke.mjs'])
execFileSync('git', ['commit', '-am', fixed ? 'Preserve every character' : 'Keep leading zeros'])
