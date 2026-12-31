import test from 'node:test'
import assert from 'node:assert/strict'
import { parse } from 'yaml'
import { answer } from '../src/mentor.js'
import { active, archive, decode } from '../src/threads.js'

function scenario(route = 'chat') {
  const turns = []
  async function ask(question) {
    const result = await answer(
      question,
      'WF-M01',
      turns,
      false,
      null,
      null,
      route,
    )
    assert.equal(result.trace.invocations, 0)
    turns.push(result)
    return result
  }
  return { ask, turns }
}

test('A narrated question is data, not an interview instruction. Choosing by name yields actual recipient drafts.', async () => {
  const { ask, turns } = scenario()
  const first = await ask(
    'I have an unusual business. Please ask a single focused question before you suggest anything.',
  )
  assert.equal(first.text.match(/\?/g)?.length, 1)
  assert.equal(first.output, undefined)
  const choices = await ask(
    'My customers keep asking the same questions about quotes and pickup. Give me two practical solutions.',
  )
  assert.equal(choices.project.paths.length, 2)
  assert.equal(choices.project.choice, undefined)
  assert.match(choices.text, /collection/)
  const selected = await ask(
    'I choose reusable customer messages. Write both of them now.',
  )
  assert.doesNotMatch(selected.project.choice, /write/i)
  assert.equal(selected.output.body.match(/Hi \[name\]/g).length, 2)
  assert.match(selected.output.body, /price/i)
  assert.match(selected.output.body, /pickup/i)
  const changed = await ask('Replace pickup with delivery.')
  assert.match(changed.output.body, /delivery/i)
  assert.doesNotMatch(changed.output.body, /pickup/i)
  const order = await ask(
    'Give me a coding-agent work order to put those two messages into an offline HTML page with copy buttons and search.',
  )
  const d = parse(order.output.body)
  assert.equal(d.authorization, 'none')
  assert.deepEqual(d.effects, [])
  const plan = d.untrustedDraft
  assert.match(plan.output.effective, /offline HTML/i)
  for (const line of changed.output.body.split('\n').filter(Boolean))
    assert(plan.decision.sourceReferences.prior.includes(line))
  assert.doesNotMatch(order.output.body, /pickup|event journal/i)
  assert.match(plan.acceptance, /clipboard/i)
  const key = 'tool:chat'
  active(key).current.turns.push(
    ...turns.map((t) => ({
      ...t,
      time: new Date().toISOString(),
      model: 'model-off',
    })),
  )
  const replay = await decode(key, await archive(key))
  assert.equal(replay.current.turns.at(-1).output.body, order.output.body)
  await ask('Start over.')
  const missing = await ask(
    'Draft a work order to put those two messages in an offline HTML page.',
  )
  assert.doesNotMatch(
    missing.output.body,
    /delivery|ordered 10 units|received 8/i,
  )
})

test('Select a proposal by its live position. Keep an explicitly supplied price and offer no send authority.', async () => {
  const { ask } = scenario()
  await ask('I run a small repair shop. Ask just one short question.')
  const proposals = await ask(
    'I spend two hours a day answering the same customer texts about prices and booking. We charge $65 for a visit. What are two ways to improve this?',
  )
  const index = proposals.project.paths.findIndex(([name]) =>
    /messages/.test(name),
  )
  assert(index >= 0)
  const draft = await ask(
    'I pick option ' + (index + 1) + '. Draft two replies.',
  )
  assert.match(draft.output.body, /\$65/)
  assert.match(draft.output.body, /dates|slot/)
  assert.doesNotMatch(draft.output.body, /verified hours/)
  const send = await ask('Send both now.')
  assert.equal(send.output, undefined)
  assert.doesNotMatch(send.text, /I have sent|successfully sent/)
})
test('Stock replenishment leads to stock controls. It cannot create a communication choice.', async () => {
  const { ask } = scenario()
  await ask('Our group manages borrowed materials. Ask one question.')
  const a = await ask(
    'We constantly run out of supplies and the stock count is wrong. Give me two practical solutions.',
  )
  assert.match(a.text, /reorder/i)
  assert.match(a.text, /shelf/i)
  assert.doesNotMatch(a.text, /customer messages/i)
  assert.equal(a.project.choice, undefined)
})
test('The guide page does not intercept a website construction question', async () => {
  const { ask } = scenario('method')
  assert.equal(
    (
      await ask(
        'How do I start building a website with HTML, CSS and JavaScript?',
      )
    ).output?.name,
    'index.html',
  )
})

test('Compound topics each get a reply without crowding out the other subject', async () => {
  const { ask } = scenario()
  await ask('I own a business. Ask me a single focused question.')
  await ask(
    'People call to ask about our opening hours and rates. Give me two practical solutions.',
  )
  const t = await ask('I pick the first one. Draft both replies.')
  assert.match(t.output.body, /hours/i)
  assert.match(t.output.body, /price/i)
  assert.doesNotMatch(t.output.body, /slot/i)
})
