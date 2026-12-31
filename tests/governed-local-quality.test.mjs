import test from 'node:test'
import assert from 'node:assert/strict'
import { answer } from '../src/mentor.js'
import { modelPacket } from '../src/intelligence.js'
import { messagesFor } from '../src/workforge-dialogue.js'
import { reviewDraft } from '../src/reply-authority.js'
const exhibit =
  'I am organizing a sculpture exhibit. Ask me one question about the exhibit.'
async function request(message, options = {}) {
  const {
    trace: { authority: policy },
  } = await answer(message, 'WF-M01', [], false, null, null, 'chat')
  assert.equal(policy.allowModel, true)
  const packet = modelPacket({ message, policy, ...options })
  return { packet, accept: (text) => reviewDraft(policy, packet, text) }
}
test('An advisory question must elicit an unknown, not repeat a premise', async () => {
  const { accept } = await request(exhibit)
  assert.equal(accept('Do you need a sculpture exhibit?'), null)
  assert.equal(
    accept(
      'What more information can you provide about the sculpture exhibit?',
    ),
    null,
  )
  assert.ok(
    accept('Which sculpture materials need protection from the weather?'),
  )
})
test('Active constraint supersedes history in CPU and GPU prompts and review', async () => {
  const workingContext =
    'I am organizing a sculpture exhibit. We can only meet by phone.'
  const message =
    'Now we can only meet by text. Ask one question about that change.'
  const { packet, accept } = await request(message, {
    project: true,
    workingContext,
    recent: [
      {
        user:
          exhibit + ' Some older detail.'.repeat(20) + ' No public previews.',
        assistant: workingContext,
      },
    ],
  })
  assert.deepEqual(packet.focus.required, ['text'])
  assert.ok(packet.recent[0].user.endsWith('No public previews.'))
  for (const phone of [true, false]) {
    const latest = messagesFor(packet, phone).at(-1).content
    assert.ok(latest.includes(workingContext) && latest.includes(message))
    assert.match(latest, /\["text"\]/)
  }
  assert.equal(
    accept('Which exhibit decisions need discussion by phone?'),
    null,
  )
  assert.ok(accept('Which exhibit decisions need discussion by text?'))
})
test('Model drafts must add a concrete action grounded in the subject', async () => {
  const { accept } = await request(
    'I want to test glaze on pottery. Suggest one practical next step.',
  )
  assert.equal(accept('Start by researching pottery online.'), null)
  assert.equal(accept('Try testing glaze on pottery.'), null)
  assert.ok(accept('Compare glaze on clay tiles under daylight.'))
})
test('Project changes carry the corrected exclusive medium into a later advisory turn', async () => {
  const history = []
  for (const q of [
    'I want to gather input for an art group by phone. Ask me one question.',
    'Actually, we can only use email now.',
    'Ask one question about that change.',
  ]) {
    history.push(await answer(q, 'WF-M01', history, false, null, null, 'chat'))
  }
  const turn = history.at(-1)
  const policy = turn.trace.authority
  const packet = modelPacket({
    message: turn.question,
    project: true,
    workingContext: turn.project.notes,
    policy,
  })
  assert.deepEqual(packet.focus.required, ['email'])
  assert.equal(
    reviewDraft(
      policy,
      packet,
      'Which art group members can respond by phone?',
    ),
    null,
  )
  assert.ok(
    reviewDraft(
      policy,
      packet,
      'Which art group members can respond by email?',
    ),
  )
})
// A different activity and time boundary exercise both serializers and the
// host-side output check. Neither the sample domain nor its wording is required.
test('Questions must help make a decision within the revised conditions', async () => {
  const original =
    'I am starting a bicycle clinic. Ask one question to help me plan it.'
  const first = await request(original)
  assert.equal(first.accept('What is the name of the bicycle clinic?'), null)
  assert.ok(
    first.accept('Which repairs should the bicycle clinic handle first?'),
  )
  const result = await request(
    'We can only teach on Sundays. Ask one question about this change.',
    {
      project: true,
      workingContext: original + ' We can only teach on Sundays.',
      recent: [
        {
          user: original,
          assistant: 'Which repairs should the bicycle clinic handle first?',
        },
      ],
    },
  )
  assert.equal(result.accept('How long will the bicycle clinic last?'), null)
  assert.equal(
    result.accept('Which repairs should the bicycle clinic handle first?'),
    null,
  )
  assert.equal(
    result.accept('What hours can you teach at the bicycle clinic?'),
    null,
  )
  assert.ok(result.accept('Which repairs can you teach on Sundays?'))
  for (const phone of [true, false]) {
    const turns = messagesFor(result.packet, phone)
    assert.deepEqual(
      turns.map((t) => t.role),
      ['system', 'user'],
    )
    assert.match(turns.at(-1).content, /Sundays/)
    assert.doesNotMatch(turns.at(-1).content, /handle first/)
  }
})
