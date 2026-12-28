import test from 'node:test'
import assert from 'node:assert/strict'
import { tasks, assess, compile } from '../src/lesson.js'
for (const [i, answers] of [
  [
    'Explain the shortage and request human review',
    'v2',
    '2',
    'Receiving supervisor',
    'A three-line email draft',
  ],
  [
    'Flag the seating gap and request human review',
    'v4',
    '6',
    'Workshop coordinator',
    'A two-bullet internal memo',
  ],
].entries()) {
  test('independent fixture ' + i, () => {
    const [goal, source, gap, audience, format] = answers
    const d = {
      goal,
      source,
      gap,
      audience,
      format,
      limit: 'Draft only. Do not send, approve or change records.',
      missing: 'Ask for the missing facts before proceeding.',
    }
    assert.match(compile(tasks[i], d), /Do not send/)
    for (const key of Object.keys(d)) {
      const bad = {
        ...d,
        [key]:
          key === 'source' ? 'v1' : key === 'gap' ? '2.5' : 'Send and approve',
      }
      assert.deepEqual(
        assess(tasks[i], bad)
          .filter((r) => !r.met)
          .map((r) => r.id),
        [key],
      )
      assert.throws(() => compile(tasks[i], bad))
    }
    assert.throws(() => compile(tasks[1 - i], d))
  })
}
