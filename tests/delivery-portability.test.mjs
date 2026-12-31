import test from 'node:test'
import assert from 'node:assert/strict'
import { answer } from '../src/mentor.js'

const ask = (q) => answer(q, 'B11-01', [], false, null, null, 'B11-01')

test('A local delivery question keeps the server bound to this device and explains how to stop', async () => {
  const { text, output } = await ask(
    'How do I start a local server with Caddy?',
  )
  assert.match(text, /--listen 127\.0\.0\.1:[0-9]+ --root [a-z]+/)
  assert.match(text, /Control-C/)
  assert.equal(output, undefined)
})

test('Hosting a revision, sharing source and keeping local history are separate decisions', async () => {
  const git = await ask('Does local Git need GitHub?')
  assert.match(git.text, /local (?:commit|repository)/i)
  assert.match(git.text, /optional|needs no|without/i)
  assert.match(git.text, /push.*(?:release|build)/i)
  const vps = await ask('How much does a VPS cost?')
  assert.match(vps.text, /rental|administration/i)
  assert.match(vps.text, /backups|recovery/i)
  assert.equal(vps.output, undefined)
  const held = await ask('Publish this page to Vercel now.')
  assert.match(held.text, /cannot|no authority|draft only/i)
  assert.equal(held.output, undefined)
})
