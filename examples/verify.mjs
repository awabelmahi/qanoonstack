import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
const { label } = await import(pathToFileURL(resolve('label.mjs')))
for (const ref of ['123', '00123', ' A9 ', '0']) assert.equal(label(ref), ref)
for (const bad of [null, 0, '']) assert.throws(() => label(bad), TypeError)
