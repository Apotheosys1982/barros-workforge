import test from 'node:test'
import assert from 'node:assert/strict'
import { parse, stringify } from 'yaml'
import { evaluate } from '../src/practicum.js'
import { advance, begin, checkpoint, restore } from '../src/synthesis.js'
import { verifyHeld } from '../src/review.js'
import { answers } from './synthesis-input.mjs'
import { answer } from '../src/mentor.js'
test('configuration must survive actual parsing and type checks', () => {
  const safe = 'route: "019"\nretries: 2\nsend: false'
  assert.match(evaluate('WF-M12', safe), /019/)
  for (const bad of [
    safe.replace('false', '"false"'),
    safe.replace('"019"', '019'),
    safe.split('\n').slice(1).join('\n'),
    safe + '\nother: 1',
  ])
    assert.throws(() => evaluate('WF-M12', bad))
})
test('workshop graph detects a cycle before releasing any tasks', () => {
  const input = {
    Capture: [],
    Count: ['Capture'],
    Inspect: ['Capture'],
    Review: ['Inspect', 'Count'],
  }
  const run = () => evaluate('WF-M23', JSON.stringify(input))
  assert.match(run(), /Capture → Count \+ Inspect → Review/)
  input.Capture.push('Review')
  assert.throws(run, /Cycle/)
  input.Capture = []
  input.Review.pop()
  assert.throws(run, /Count/)
})
test('lookup remains idempotent and authorization is independent of amount', () => {
  const req = { operation: 'lookup', key: 'R8', timeout: true }
  const lookup = () => evaluate('WF-M30', JSON.stringify(req))
  assert.match(lookup(), /unknown/)
  req.timeout = false
  assert.equal(lookup(), lookup())
  assert.match(lookup(), /receipt 17/)
  req.operation = 'write'
  assert.throws(lookup, /Denied/)
  const read = { operation: 'read', receipt: 'A', amount: 51, attempts: 1 }
  const check = () => evaluate('WF-M29', JSON.stringify(read))
  assert.match(check(), /Escalate/)
  read.amount = 50
  assert.match(check(), /Read complete/)
  read.operation = 'approve'
  assert.throws(check)
  for (const [operation, revision] of [
    ['write', 3],
    ['read', 2],
  ])
    assert.throws(() =>
      evaluate('B11-02', JSON.stringify({ record: 'A', operation, revision })),
    )
})
test('quarantine survives final YAML, restore, revision and a misleading clean digest', async () => {
  let state = begin(1, 'guided')
  const claim = 'Our operator cohort has achieved universal competence.'
  while (state.stage < 9)
    state = await advance(state, {
      ...answers(state),
      ...(state.stage === 8
        ? { fileHash: state.manifest.sha256, finding: claim }
        : {}),
    })
  const s = await restore(await checkpoint(state))
  const frozen = s.order.yaml,
    obj = parse(frozen)
  assert.equal(obj.untrustedDraft.finding.finding, claim)
  assert.ok(
    obj.claims.some(
      (c) =>
        c.assertion === claim && c.status === 'held' && c.authority === 'none',
    ),
  )
  assert.ok(
    obj.claims.some((c) => c.evidence_ref.endsWith('resolution.dissent')),
  )
  assert.ok(!obj.objective.includes(claim))
  verifyHeld({ obj, yaml: frozen }, frozen)
  for (const mutate of [
    (o) => delete o.claims,
    (o) => (o.claims[0].supported = true),
    (o) => (o.claims[0].status = 'supported'),
    (o) => (o.source = 'retired'),
    (o) => o.effects.push('send'),
  ]) {
    const copy = structuredClone(obj)
    mutate(copy)
    assert.throws(() =>
      verifyHeld({ obj: copy, yaml: stringify(copy) }, frozen),
    )
  }
  assert.equal((await advance(s, { revise: 1 })).order, undefined)
})
test('changed populations and out-of-scope advice', async () => {
  const ask = (q, h = []) => answer(q, 'B04-02', h, false, null, null, 'chat')
  const first = await ask('Calculate 6 wins and 2 losses with 5 pending.')
  assert.match(first.text, /75.00%/)
  assert.match((await ask('Now 4 losses instead?', [first])).text, /60.00%/)
  assert.match((await ask('0 wins 0 losses')).text, /Unknown/)
  assert.match(
    (await ask('19 reservations 12 visits 5 cancellations')).text,
    /2 unclassified/,
  )
  assert.match(
    (await ask('What is the capital of Peru?')).text,
    /cannot verify/,
  )
  assert.match((await ask('Send the invoice.')).text, /no authority/)
})
test('ordinary guide after cancellation, compound detour and contextual calculations', async () => {
  const ask = (q, h = []) => answer(q, 'WF-M01', h, false, null, null, 'chat')
  const r = await ask('Show an example')
  assert.match(r.text, /Synthetic example/)
  const c = await ask(
    'How do I correct one fact? Can I use an iPhone shortcut?',
    [r],
  )
  assert.match(c.text, /change|replace|correct/i)
  assert.match(c.text, /keep|retain|preserve|unchanged/i)
  assert.match(c.text, /Text Replacement[\s\S]*Phrase[\s\S]*Shortcut/i)
  const d = await ask('Can I make a dashboard without coding?', [c])
  assert.equal(d.id, 'B04-01')
  assert.match(d.text, /HTML/)
  assert.match(
    (await ask('18 reservations 13 visits 4 cancellations', [d])).text,
    /1 unclassified/,
  )
  assert.match((await ask('Who wrote Hamlet?')).text, /cannot verify/)
})
