// Run with the recovered stable checkout as the argument. This never updates its manifest.
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { get } from 'node:https'
import { gunzipSync, brotliDecompressSync } from 'node:zlib'
import { join } from 'node:path'
const sha = (x) => createHash('sha256').update(x).digest('hex')
const manifests = JSON.parse(
  readFileSync(join(process.argv[2], 'verification/served.json')),
)
const built = readFileSync(join(process.argv[2], 'dist/index.html'))
const plain = '5318279aa17cbb1d4d7b2c8178a88c1e95d2e5dba913902c3447fac9a780e7d8'
const hosted =
  '8c47ccda9c25bfc21809a0ff7ceff13134c01f1d672cc1dcf753ac971dea0047'
assert.equal(sha(built), plain)
assert.equal(manifests['index.html'], hosted)
function classify(data) {
  if (data.equals(built)) return 'build'
  assert.equal(sha(data), hosted)
  const lines = data.toString().split(/(?<=\n)/)
  assert.equal(
    sha(lines.splice(4, 3).join('')),
    'ee91cb7263f96b15a6a9263eb975550382ed615308f58ae773e60d8d260ce90d',
  )
  assert.equal(
    sha(lines.pop()),
    '8d3edabcf532e034685ab86aed7794fd93954736a79a78ebb94456b98932cdf8',
  )
  assert(Buffer.from(lines.join('')).equals(built))
  return 'served'
}
const base = 'https://barros-workforge.netlify.app/'
const checks = []
async function probe(path, ua, encoding) {
  const res = await new Promise((resolve, reject) =>
    get(
      base + path,
      { headers: { 'user-agent': ua, 'accept-encoding': encoding } },
      resolve,
    ).on('error', reject),
  )
  assert.equal(res.statusCode, 200)
  const chunks = []
  for await (const c of res) chunks.push(c)
  const raw = Buffer.concat(chunks),
    coding = res.headers['content-encoding'] || 'identity'
  const bytes = {
    gzip: gunzipSync,
    br: brotliDecompressSync,
    identity: (x) => x,
  }[coding](raw)
  const html = !path || path === 'index.html'
  const form = html ? classify(bytes) : 'asset'
  const exact = sha(bytes) === manifests[path || 'index.html']
  if (!html) assert(exact, path)
  checks.push({
    path: path || '/',
    ua,
    encoding,
    coding,
    date: res.headers.date,
    vary: res.headers.vary,
    etag: res.headers.etag,
    wire: sha(raw),
    length: bytes.length,
    digest: sha(bytes),
    form,
    exact,
  })
  if (html) {
    const altered = Buffer.from(bytes)
    altered[0] ^= 1
    assert.throws(() => classify(altered))
  }
}
const queue = Object.keys(manifests)
await Promise.all(
  Array.from({ length: 3 }, async () => {
    while (queue.length) await probe(queue.shift(), 'node', 'identity')
  }),
)
const count = checks.filter((x) => x.exact).length
for (const ua of ['node', 'Mozilla/5.0', 'Twitterbot/1.0'])
  for (const encoding of ['identity', 'gzip', 'br'])
    for (const page of ['', 'index.html']) await probe(page, ua, encoding)
writeFileSync(
  'stable-readback.json',
  JSON.stringify({ plain, hosted, count, checks }, null, 2),
)
console.log(
  count,
  'of',
  Object.keys(manifests).length,
  'exact manifest matches',
  checks.reduce((s, x) => ({ ...s, [x.form]: (s[x.form] || 0) + 1 }), {}),
)
