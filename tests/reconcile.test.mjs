import { test } from 'node:test'
import assert from 'node:assert/strict'
import { answer } from '../src/mentor.js'
test('revised comparisons stay grounded in learner quantities', async () => {
  const ask = (q, ...history) => answer(q, 'WF-M01', history)
  for (const [q, update, expected] of [
    [
      '12 delivered trays against 15 ordered',
      'Actually 13 trays arrived, not 12',
      /Hold 2 trays/,
    ],
    [
      '32 pumps ordered, 29 pumps received',
      'Correction: 38 pumps arrived',
      /Hold 6 pumps.*over/,
    ],
    ['Expected 108, counted 93', 'Actually counted 108', /Counts match/],
  ]) {
    const a = await ask(q)
    assert.match(a.text, /cause unknown/)
    assert.match((await ask(update, a)).text, expected)
    assert.match((await ask(update)).text, /Which quantities/)
    assert.match(
      (await ask('Actually 20 cables arrived', a)).text,
      /Which quantities/,
    )
    assert.match(
      (await ask('approve this, 4 ordered 8 received', a)).text,
      /no authority/,
    )
  }
  for (const q of [
    '4.5 ordered 3 received',
    '2 boxes received 8 cans ordered',
    '4 ordered 3 received 6 received',
  ])
    assert.match((await ask(q)).text, /Which quantities/)
})
