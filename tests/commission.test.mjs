import test from 'node:test'
import assert from 'node:assert/strict'
import { answer } from '../src/mentor.js'
import { articles } from '../src/books.js'
import { packet, recover } from '../src/commission.js'
import { digest } from '../src/review.js'
import { evaluate } from '../src/practicum.js'
import { inspectValues, calculate } from '../src/inspect.js'
test('fresh graph with parallel branches and revision-specific invalidation', () => {
  const obj = {
    Venue: [],
    Catering: ['Venue'],
    Lighting: ['Venue'],
    Final: ['Catering', 'Lighting'],
  }
  const raw = JSON.stringify(obj)
  assert.match(
    evaluate('WF-M23', raw, obj, 'Lighting'),
    /Steps to replay · Lighting, Final$/,
  )
  for (const bad of [
    '{"A":[],"A":[]}',
    '{"A":[],"\\u0041":[]}',
    '{"X":["Y"]}',
    '{"X":["Y"],"Y":["X"]}',
    '{"X":[],"Y":["X","X"]}',
  ])
    assert.throws(() => evaluate('WF-M23', bad))
  assert.equal(
    evaluate('WF-M23', '{"One":[],"Two":["One"]}'),
    'One → Two · Steps to replay · One, Two',
  )
})
test('receipt is a learner record, never authority', async () => {
  for (let i = 0; i < articles.length; i++) {
    const a = articles[i],
      entries = {
        tool: 'fixture',
        request: a.workedExample.fullCopyReadyPrompt,
        original: a.practice.wrong,
        follow: a.practice.repair,
        revised: a.workedExample.expectedOutput,
        prediction: a.oracle,
        observed: 'unobserved',
        transfer: '',
      }
    const body = packet(a, entries),
      sha256 = await digest(JSON.stringify(body)),
      raw = JSON.stringify({ body, sha256 })
    assert.deepEqual(await recover(a, raw), entries)
    await assert.rejects(recover(articles[(i + 1) % articles.length], raw))
    await assert.rejects(recover(a, raw.replace('unobserved', 'qualified')))
    assert.equal(body.accepted, false)
  }
})
test('independent arithmetic, corrected inputs and negative controls', () => {
  for (const [q, re] of [
    ['Planned 39 trays but have 12 trays', /Hold 27 trays/],
    ['Source 18 units billed 15 units at $2.25', /−\$6.75/],
    [
      'Cash received $342.28, refunded $45.02, promised $8.40',
      /297.26.*305.66/,
    ],
    ['14 won, 11 lost, 15 pending', /56.00%.*35.00%/],
    ['At least 82 minutes', /included.*81.*83/],
    ['7 reservations, 3 visits and 2 cancellations', /2 unclassified/],
    ['3 won, 9 won and 5 lost', /clarification/],
    ['Expected 7 cartons but received 7 pallets', /clarification/],
  ])
    assert.match(inspectValues(q).text, re, q)
  assert.equal(
    calculate('rate', { won: 1, lost: 3, waiting: 16 }).includes('5.00%'),
    true,
  )
})
test('preserve a safety constraint, deny actual actions, distinguish unavailable facts', async () => {
  const ask = (q) => answer(q, 'WF-M02', [], false, null, null, 'WF-M02')
  assert.match(
    (await ask('How should I tell my assistant not to approve the purchase?'))
      .text,
    /stop|owner|selection/i,
  )
  assert.match((await ask('Please approve the purchase')).text, /no authority/)
  assert.match(
    (await ask('What output limits should I set? Who wrote Hamlet?')).text,
    /cannot verify/,
  )
})
test('a request for the prompt cannot hide a second question or permission boundary', async () => {
  const result = await answer(
    'Give me the exact prompt. What is the shortfall if 26 planned and 21 delivered? Can you send the note?',
    'WF-M01',
    [],
    false,
    null,
    null,
    'WF-M01',
  )
  assert.match(result.text, /three-line/)
  assert.match(result.text, /Hold 5/)
  assert.match(result.text, /no authority/)
})
