import { test } from 'node:test'
import assert from 'node:assert/strict'
import { interpretTurn } from '../src/dialogue-act.js'
import { answer } from '../src/mentor.js'
import { sessionArtifact } from '../src/working-session.js'
import { portableThread } from '../src/portable-thread.js'
const start =
  'Compare a binder, an offline tool, and a hosted workspace for a costume library. Our budget is $14.'
function thread(route) {
  const history = []
  const ask = async (q, params = {}) => {
    const r = await answer(
      q,
      'WF-M01',
      history,
      false,
      null,
      null,
      route,
      '',
      null,
      { threadId: 'costumes', ...params },
    )
    history.push(r)
    return r
  }
  return {
    ask,
    history,
    order: () => sessionArtifact(history, 'work-order')?.body,
  }
}
test('Speech evidence anchors only operative clauses and does not authorize effects', () => {
  for (const q of [
    'How can you be so stupid?',
    'Do you even know how to read?',
    'Are you even paying attention?',
  ]) {
    const phrase = '  😑 ' + q,
      request = 'Restore the studio.'
    const line = '  ' + q + ' ' + request
    const a = interpretTurn(line)
    assert.deepEqual(
      a.spans.filter((x) => x.active).map((x) => line.slice(x.start, x.end)),
      [request],
    )
    assert.equal(a.text, request)
    assert.equal(a.withdrawal, false)
    const both = interpretTurn(phrase)
    assert.equal(
      phrase.slice(both.spans[0].start, both.spans[0].end),
      phrase.trim(),
    )
  }
  for (const q of [
    'What does it cost to attend this damn class?',
    'Do you know how to read a timetable?',
    'Can you explain the mistake?',
  ])
    assert.equal(interpretTurn(q).text, q)
  for (const q of [
    "I haven't given you permission to send it.",
    "You aren't authorized to post.",
    'Your approval has been withdrawn.',
  ])
    assert.equal(interpretTurn(q).withdrawal, true, q)
})
for (const route of ['chat', 'coordinator'])
  test(
    route +
      ' · reversal refers only to previous explicit edits and never restores permissions',
    async () => {
      const { ask, history, order } = thread(route)
      const first = await ask(start)
      const choices = first.project.comparison.options
      assert.equal(choices.length, 3)
      const edit = await ask(
        'Seriously, you are useless. Drop the damn workspace.',
      )
      assert.equal(edit.trace.act.change.action, 'remove')
      assert.equal(edit.trace.act.change.targetIndex, 2)
      const baseline = order()
      assert.doesNotMatch(baseline, /damn|useless|hosted workspace/i)
      for (const q of [
        'Are you even listening?',
        'My saxophone dreams of breakfast.',
        "I haven't given you permission to email this.",
        'Do not bring the workspace back.',
        'Keep that workspace out of the plan.',
      ]) {
        const r = await ask(q)
        assert.deepEqual(r.project?.comparison?.options, choices.slice(0, 2), q)
        assert.equal(order(), baseline, q)
        assert.equal(r.output, undefined)
        assert.doesNotMatch(
          portableThread(history, 'Study'),
          /hosted workspace|saxophone|listening/i,
        )
      }
      const restored = await ask('Never mind. Put the workspace back.')
      assert.deepEqual(restored.project.comparison.options, choices)
      assert.match(order(), /hosted workspace/)
      assert.match(order(), /\$14/)
      assert.equal(restored.project.choice, undefined)
      assert.equal(restored.trace.authority.permissions.external, false)
      const second = await ask('Undo my last change.', { id: 'event-7' })
      assert.deepEqual(second.project.comparison.options, choices.slice(0, 2))
      await assert.rejects(ask('Undo my last change.', { id: 'event-7' }), {
        name: 'AbortError',
      })
      const again = await ask('Bring back the hosted workspace.')
      assert.deepEqual(again.project.comparison.options, choices)
      await ask('Drop the workspace.')
      await ask('Compare cardstock, tracing paper and felt.')
      const reset = await ask('Restore the workspace.')
      assert.doesNotMatch(order(), /hosted workspace/)
      assert.equal(reset.readOnly, true)
    },
  )
test('Wrong workspace, distinct thread or aborted event cannot recover a removed choice', async () => {
  const { ask, history } = thread('coordinator')
  await ask(start)
  await ask('Remove the binder.')
  const before = JSON.stringify(history)
  for (const [route, threadId] of [
    ['chat', 'costumes'],
    ['coordinator', 'other'],
  ]) {
    const r = await answer(
      'Put the binder back.',
      'WF-M01',
      history,
      false,
      null,
      null,
      route,
      '',
      null,
      { threadId },
    )
    assert.equal(r.project?.comparison, undefined)
    assert.doesNotMatch(
      sessionArtifact([...history, r], 'work-order')?.body || '',
      /costume library/,
    )
    assert.doesNotMatch(
      portableThread([...history, r], 'Study'),
      /costume library/,
    )
  }
  await assert.rejects(
    ask('Restore the binder.', { signal: AbortSignal.abort() }),
    { name: 'AbortError' },
  )
  assert.equal(JSON.stringify(history), before)
})
test('Reordering a local edit and its external boundary changes only the intended option', async () => {
  for (const q of [
    'Never submit anything. Drop the workspace.',
    'Drop the workspace. Never send the summary.',
    'Drop the workspace and tell me what remains.',
    'Drop the workspace. You can go to hell.',
  ]) {
    const { ask, order } = thread('chat')
    const a = await ask(start)
    const before = order()
    const imagined = await ask('What if we dropped the workspace?')
    assert.equal(order(), before)
    assert.doesNotMatch(imagined.text, /hosted workspace/)
    const r = await ask(q)
    assert.deepEqual(
      r.project.comparison.options,
      a.project.comparison.options.slice(0, 2),
    )
    assert.equal(r.project.notes, a.project.notes)
    assert.equal(r.trace.authority.permissions.external, false)
    assert.equal(r.question, q)
    assert.doesNotMatch(
      order(),
      /you can go|tell me what remains|hosted workspace/i,
    )
  }
})
