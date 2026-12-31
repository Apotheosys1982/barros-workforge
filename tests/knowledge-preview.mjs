// Read the hosted response bytes, including MIME and discovery from the public
// root. Hash comparisons establish delivery integrity only.
import assert from 'node:assert/strict'
import { buildKnowledge, checkReferences } from '../knowledge.mjs'
import modules from '../curriculum/modules.json' with { type: 'json' }
import pkg from '../package.json' with { type: 'json' }
const root = new URL(process.argv[2] || 'http://127.0.0.1:4840/')
const expected = buildKnowledge({ modules, version: pkg.version })
const actual = new Map()
async function read(path, mime) {
  const r = await fetch(new URL('/' + path, root), {
    redirect: 'error',
    signal: AbortSignal.timeout(30000),
  })
  assert.equal(r.status, 200, path)
  assert.equal(r.headers.get('content-type')?.split(';')[0], mime, path)
  const body = await r.text()
  if (path) {
    assert.doesNotMatch(body, /^\s*<(?:!doctype|html)/i, path)
    assert.ok(body === expected.get(path), 'Unexpected bytes for ' + path)
    actual.set(path, body)
  }
  return body
}
const html = await read('', 'text/html')
for (const key of ['llms.txt', 'okf/index.md'])
  assert.ok(html.includes('href="/' + key + '"'), key)
await read('llms.txt', 'text/plain')
await read('okf/index.md', 'text/markdown')
const inventory = JSON.parse(
  await read('source-manifest.json', 'application/json'),
)
const remaining = inventory.sources
  .map((x) => x.path.slice(1))
  .filter((path) => !actual.has(path))
async function worker() {
  while (remaining.length) await read(remaining.pop(), 'text/markdown')
}
await Promise.all(Array.from({ length: 3 }, worker))
checkReferences(actual)
assert.equal(actual.size, expected.size)
console.log(
  JSON.stringify({
    origin: root.origin,
    version: inventory.version,
    revision: inventory.revision,
    checked: actual.size,
    scope: 'Public discovery, status, content types, relative links and bytes',
  }),
)
