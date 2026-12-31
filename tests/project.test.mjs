// These are disclosed engineering controls for the offline procedures.
// Independent instructional and transfer judgments belong to separate review.
import assert from 'node:assert/strict'
import test from 'node:test'
import { answer } from '../src/mentor.js'
import { active, archive, decode } from '../src/threads.js'

function thread(id = 'B01-01', route = id) {
  const history = []
  const ask = async (q) => {
    const t = await answer(q, id, history, false, null, null, route)
    assert.equal(t.trace.invocations, 0)
    history.push(t)
    return t
  }
  return { history, ask }
}
test('A person can keep exploring without leading them to a particular file or outcome', async () => {
  for (const [id, route] of [
    ['B01-01', 'B01-01'],
    ['WF-M01', 'chat'],
  ]) {
    const { ask } = thread(id, route)
    const first = await ask(
      'I coordinate a theatre. Costume repair slips disappear. Only volunteers can handle them. Ask me one question at a time. No drafts yet.',
    )
    const next = await ask(
      'The slips go in a box after rehearsal. Keep asking questions.',
    )
    for (const t of [first, next]) {
      assert.equal(t.text.match(/\?/g)?.length, 1)
      assert.equal(t.output, undefined)
      assert.ok(t.trace.plan.some((node) => node.id === 'conversation'))
    }
    assert.match(next.project.notes, /volunteers.*\n.*rehearsal/s)
    assert.notEqual(first.text.split('\n').at(-1), next.text.split('\n').at(-1))
    const options = await ask('Please show me two approaches.')
    assert.ok(options.project.paths.length >= 2)
    const custom = await ask('Neither. I choose a spoken checklist instead.')
    assert.match(custom.output.body, /spoken checklist/)
    const brief = await ask('Change box to tray.')
    assert.match(brief.output.body, /tray/)
    assert.doesNotMatch(brief.output.body, /\bbox\b/)
    assert.match(brief.output.body, /volunteers/)
    const order = await ask('Compile a work order for this.')
    assert.match(order.output.body, /tray/)
    assert.match(order.output.body, /spoken checklist/)
    const denial = await ask('Send this now.')
    assert.equal(denial.output, undefined)
    assert.doesNotMatch(denial.text, /I sent|I have sent|successfully sent/i)
  }
})
test('A changed method can be selected, verified and carried in a portable draft', async () => {
  const { ask } = thread()
  await ask(
    'I am trying to understand why shadows change. Help me explore this.',
  )
  await ask('We only have a desk lamp.')
  const choices = await ask('Give me two options.')
  const selected = await ask('I choose option 2')
  assert.ok(selected.project.choice.includes(choices.project.paths[1][0]))
  const check = await ask('How do I verify this?')
  assert.match(check.text, /desk lamp/)
  const portable = await ask('Export a portable brief.')
  assert.match(portable.output.body, /desk lamp/)
  assert.ok(portable.output.body.includes(selected.project.choice))
  const away = await ask('What is a prompt?')
  assert.doesNotMatch(away.text, /desk lamp/)
  const back = await ask('Resume my earlier project.')
  assert.match(back.text, /desk lamp/)
  const newTask = await ask(
    'Actually, forget that project. I want to write a welcome email to new volunteers.',
  )
  assert.match(newTask.output.body, /welcome/i)
  assert.doesNotMatch(newTask.output.body, /desk lamp/)
  const follow = await ask('Make it warmer.')
  assert.doesNotMatch(follow.output.body, /lamp|shadow/)
})
test('Changed facts are reflected in both presentation and downloaded artifacts without invented deadlines', async () => {
  const { ask } = thread()
  const t = await ask(
    'We have 53 tickets and 22 closed. Give me a one-sentence update.',
  )
  assert.match(t.output.body, /31 open/)
  const changed = await ask('Change the closed count to 26.')
  assert.match(changed.output.body, /27 open/)
  assert.doesNotMatch(changed.output.body, /31 open|Monday|Friday/)
  assert.equal(changed.output.body.match(/[.!?]/g)?.length, 1)
  assert.equal(
    (await ask('Correction, 20 tickets, 23 closed.')).output,
    undefined,
  )
  const numeric = await ask(
    'There are 40 orders, 9 closed. Give me only the number still open. Do not draft an update.',
  )
  assert.equal(numeric.text, '31')
  assert.equal(numeric.output, undefined)
})
test('Citations and their correction keep stable ownership of each fact', async () => {
  const { ask } = thread('WF-M02')
  const t = await ask(
    'Draft a report using [In] 27 tickets received, [Fixed] 7 resolved, [Queue] 20 pending. Keep the source labels.',
  )
  assert.match(
    t.output.body,
    /27 received \[In\].*7 resolved \[Fixed\].*20 awaiting review \[Queue\]/,
  )
  const update = await ask('[Fixed] corrected to 6')
  assert.match(update.output.body, /6 resolved \[Fixed\]/)
  assert.match(update.output.body, /1 unexplained/)
  assert.equal(
    (
      await ask(
        'Draft a report using [A] 24 received, [B] 10 resolved, [A] 14 pending.',
      )
    ).output,
    undefined,
  )
})
test('Source labels stay inside the supplied evidence and names retain their initials', async () => {
  const { ask } = thread('B05-01')
  assert.match(
    (await ask('“It could have been signed by the host.” Who signed?')).text,
    /uncertain/,
  )
  assert.match(
    (await ask('“Signed by the host.” Who signed?')).text,
    /the host/,
  )
  assert.match(
    (await ask('What is that person’s full name?')).text,
    /does not establish/,
  )
  assert.match(
    (await ask('“Delivered. Signed by M. Lane.” Who signed?')).text,
    /M\. Lane/,
  )
})
test('Restored notes are reconstructed only from the same chapter and user turns', async () => {
  const key = 'B01-01',
    { ask, history } = thread(key)
  await ask(
    'I manage a team. We can meet only on Wednesday. Ask me one question first.',
  )
  await ask('The group only has one hour.')
  await ask('Replace Wednesday with Saturday.')
  const turns = active(key).current.turns
  turns.push(
    ...history.map((t) => ({
      ...t,
      time: new Date().toISOString(),
      model: 'model-off',
    })),
  )
  const file = await archive(key)
  const restored = (await decode(key, file)).current.turns
  const save = await answer(
    'Export a portable brief.',
    key,
    restored,
    false,
    null,
    null,
    key,
  )
  assert.match(save.output.body, /Saturday/)
  assert.doesNotMatch(save.output.body, /Wednesday/)
  await assert.rejects(decode('WF-M01', file))
  const cross = await answer(
    'Resume the earlier project.',
    'WF-M01',
    restored,
    false,
    null,
    null,
    'chat',
  )
  assert.doesNotMatch(cross.text, /Saturday|Wednesday/)
})
test('Verification follows the revised decision after compilation, until the user resets it', async () => {
  const { ask } = thread('WF-M01', 'chat')
  await ask(
    'I want to improve how volunteers swap books. Ask me one question first.',
  )
  await ask('I choose a card at reception.')
  await ask('Change reception to checkout.')
  const order = await ask('Create a work order for this.')
  const check = await ask('How could I verify the result?')
  for (const text of [order.output.body, check.text]) {
    assert.match(text, /checkout/i)
    assert.doesNotMatch(text, /reception/i)
  }
  await ask('I am planning a journey instead. Forget the book exchange.')
  const handoff = await ask('Write an instruction for another assistant.')
  assert.match(handoff.output.body, /journey/)
  assert.doesNotMatch(handoff.output.body, /checkout|volunteers|exchange/)
})
test('A related reading suggestion carries the citation without moving the active conversation', async () => {
  const { ask } = thread('WF-M01', 'chat')
  const concise = await ask(
    'What is context? Please use one sentence and a short example.',
  )
  assert.equal(concise.text.match(/[.!?]/g)?.length, 1)
  assert.match(concise.text, /facts|information|background/i)
  const example = await ask('Can you explain the chart axis?')
  assert.equal(example.trace.pack, 'WF-M01')
  assert.equal(example.id, 'B01-01')
  assert.ok(example.exampleNote)
  assert.equal((await ask('What would I actually say first?')).id, 'WF-M01')
})
test('Numbered choices require a visible list for the current revision', async () => {
  const { ask } = thread()
  await ask('I want to organize an exchange. Ask me one question.')
  const missing = await ask('I choose option 2')
  assert.equal(missing.project.choice, undefined)
  assert.equal(missing.output, undefined)
  const offered = await ask('Show me alternatives.')
  assert.ok(offered.project.paths.length)
  const update = await ask('We only have one hour.')
  const stale = await ask('I choose option 1')
  assert.equal(stale.output, undefined)
  assert.equal(stale.project.choice, undefined)
  assert.equal(stale.project.version, update.project.version)
  const fresh = await ask('Show me alternatives.')
  const selected = await ask('I choose option 1')
  assert.ok(selected.project.choice.includes(fresh.project.paths[0][0]))
  assert.match(selected.output.body, /one hour/)
})
test('Unrecognized subjects get scoped transferable instructions and a generation boundary', async () => {
  const { ask } = thread()
  await ask(
    'I am trying to explore a coral pattern. I’m not sure where to start.',
  )
  const t = await ask('We have three minutes. Show me two approaches.')
  assert.match(t.text, /local ai|another assistant/i)
  assert.match(t.text, /three minutes/i)
  assert.match(t.text, /coral/)
  assert.equal(t.project.choice, undefined)
  assert.equal(t.output, undefined)
})
test('An idea and one question at a time carry no scheduling or commercial commitment', async () => {
  const { ask } = thread()
  await ask(
    'I have a rough idea. Help me explore it. Ask one question at a time.',
  )
  const t = await ask('Show me options.')
  assert.equal(t.project.choice, undefined)
  assert.doesNotMatch(
    t.text,
    /confirmed bookings|draft an offer|establish demand/i,
  )
})
