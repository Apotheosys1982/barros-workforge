import test from 'node:test'
import assert from 'node:assert/strict'
import {
  sample,
  review,
  execute,
  blank,
  restore,
  graph,
} from '../src/course.js'
import { report } from '../src/board.js'
import cases from '../curriculum/cases.json' with { type: 'json' }
import registry from '../methodology/REGISTRY.json' with { type: 'json' }
import { answer } from '../src/mentor.js'
test('method coverage and contextual teaching', async () => {
  assert.deepEqual(
    Object.keys(cases),
    registry.entries.map((x) => x.id),
  )
  assert.equal(new Set(Object.values(cases).map((x) => x.twist)).size, 40)
  for (const c of Object.values(cases))
    assert(Object.values(c).every((x) => x.trim()))
  assert.match(
    (await answer('Explain harness engineering', 'WF-M02', [])).text,
    /one corrected batch.*second failure/i,
  )
  assert.match(
    (await answer('Explain workflow graph', 'WF-M02', [])).text,
    /branch/i,
  )
})
test('guarded execution and false approvals', () => {
  const s = {
    ...blank(),
    audience: 'Lead',
    title: 'Handover',
    format: 'a team briefing and dashboard',
    goal: 'Check the register',
    sources: [1, 2, 5],
    checks: ['identity', 'scope', 'fields'],
    retry: 1,
    edges: [[], [0], [1], [1], [2, 3], [4]],
    guess: '30',
    flags: 'DE',
    threshold: '30',
    formula: 'right',
    reason: 'Check open/closed boundary',
  }
  assert.deepEqual(review(0, false, s).flat(), [])
  for (const mismatch of [
    { sources: [0, 1, 2, 5] },
    { retry: 2 },
    { checks: ['fields'] },
    { threshold: '29' },
    { formula: 'wrong' },
    { flags: 'D' },
    { guess: '39' },
  ])
    assert(review(0, false, { ...s, ...mismatch }).flat().length)
  const c = sample(0, false, s)
  assert.match(execute(c, { ...s, test: 'repair' }).at(-1), /draft/)
  assert.match(execute(c, { ...s, test: 'duplicate' }).at(-1), /Escalated/)
  assert.match(execute(c, { ...s, test: 'write' })[0], /Denied/)
  assert.match(graph([[], [0, 4], [1], [1], [2, 3], [4]]).error, /Cycle/)
  assert.throws(() =>
    restore(
      JSON.stringify({
        revision: 1,
        j: 0,
        t: false,
        s: { ...s, edges: [[], [1]] },
      }),
    ),
  )
})
test('unseen records change calculations outside teaching cases', () => {
  const op = sample(0, false, { ...blank(), formula: 'right', threshold: 55 })
  const rows = [
    ['Z', 'T', 'Box', 'Open', 55],
    ['Y', 'T', 'Box', 'Open', 56],
    ['A', 'T', 'Box', 'Closed', 90],
  ]
  assert.equal(report(op, rows).result, 55.5)
  assert.equal(report(op, rows).ids, 'Y')
  const crm = sample(1, false, { ...blank(), formula: 'right', threshold: 10 })
  assert.equal(report(crm, [['Z', 'T', 'Zed', 'New', 10, 1, 44]]).result, null)
  const tx = sample(2, false, { ...blank(), formula: 'right' })
  const delta = report(tx, [
    ['A', 'T', 'Pen', 'PO-1', 2, 100, 1, 200],
    ['B', 'T', 'Ink', 'PO-2', 1, 205, 1, 0],
  ])
  assert.equal(delta.result, 2.05)
  assert.equal(delta.ids, 'AB')
})
