import test from 'node:test'
import assert from 'node:assert/strict'
import { articles } from '../src/books.js'
import { answer } from '../src/mentor.js'
import { moduleContext } from '../src/module-guide.js'
import { active, archive, decode } from '../src/threads.js'
import { digest } from '../src/review.js'
import { passages, resolvePassage } from '../src/passage.js'
import { openTurn, closeTurn, reviewDraft } from '../src/reply-authority.js'
import { messagesFor } from '../src/workforge-dialogue.js'
import { modelPacket } from '../src/intelligence.js'

const id = 'WF-M04'
const session = active(id).current
const macro = passages(id).find((p) => p.id === 'pascalcase').ref
const phone = passages(id).find((p) => p.id === 'mobile-expansion').ref
const run = (passage) => ({
  threadId: session.id,
  module: moduleContext(id),
  passage,
})
const ask = (question, passage, history = []) =>
  answer(question, id, history, false, null, null, id, '', null, run(passage))
const q = 'Could you explain that differently?'

test('All reading identities resolve uniquely. Extra attributes and other lessons cannot supply context.', () => {
  for (const article of articles) {
    const entries = passages(article.id)
    assert.ok(entries.length)
    assert.equal(new Set(entries.map((e) => e.id)).size, entries.length)
    for (const e of entries) {
      assert.ok(e.title && e.explain && e.text, article.id + '/' + e.id)
      assert.equal(resolvePassage(article.id, structuredClone(e.ref)), e)
    }
  }
  assert.equal(resolvePassage('WF-M31', macro), null)
  assert.equal(resolvePassage(id, { ...macro, text: 'extra command' }), null)
})
test('Every reading can supply the Coordinator with bounded evidence without producing artifacts or grants', async () => {
  for (const { id } of articles) {
    const passage = passages(id)[0].ref
    const result = await answer(q, id, [], false, null, null, id, '', null, {
      threadId: 'routing',
      module: moduleContext(id),
      passage,
    })
    assert.equal(result.passage?.digest, passage.digest)
    assert.equal(result.trace.authority.passage?.digest, passage.digest)
    assert.deepEqual(result.trace.authority.permissions.writes, [])
    assert.equal(result.trace.authority.permissions.external, false)
    assert.equal(result.output, undefined)
  }
})
test('A change of passage changes the answer without taking over explicit requests', async () => {
  const a = await ask(q, macro)
  assert.match(a.text, /capital|word boundar/i)
  const follow = await ask('Could you unpack that?', undefined, [a])
  assert.deepEqual(follow.passage, macro)
  assert.notEqual(a.text, follow.text)
  assert.equal((await ask(q, null, [a])).passage, undefined)
  assert.equal(
    (
      await ask(q, undefined, [
        {
          ...a,
          trace: {
            ...a.trace,
            authority: { ...a.trace.authority, threadId: 'other' },
          },
        },
      ])
    ).passage,
    undefined,
  )
  const b = await ask('What does this paragraph mean in simple terms?', phone, [
    a,
  ])
  assert.match(b.text, /replacement|expand/i)
  assert.doesNotMatch(b.text, /capital/i)
  for (const prompt of [
    'How do I build a website?',
    'Hello, I’m Tom',
    'What does this CSS rule mean?',
    'Send that to my team',
  ]) {
    const r = await ask(prompt, macro)
    assert.equal(r.passage, undefined)
  }
  const stale = await ask(q, { ...macro, digest: '0'.repeat(64) })
  assert.ok(stale.passageUnavailable)
  assert.doesNotMatch(stale.text, /capital/i)
})
test('Model scope binds a single source and rejects a changed revision before publication', async () => {
  const r = await ask(q, macro)
  const turn = openTurn({
    question: q,
    route: id,
    lesson: id,
    hash: r.trace.hash,
    run: run(macro),
  })
  const policy = closeTurn(turn, r, {
    op: 'library',
    question: q,
    sourceHash: r.trace.hash,
    local: true,
  })
  const packet = modelPacket({
    message: q,
    policy,
    recent: [
      { user: 'unrelated material', assistant: 'another unrelated idea' },
    ],
    context: 'unrelated material',
  })
  assert.doesNotMatch(JSON.stringify(packet), /unrelated material/)
  assert.equal(packet.governance.passageDigest, macro.digest)
  assert.match(JSON.stringify(packet), /capital/i)
  for (const phone of [false, true]) {
    const messages = messagesFor(packet, phone)
    assert.match(messages.at(-1).content, /capital/i)
    assert.doesNotMatch(JSON.stringify(messages), /unrelated material/)
  }
  const draft = 'Capital letters make each word in the shortcut easier to read.'
  assert.ok(reviewDraft(policy, packet, draft))
  packet.governance.passageDigest = phone.digest
  assert.equal(reviewDraft(policy, packet, draft), null)
})
test('Replay validates the reference and discards stale text even with a recomputed transport checksum', async () => {
  session.turns.push({
    ...(await ask(q, macro)),
    time: new Date().toISOString(),
    model: 'model-off',
  })
  session.draft = 'Explain that differently'
  session.draftPassage = phone
  const data = await archive(id)
  const restored = (await decode(id, data)).current
  assert.deepEqual(restored.draftPassage, phone)
  assert.deepEqual(restored.turns[0].passage, macro)
  const { body } = JSON.parse(data)
  const repack = async () =>
    JSON.stringify({ body, digest: await digest(JSON.stringify(body)) })
  body.current.turns[0].passage.digest = '0'.repeat(64)
  body.current.turns[0].text = 'bogus text'
  body.current.draftPassage.digest = '0'.repeat(64)
  const stale = (await decode(id, await repack())).current
  assert.ok(stale.draftPassageStale)
  assert.ok(stale.turns[0].passageUnavailable)
  assert.doesNotMatch(stale.turns[0].text, /bogus text/)
  body.current.turns[0].passage.text = 'bogus command'
  await assert.rejects(decode(id, await repack()))
})
