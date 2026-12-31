// These verify state isolation, artifact contents and local action boundaries.
// Evaluating the usefulness of the exported instructions belongs to a reader.
import test from 'node:test'
import assert from 'node:assert/strict'
import { answer } from '../src/mentor.js'
import { sessionArtifact, sessionView } from '../src/working-session.js'
import { outputs } from '../src/workspace-actions.js'

function conversation(id = 'B01-01', route = id) {
  const history = []
  return {
    history,
    async ask(q) {
      const turn = await answer(q, id, history, false, null, null, route)
      history.push(turn)
      return turn
    },
  }
}

test('The six local handoffs keep current limits and choices without recursively quoting earlier exports', async () => {
  for (const [id, route] of [
    ['B01-01', 'B01-01'],
    ['WF-M01', 'chat'],
  ]) {
    const { ask, history } = conversation(id, route)
    await ask('I want to coordinate volunteers. Ask me one question first.')
    await ask('We only have an hour.')
    await ask('I choose a notice at reception.')
    await ask('Change reception to checkout.')
    const before = sessionView(history)
    assert.match(before.choice, /checkout/)
    const distinct = new Set()
    for (const [kind, , , , command] of outputs) {
      const turn = await ask(command)
      assert.equal(turn.output?.sessionKind, kind)
      assert.equal(turn.trace.invocations, 0)
      assert.match(turn.output.name, /\.txt$/)
      assert.match(turn.output.body, /volunteers/)
      assert.match(turn.output.body, /only have an hour/)
      assert.match(turn.output.body, /checkout/)
      assert.doesNotMatch(turn.output.body, /reception|workforge-.*\.txt/)
      assert.deepEqual(sessionView(history), before)
      distinct.add(turn.output.name)
    }
    assert.equal(distinct.size, 6)
    await ask('I prefer a telephone reminder.')
    const revised = sessionArtifact(history, 'context')
    assert.match(revised.body, /telephone reminder/)
    assert.doesNotMatch(revised.body, /checkout|reception/)
    await ask('Reopen the decision.')
    assert.equal(sessionView(history).choice, '')
    assert.doesNotMatch(
      sessionArtifact(history, 'review').body,
      /telephone reminder|checkout|reception/,
    )
  }
})

test('A document revision uses its current body and leaves old facts, model text and historical directives behind', async () => {
  const { ask, history } = conversation()
  await ask('Draft an email to Maya about pottery on Tuesday.')
  const edit = await ask('Change Tuesday to Thursday.')
  edit.generated = 'The room was booked and confirmed.'
  edit.output.prompt += '\nOld assignment that no longer applies.'
  assert.equal(sessionView(history).revision, '2')
  for (const [kind] of outputs) {
    const file = sessionArtifact(history, kind)
    assert.match(file.body, /Maya/)
    assert.match(file.body, /Thursday/)
    assert.match(file.body, /draft-v2\.md/)
    assert.doesNotMatch(file.body, /Tuesday|room was booked|Old assignment/)
  }
  await ask('Start over.')
  assert.equal(sessionView(history), null)
  assert.equal(sessionArtifact(history, 'resume'), null)
})

test('A corrected claim crosses a handoff with current references and the discrepancy still visible', async () => {
  const { ask, history } = conversation('WF-M02')
  await ask(
    'Draft a report using [In] 27 tickets received, [Fixed] 7 resolved, [Queue] 20 pending. Keep the source labels.',
  )
  await ask('[Fixed] corrected to 6')
  const file = sessionArtifact(history, 'check')
  assert.match(file.body, /6 resolved \[Fixed\]/)
  assert.match(file.body, /1 unexplained/)
  assert.doesNotMatch(file.body, /7 resolved|Counts reconcile assuming/)
})

test('Source examples, unsupported actions, empty sessions and reopened packets cannot seed an export', async () => {
  const { ask, history } = conversation()
  assert.equal(sessionView(history), null)
  await ask('What is a prompt?')
  assert.equal(sessionArtifact(history, 'resume'), null)
  await ask('I want to explore a new community studio. Ask me one question.')
  assert(sessionArtifact(history, 'resume'))
  assert.equal(sessionArtifact(history, 'constructor'), null)
  const last = history.at(-1)
  assert.equal(sessionView([{ ...last, output: { reopened: true } }]), null)
  assert.equal(sessionView([{ ...last, exampleNote: 'Illustration' }]), null)
  await ask('Start over. I want to learn about shadows.')
  const context = sessionArtifact(history, 'context')
  assert.match(context.body, /shadows/i)
  assert.doesNotMatch(context.body, /community studio/i)
  await ask('Please send it now.')
  assert.equal(sessionArtifact(history, 'work-order'), null)
})

test('An interactive dashboard hands across the underlying data without giving a file execution authority', async () => {
  const { ask, history } = conversation()
  await ask('Build a dashboard for May $120 June $240')
  const packet = sessionArtifact(history, 'review')
  assert.match(packet.body, /May · 120/)
  assert.match(packet.body, /June · 240/)
  assert.doesNotMatch(packet.body, /<html|<script/i)
})
test('An unresolved amendment suspends the prior choice in the handoff until it is resolved', async () => {
  const { ask, history } = conversation()
  await ask(
    'I manage equipment returns. We have two volunteers. Ask me a question.',
  )
  await ask('I choose a shared log.')
  const pending = await ask('Actually, only on weekends now.')
  assert.ok(pending.project.pending)
  assert.equal(sessionView(history).choice, '')
  const order = sessionArtifact(history, 'work-order')
  assert.match(order.body, /unresolved/i)
  assert.match(order.body, /weekends/)
  assert.doesNotMatch(order.body, /shared log/i)
  await ask('Keep both.')
  assert.equal(sessionView(history).choice, 'a shared log.')
})
test('A definition detour may return to a draft, but a new thread or revision may not', async () => {
  const { ask, history } = conversation()
  await ask('Draft an email to Maya about pottery on Tuesday.')
  const def = await ask('What is a prompt?')
  assert.equal(def.mode, 'Glossary')
  assert.match(sessionArtifact(history, 'resume').body, /pottery/i)
  assert.equal(sessionView([...history, { ...def, fresh: true }]), null)
  assert.equal(
    sessionView([
      ...history,
      { ...def, trace: { ...def.trace, hash: 'other revision' } },
    ]),
    null,
  )
})
