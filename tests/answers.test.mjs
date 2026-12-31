import test from 'node:test'
import assert from 'node:assert/strict'
import { answer } from '../src/mentor.js'
import { articles } from '../src/books.js'
const ask = (q) => answer(q, 'B01-01', [], false, null, null, 'B01-01')
test('Grounded answers and live work stay distinct', async () => {
  const r = await ask('Make a dashboard for March $691 and May $148')
  assert.match(r.output.body, /Total \$839/)
  assert.match(
    (
      await answer(
        'Add December $32',
        'B01-01',
        [r],
        false,
        null,
        null,
        'B01-01',
      )
    ).output.body,
    /Total \$871/,
  )
  assert.ok(r.trace.plan.find((x) => x.id === 'prepare'))
  assert.equal((await ask('Send a dashboard for March $81')).output, undefined)
  assert.equal(
    (await ask('Build a dashboard for June $6.75')).output,
    undefined,
  )
  assert.equal((await ask('What is a macro?')).id, 'WF-M04')
  assert.equal((await ask('Explain harness engineering')).id, 'WF-M29')
  assert.match(
    (await ask('13 stalls planned, 5 confirmed. Draft a note.')).text,
    /8 stalls[\s\S]+Draft only/,
  )
  assert.match(
    (await ask('Validate graph {"Alpha":["Delta"]}')).text,
    /Missing dependency/,
  )
  for (const a of articles)
    assert.ok(
      a.topics.length &&
        a.workedExample.expectedOutput &&
        a.tryWithGuidance.expectedResult,
    )
})
