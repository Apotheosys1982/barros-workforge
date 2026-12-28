import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { randomUUID, randomInt, createHash } from 'node:crypto'
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
const sha = (x) => createHash('sha256').update(x).digest('hex')
const base = '../workforge-owners/',
  cf = base + 'cognitionforge/',
  fn = base + 'fieldnote/'
const pins = JSON.parse(fs.readFileSync('owners.json'))
const pin = pins.cognitionforge.files['src/executive.js']
for (const [r, p] of Object.entries(pins)) {
  assert.equal(
    execFileSync('git', ['-C', base + r, 'rev-parse', 'HEAD'], {
      encoding: 'utf8',
    }).trim(),
    p.commit,
  )
  for (const [f, h] of Object.entries(p.files))
    assert.equal(sha(fs.readFileSync(base + r + '/' + f)), h)
}
const vendor = fn + 'vendor/barros-cooperative-runtime-0.1.0-rc.10.tgz'
assert.equal(
  sha(execFileSync('tar', ['-xOf', vendor, 'package/src/executive.js'])),
  pin,
)
const paths = new Set(),
  calls = []
const nonce = randomUUID(),
  earned = randomInt(1, 100),
  number = randomInt(10, 40)
let probe = 'normal'
globalThis.observeRun = async (fn, args) => {
  const out = await fn(...args)
  const id = out.results.teach ? 'teach' : 'validate'
  assert.ok(out.results[id].text)
  calls.push({ id, probe, waves: out.trace.waves })
  if (probe === 'disconnect') return { results: {}, trace: {} }
  if (probe === 'patch')
    return {
      ...out,
      results: {
        ...out.results,
        [id]: { ...out.results[id], text: id + nonce },
      },
    }
  return out
}
registerHooks({
  resolve(s, c, next) {
    if (s === '@barros/cooperative-runtime/fieldnote')
      return next(
        new URL(
          '../../workforge-owners/cognitionforge/domains/academic/fieldnote.js',
          import.meta.url,
        ).href,
        c,
      )
    return next(s, c)
  },
  load(url, ctx, next) {
    const result = next(url, ctx)
    if (url.endsWith('/cognitionforge/src/executive.js')) {
      assert.equal(sha(result.source), pin)
      paths.add(url)
      const src = String(result.source).replace(
        'export function executive(',
        'function original(',
      )
      return {
        ...result,
        source:
          src +
          '\nexport function executive(...p){const f=original(...p);return (...a)=>globalThis.observeRun(f,a)}',
      }
    }
    return result
  },
})
const { answer } = await import('../src/mentor.js')
const { investigate } =
  await import('../../workforge-owners/fieldnote/src/runtime/academic.js')
const expected = JSON.parse(fs.readFileSync('methodology/REGISTRY.json'))
  .entries[number - 1].representative_example.text
const a = async () =>
  (await answer('Show example WF-M' + number, 'WF-M01', [])).text
const b = async () =>
  (
    await investigate(
      'I earned ' + earned + ' credits in Data Science. How many remain?',
    )
  ).text
assert.equal(await a(), 'Synthetic example · ' + expected)
assert.ok((await b()).includes(120 - earned + ' credits remaining'))
probe = 'patch'
assert.equal(await a(), 'teach' + nonce)
assert.equal(await b(), 'validate' + nonce)
probe = 'disconnect'
await assert.rejects(a)
await assert.rejects(b)
assert.equal(paths.size, 1)
assert.equal(calls.length, 6)
const verify = (r) => {
  assert.equal(r.nonce, nonce)
  assert.equal(r.owner, pin)
  assert.deepEqual(r.calls, calls)
}
const receipt = {
  owner: pin,
  nonce,
  number,
  earned,
  calls: structuredClone(calls),
  limits:
    'Self-run async instrumentation at domain boundary. No independent certification.',
}
verify(receipt)
for (const bad of [
  { nonce: randomUUID() },
  { owner: 'replacement' },
  { calls: [] },
])
  assert.throws(() => verify({ ...receipt, ...bad }))
fs.writeFileSync('evidence/inheritance.json', JSON.stringify(receipt, null, 2))
console.log(
  'PASS both consumers, fresh fixtures, patched results, disconnection, stale receipt, wrong owner and missing calls',
)
