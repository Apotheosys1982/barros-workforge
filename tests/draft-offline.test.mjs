import test from 'node:test'
import assert from 'node:assert/strict'
import { answer } from '../src/mentor.js'

function studio(route) {
  const history = []
  return async (text) => {
    const result = await answer(
      text,
      'WF-M01',
      history,
      false,
      null,
      null,
      route,
    )
    history.push(result)
    return result
  }
}

for (const route of ['chat', 'coordinator']) {
  test(
    route +
      ' · changing only the format retains purpose and operating constraints in the actual work order',
    async () => {
      const ask = studio(route)
      const initial = await ask(
        'We need a monthly equipment report from assets.csv. It must run offline with no subscriptions.',
      )
      assert.match(initial.project.notes, /offline/i)
      const changed = await ask('Make it a dashboard instead.')
      assert.match(changed.project.notes, /equipment dashboard/i)
      const order = (await ask('Turn that into a work order.')).output.body
      for (const part of [
        /monthly/i,
        /assets\.csv/,
        /equipment/i,
        /dashboard/i,
        /no subscriptions/i,
        /offline/i,
        /disconnect the network/i,
      ])
        assert.match(order, part)
      assert.doesNotMatch(order, /equipment report/i)
      const revoked = await ask('Remove the offline requirement.')
      assert.doesNotMatch(revoked.project.notes, /offline/i)
      assert.match(revoked.project.notes, /monthly/i)
      const undo = await ask('Undo that.')
      assert.match(undo.project.notes, /offline/i)
    },
  )
}

test('An explicit new subject replaces the old one, a question about offline use does not revise the scope', async () => {
  const ask = studio('chat')
  await ask('I need a weekly attendance report from visits.csv.')
  const next = await ask('Make that a daily revenue dashboard instead.')
  assert.match(next.project.notes, /revenue dashboard/i)
  assert.match(next.project.notes, /daily/i)
  assert.doesNotMatch(next.project.notes, /attendance|weekly/i)
  const conditional = await ask('Could we run it offline?')
  assert.doesNotMatch(conditional.project.notes, /offline/i)
})
