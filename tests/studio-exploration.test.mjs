import test from 'node:test'
import assert from 'node:assert/strict'
import { answer } from '../src/mentor.js'

// Local functional probes only. Independent scenarios stay with the evaluator.
function chat() {
  const history = []
  return async (q) => {
    const t = await answer(q, 'WF-M01', history, false, null, null, 'chat')
    history.push(t)
    assert.equal(t.trace.invocations, 0)
    assert.equal(t.trace.authority.permissions.external, false)
    return t
  }
}
test('The latest medium reaches both approaches, the chosen draft and an external prompt', async () => {
  const ask = chat()
  const start = await ask(
    'I have an idea for a neighbourhood kitchen. Ask me just one question.',
  )
  assert.equal(start.text.match(/\?/g).length, 1)
  const a = await ask(
    'I want to gather suggestions by phone. Give two options.',
  )
  assert.ok(a.project.paths.every((path) => /phone/i.test(path.join(' '))))
  const changed = await ask('Actually, we can only use email now.')
  assert.equal(changed.project.pending, undefined)
  assert.equal(changed.project.paths, undefined)
  assert.doesNotMatch(changed.project.notes, /phone/i)
  const list = await ask('Give two practical options.')
  assert.ok(list.project.paths.every((path) => /email/i.test(path.join(' '))))
  const selected = await ask('I choose the first one.')
  assert.equal(selected.project.choice, list.project.paths[0][0])
  assert.equal(selected.project.draft, undefined)
  const draft = await ask('Write the email.')
  assert.match(draft.output.body, /neighbourhood kitchen/i)
  assert.match(draft.output.body, /\?/)
  assert.match(draft.text, /nothing was sent/i)
  const updated = await ask('We must use text messages instead.')
  assert.equal(updated.project.draft, undefined)
  assert.match(updated.project.notes, /text message/i)
  const reusable = await ask('How do I phrase that as a prompt?')
  assert.equal(reusable.project.version, updated.project.version)
  assert.match(reusable.output.body, /neighbourhood kitchen/i)
  assert.match(reusable.output.body, /text message/i)
  assert.doesNotMatch(reusable.output.body, /phone|email|how do i phrase/i)
})
test('A new participation goal leads to a specific editable invitation, not an inbound customer reply', async () => {
  const ask = chat()
  await ask('Help me brainstorm. How could we launch a poetry night for teens?')
  const approaches = await ask('We can only use email. Give two approaches.')
  assert.equal(approaches.project.paths.length, 2)
  assert.equal(approaches.project.choice, undefined)
  const draft = await ask('I choose the second option. Write the invitation.')
  assert.match(draft.output.body, /poetry night/i)
  assert.match(draft.output.body, /teens/i)
  assert.ok(draft.output.draftCopy)
  const shorter = await ask('Make it shorter.')
  assert.ok(shorter.output.body.length < draft.output.body.length)
  assert.equal(shorter.project.choice, draft.project.choice)
  assert.equal(shorter.project.notes, draft.project.notes)
})
test('An unfamiliar first action stays grounded in the goal, with a usable prompt and no implicit choice', async () => {
  const ask = chat()
  await ask('I want to reduce distractions when I paint.')
  const action = await ask('Give me one useful action I can take today.')
  assert.match(action.text, /distractions when I paint/i)
  assert.match(action.text, /record|observe|count/i)
  assert.equal(action.project.choice, undefined)
  const prompt = await ask('Make a reusable prompt from that.')
  assert.match(prompt.output.body, /distractions when I paint/i)
  assert.equal(prompt.project.notes, action.project.notes)
})
test('An explanation follow-up uses the previously named concept', async () => {
  const ask = chat()
  await ask('What is a reusable prompt?')
  const explanation = await ask('Can you explain that differently?')
  assert.match(explanation.text, /reuse/i)
  assert.match(explanation.text, /prompt/i)
  assert.equal(explanation.output, undefined)
})
test('The last website walkthrough anchors an explanation without regenerating the file', async () => {
  const ask = chat()
  const file = await ask(
    'How can I build a website with HTML, CSS and JavaScript?',
  )
  const clarification = await ask('Can you explain that differently?')
  assert.equal(clarification.id, file.id)
  assert.equal(clarification.output, undefined)
  for (const term of ['HTML', 'CSS', 'JavaScript', file.output.name])
    assert.ok(clarification.text.includes(term))
})
