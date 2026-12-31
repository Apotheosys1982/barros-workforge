import { test } from 'node:test'
import assert from 'node:assert/strict'
import { learningRequest } from '../src/learning-request.js'
import { resolveRequest, bindRequest } from '../src/active-request.js'
import {
  keyboardDraft,
  keyboardRecipe,
  readTrigger,
} from '../src/macro-recipe.js'
import { keyboardGuidance } from '../src/keyboard-guide.js'

function thread() {
  let request, previous
  return (question) => {
    const activeId = 'WF-M04'
    const frame = resolveRequest(question, request, activeId)
    const reply = learningRequest({
      question,
      request: frame,
      previous,
      activeId,
    })
    previous = reply?.state
    request = bindRequest(frame, reply)
    return reply
  }
}

test('Changing just the keyboard preserves both user inputs, the phrase and the trigger', () => {
  const ask = thread()
  const initial = ask(
    'I run a museum and match accession logs with exhibit lists. Create a reusable macro for my iPhone.',
  )
  const changed = ask(
    'Correction, my phone runs Android with Samsung Keyboard. Give me the exact macro phrase and separate trigger.',
  )
  for (const turn of [initial, changed]) {
    assert.equal(turn.state.kind, 'custom')
    assert.match(turn.text, /accession logs/i)
    assert.match(turn.text, /exhibit lists/i)
    assert.match(turn.handoff, /accession logs.*exhibit lists/i)
  }
  const recipe = (reply) =>
    keyboardRecipe({
      phrase: reply.text.split('\n').find((x) => x.includes(';')),
      trigger: reply.text.split('\n').find((x) => x.startsWith('@@')),
    })
  const before = recipe(initial),
    after = recipe(changed)
  assert.deepEqual(after, before)
  assert.ok(
    keyboardDraft({ ...after, today: 'A new exhibit' }).endsWith(
      'A new exhibit',
    ),
  )
  assert.match(changed.text, /Samsung Keyboard/)
  assert.match(changed.handoff, /Android/)
  assert.doesNotMatch(
    changed.text + changed.handoff + changed.context,
    /iPhone|iOS\b|@@Outline/i,
  )
})

test('A new task changes the procedure and a later audience change does not revive retired context', () => {
  const ask = thread()
  const initial = ask(
    'Write a PascalCase macro for writing a summary for volunteers.',
  )
  const update = ask('Change the audience to librarians.')
  assert.match(initial.handoff, /volunteers/)
  assert.match(update.handoff, /librarians/)
  assert.doesNotMatch(update.text + update.handoff, /volunteers/i)
  const next = ask('Adapt this macro for heritage planning.')
  assert.equal(next.state.kind, 'handoff')
  assert.match(next.handoff, /heritage planning/)
  assert.doesNotMatch(next.handoff, /volunteers|librarians|summary/)
})

test('Guidance for an unspecified Android keyboard and unsupported devices never guesses a menu', () => {
  for (const device of [
    { platform: 'Android' },
    { platform: 'Other' },
    { platform: 'iOS', keyboard: 'SwiftKey' },
  ]) {
    const text = keyboardGuidance(device)
    assert.doesNotMatch(text, /General management|Settings →|Samsung/)
    assert.match(text, /paste/i)
  }
  assert.equal(readTrigger('/Example'), '/Example')
  assert.throws(() => readTrigger('no spaces'))
})
