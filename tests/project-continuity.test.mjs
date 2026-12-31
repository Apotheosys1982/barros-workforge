// Engineering checks on scoped state and actual exported data. These do not
// measure the usefulness of a lesson or independent participant outcomes.
import test from 'node:test'
import assert from 'node:assert/strict'
import { parse } from 'yaml'
import { answer } from '../src/mentor.js'
import { requestFrame } from '../src/request-frame.js'
import { socialReply, stripCourtesy } from '../src/everyday.js'
import { sessionView, sessionArtifact } from '../src/working-session.js'

function studio(id = 'WF-M01', route = 'chat') {
  const history = []
  return {
    history,
    async ask(question) {
      const result = await answer(
        question,
        id,
        history,
        false,
        null,
        null,
        route,
      )
      history.push(result)
      return result
    },
  }
}

test('A social opener and platform orientation do not supply a project or an example', async () => {
  for (const [id, route] of [
    ['WF-M01', 'chat'],
    ['B01-01', 'B01-01'],
    ['WF-M01', 'coordinator'],
  ]) {
    const { history, ask } = studio(id, route)
    for (const greeting of [
      'Good afternoon, WorkForge!',
      'What is WorkForge?',
    ]) {
      const t = await ask(greeting)
      assert.match(t.text, /workforge/i)
      assert.match(t.text, /AI/)
      assert.doesNotMatch(t.text, /warehouse|delivery|carton/i)
      assert.equal(t.project, undefined)
      assert.equal(t.output, undefined)
      assert.equal(sessionView(history), null)
    }
  }
})

test('Social clauses keep a substantive payload intact', () => {
  for (const request of [
    'Please do not send the proposal.',
    'Change “Hello” to “Welcome”.',
    'I choose the second approach.',
    'What is a prompt?',
  ]) {
    const input = 'Hi, ' + request
    assert.equal(socialReply(input), undefined)
    assert.equal(stripCourtesy(input), request)
  }
  assert.equal(
    stripCourtesy('Draft a reply saying “Hi, Sam.”'),
    'Draft a reply saying “Hi, Sam.”',
  )
  assert.equal(stripCourtesy('High priority'), 'High priority')
})

test('Optional courtesies do not change visible choices, drafts, current revision or a downstream order', async () => {
  for (const interlude of [[], ['Thank you!', 'Hello', 'What can you do?']]) {
    const { history, ask } = studio()
    const first = await ask(
      'I coordinate a booth at an art fair. Start with just one practical question about my work.',
    )
    assert.equal(first.text.match(/\?/g)?.length, 1)
    const options = await ask(
      'Visitors keep asking about deposits and pickup. Can you suggest two practical approaches?',
    )
    assert.equal(options.project.paths.length, 2)
    const current = sessionView(history)
    for (const aside of interlude) {
      const result = await ask(aside)
      assert.equal(result.output, undefined)
      assert.deepEqual(sessionView(history), current)
    }
    const path = options.project.paths.findIndex(([name]) =>
      /messages|replies/i.test(name),
    )
    assert.ok(path >= 0)
    const selected = await ask(
      'I choose option ' + (path + 1) + '. We charge $29. Draft both replies.',
    )
    assert.equal(selected.project.choice, options.project.paths[path][0])
    assert.match(selected.project.notes, /\$29/)
    assert.match(selected.output.body, /payment|deposit/i)
    assert.match(selected.output.body, /pickup/i)
    assert.equal(selected.output.body.match(/^\d\./gm).length, 2)
    const prior = sessionArtifact(history, 'work-order')
    for (const aside of interlude) await ask(aside)
    assert.deepEqual(sessionArtifact(history, 'work-order'), prior)
    const changed = await ask('Change pickup to delivery.')
    assert.match(changed.output.body, /delivery/i)
    assert.doesNotMatch(changed.output.body, /pickup/i)
    for (const aside of interlude) await ask(aside)
    const order = await ask(
      'Prepare a coding-agent work order to put these replies into an offline HTML page with search and copy buttons.',
    )
    const packet = parse(order.output.body)
    assert.equal(packet.authorization, 'none')
    assert.deepEqual(packet.effects, [])
    assert.match(packet.untrustedDraft.output.effective, /HTML/i)
    for (const line of changed.output.body.split('\n').filter(Boolean))
      assert.ok(
        packet.untrustedDraft.decision.sourceReferences.prior.includes(line),
      )
    assert.doesNotMatch(
      order.output.body,
      /event journal|pickup|What can you do|Thank you!/i,
    )
  }
})

test('A comparison, rejection or hypothetical reference cannot silently bind a suggestion', () => {
  const project = {
    paths: [['Reusable customer messages'], ['Appointment list']],
  }
  for (const q of [
    'I want to compare reusable customer messages with another idea.',
    'I want an option other than reusable customer messages.',
    'I choose reusable customer messages if nobody objects.',
    'Can I try reusable customer messages?',
    'I do not want reusable customer messages.',
  ]) {
    const frame = requestFrame(q, project)
    assert.equal(frame.choice, undefined, q)
    assert.equal(frame.index, undefined, q)
  }
  assert.equal(
    requestFrame('Reusable customer messages. Please draft both.', project)
      .index,
    0,
  )
  assert.equal(
    requestFrame('Please use the appointment list.', project).index,
    1,
  )
})

test('A courtesy and an intervening explanation do not displace the current editable document', async () => {
  const { ask, history } = studio()
  const first = await ask('Draft an email to Taylor about pottery on Tuesday.')
  assert.match(first.output.body, /Tuesday/)
  const view = sessionView(history)
  await ask('Thanks.')
  await ask('What does WorkForge do?')
  assert.deepEqual(sessionView(history), view)
  const updated = await ask('Hi, change Tuesday to Sunday.')
  assert.match(updated.output.body, /Sunday/)
  assert.doesNotMatch(updated.output.body, /Tuesday/)
  await ask('Start over.')
  await ask('Thanks.')
  assert.equal(sessionView(history), null)
})

test('An explicit suspension retains the decision without producing drafts', async () => {
  const { ask } = studio()
  await ask('I operate a co-op. Ask me exactly one question.')
  await ask(
    'Our members keep asking about costs and upcoming appointments. Give me two options.',
  )
  const pause = await ask('I choose reusable customer messages. No drafts yet.')
  assert.equal(pause.output, undefined)
  assert.equal(pause.project.hold, true)
  assert.match(pause.project.choice, /customer messages/i)
  const proceed = await ask('Write both replies now.')
  assert.equal(proceed.project.hold, false)
  assert.equal(proceed.output.body.match(/^\d\./gm).length, 2)
  assert.match(proceed.output.body, /price/i)
  assert.match(proceed.output.body, /slot|dates/i)
})

test('A changed channel changes the options without selecting a destination', async () => {
  const { ask } = studio()
  await ask(
    'How should I start if I have only a rough idea for a community mural?',
  )
  const follow = await ask(
    'Update the plan. Participants can contribute only by phone. What should I ask next?',
  )
  assert.equal(follow.text.match(/\?/g)?.length, 1)
  assert.match(follow.text, /phone/i)
  assert.match(follow.text, /mural/i)
  assert.doesNotMatch(follow.project.notes, /ask next|update the plan/i)
  const phone = await ask(
    'Give me two practical approaches for collecting opinions by phone.',
  )
  assert.equal(phone.project.paths.length, 2)
  for (const [label, method] of phone.project.paths)
    assert.match(label + ' ' + method, /phone/i)
  const written = await ask('Replace phone with email.')
  assert.equal(written.project.choice, undefined)
  assert.match(written.project.notes, /email/)
  assert.doesNotMatch(written.project.notes, /phone/)
  const email = await ask(
    'Could you suggest two ways to get feedback by email without a live meeting?',
  )
  assert.equal(email.project.paths.length, 2)
  for (const [label, method] of email.project.paths) {
    assert.match(method, /email/i)
    assert.doesNotMatch(label + ' ' + method, /phone|call|booking/i)
  }
  assert.equal(email.project.choice, undefined)
})

test('A standalone open purpose stays on task, keeps the requested number of alternatives and grants no authority', async () => {
  for (const objective of [
    'help people at a busy school',
    'improve access to a museum',
  ]) {
    const { ask } = studio()
    const t = await ask('Give me three approaches to ' + objective + '.')
    assert.equal(t.project.objective, objective)
    assert.equal(new Set(t.project.paths.map(([title]) => title)).size, 3)
    assert.equal(t.project.choice, undefined)
    assert.equal(t.output, undefined)
    assert.ok(t.text.includes(objective))
    assert.doesNotMatch(t.text, /try Local AI|WF-M\d+|warehouse/i)
  }
})

test('The opening request for a thinking method cannot displace the actual objective or intended audience', async () => {
  for (const [activity, people, item] of [
    ['a workshop', 'colleagues', 'equipment'],
    ['a choir', 'students', 'a song'],
  ]) {
    const { ask } = studio()
    const start = await ask(
      'Help me brainstorm. How could we start ' +
        activity +
        ' for ' +
        people +
        '?',
    )
    assert.ok(start.project.objective.includes(activity))
    assert.ok(start.project.objective.includes(people))
    assert.doesNotMatch(start.project.objective, /brainstorm/)
    assert.equal(start.project.choice, undefined)
    const next = await ask(
      'What question should I ask ' + people + ' before picking ' + item + '?',
    )
    assert.ok(next.text.includes(people))
    assert.ok(next.text.includes(item))
    assert.equal(next.text.match(/\?/g)?.length, 1)
    assert.equal(next.project.version, start.project.version)
    assert.equal(next.project.objective, start.project.objective)
    assert.equal(next.output, undefined)
  }
})
