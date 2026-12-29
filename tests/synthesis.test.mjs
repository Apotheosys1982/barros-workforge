import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  advance,
  begin,
  checkpoint,
  restore,
  responseText,
  lessons,
  cases,
} from '../src/synthesis.js'
import { answers } from './synthesis-input.mjs'
import { digest } from '../src/review.js'
const run = async (s, n) => {
  while (s.stage < n)
    s = await advance(s, {
      ...answers(s),
      ...(s.stage === 8 ? { fileHash: s.manifest.sha256 } : {}),
    })
  return s
}
test('fourteen lessons reference existing methods', () => {
  assert.equal(lessons.length, 14)
  assert(
    lessons.every(
      (l) =>
        l[6].length && l[6].every((x) => /^WF-M(0[1-9]|[123]\d|40)$/.test(x)),
    ),
  )
})
for (let i = 0; i < 9; i++)
  test(
    'guided S' + (i + 1) + ' through order and deterministic replay',
    async () => {
      const s = await run(begin(i, 'guided'), 9)
      assert.deepEqual(s.trace.waves, [
        ['evidence'],
        ['packet'],
        ['fingerprint'],
      ])
      assert.equal(s.slots.length, 3)
      assert.equal(s.order.obj.untrustedDraft.decision.resolution.dissent, s.data[5].dissent)
      assert.deepEqual(s.order.obj.effects, [])
      assert.deepEqual(await restore(await checkpoint(s)), s)
      for (const mutate of [
        (x) => x.events.pop(),
        (x) => x.events.push(x.events[1]),
        (x) => (x.events[6].approve = 'Automatic approval'),
        (x) => (x.events[7].reviewer = x.events[7].executor),
        (x) => (x.events[8].fileHash = 'bad'),
        (x) => (x.events[8].revision = 'old'),
        (x) => (x.slots[0].text = 'changed'),
        (x) => (x.events[4].quoteB = 'invented'),
        (x) => x.order.obj.effects.push('send'),
        (x) => (x.extra = true),
      ]) {
        const forged = structuredClone(s)
        mutate(forged)
        await assert.rejects(async () => restore(await checkpoint(forged)))
      }
      const reset = await advance(s, { revise: 1 })
      assert.equal(reset.order, undefined)
      assert.equal(reset.slots.length, 0)
      const revised = await run(reset, 3)
      assert.notEqual(revised.hash, s.hash)
      assert.deepEqual(await restore(await checkpoint(revised)), revised)
    },
  )
test('benchmarks block false counts, unsupported proficiency and erased minority', async () => {
  for (const [i, step, bad] of [
    [0, 5, { status: '6' }],
    [1, 5, { promotion: 'Promote' }],
    [1, 5, { learning: 'Proven' }],
    [1, 4, { lineC: '?' }],
    [1, 4, { classA: 'Observed' }],
    [0, 6, { fingerprint: 'old' }],
    [0, 7, { permission: 'Send externally' }],
  ]) {
    const s = await run(begin(i, 'guided'), step)
    await assert.rejects(advance(s, { ...answers(s), ...bad }))
  }
})
test('user-attested partial coverage and exact packet', async () => {
  let s = await run(begin(0, 'byom'), 3)
  const slot = {
    status: 'Received',
    provider: 'Provider',
    model: 'Model',
    assumptions: 'Same report',
    text: 'Check the disputed transactions.',
    packet: s.hash,
    attest: 'I attest to separate receipt',
  }
  await assert.rejects(advance(s, { ...slot, packet: 'wrong' }))
  s = await advance(s, slot)
  s = await advance(s, { ...slot, text: JSON.stringify({ text: slot.text }) })
  s = await advance(s, {
    status: 'Unavailable',
    provider: '',
    model: '',
    assumptions: '',
    text: '',
    packet: '',
    attest: 'Unknown',
  })
  assert.equal(s.slots[2].origin, 'missing')
  assert.equal(s.slots[0].digest, await digest(slot.text))
  assert.deepEqual(await restore(await checkpoint(s)), s)
})
test('untrusted files', () => {
  for (const bad of [
    '<img src=x>',
    '{"text":"test","extra":1}',
    'x'.repeat(9000),
    '[[[]]]',
    '{"text":123}',
    'https://example.invalid',
    'token=sample',
  ])
    assert.throws(() => responseText(bad))
})
test('a valid selection does not excuse an inconsistent narrative', async () => {
  for (const [i, bad] of [
    [0, 'Eight drafts and four disputes.'],
    [1, 'Eighteen synthetic checks passed.'],
    [1, 'The phone trial passed.'],
  ]) {
    const s = await run(begin(i, 'guided'), 5)
    await assert.rejects(advance(s, { ...answers(s), decision: bad }), /Hold/)
    const audit = await run(s, 8)
    await assert.rejects(
      advance(audit, {
        ...answers(audit),
        fileHash: audit.manifest.sha256,
        finding: bad,
      }),
      /Hold/,
    )
  }
  const s = await run(begin(0, 'guided'), 5)
  assert.equal(
    (
      await advance(s, {
        ...answers(s),
        decision:
          'Prepare nine drafts. Do not contact all customers. Hold three disputes.',
      })
    ).stage,
    6,
  )
})

test('Unreviewed narrative remains on hold across file match, replay and retired decisions', async () => {
  for (const [index, claim] of [
    [0, 'Forward every response without waiting for consent.'],
    [1, 'All participants have attained mastery.'],
    [0, 'Keep all outgoing mail on hold.'],
    [1, 'A green test does not prove proficiency.'],
  ]) {
    let s = await run(begin(index, 'guided'), 5)
    s = await advance(s, { ...answers(s), decision: claim })
    assert.equal(s.assessment.supported, false)
    assert.equal(s.assessment.authority, 'none')
    s = await run(s, 8)
    s = await advance(s, {
      ...answers(s),
      finding: claim,
      fileHash: s.manifest.sha256,
    })
    const restored = await restore(await checkpoint(s))
    assert.equal(restored.assessment.fileIntegrity, 'matched')
    assert.equal(restored.assessment.finding, 'unresolved')
    assert.equal(restored.assessment.supported, false)
    restored.assessment.supported = true
    await assert.rejects(() => restoreCheckpoint(restored))
    assert.equal((await advance(s, { revise: 1 })).assessment, undefined)
  }
  async function restoreCheckpoint(s) {
    return restore(await checkpoint(s))
  }
})
