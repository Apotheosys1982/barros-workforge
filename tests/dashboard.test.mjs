import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  paths,
  records,
  analyze,
  source,
  initial,
  trace,
  metrics,
  grade,
  pack,
  recover,
  filterRows,
} from '../src/dashboard.js'
import method from '../methodology/REGISTRY.json' with { type: 'json' }
import demand from '../curriculum/demand.json' with { type: 'json' }
test('catalog and all synthetic views', () => {
  assert.equal(method.entries.length, 40)
  assert.equal(new Set(demand.entries.map((x) => x.id)).size, 15)
  assert.equal(new Set(paths.map((x) => x.id)).size, 15)
  for (const p of paths) {
    assert(source(p))
    assert(
      p.prerequisites.every((id) => method.entries.find((x) => x.id === id)),
    )
    const r = records(p, false)
    assert.equal(analyze(p, r).length, 4)
    for (const patch of [
      { value: -5 },
      { owner: '' },
      { value: '10' },
      { id: 'B' },
    ]) {
      assert.throws(() => analyze(p, [{ ...r[0], ...patch }, ...r.slice(1)]))
    }
    const s = initial(p)
    assert.deepEqual(recover(JSON.stringify(pack(p, s))), s)
  }
})
test('three unseen controls beyond assignment fixtures', () => {
  const op = paths[1],
    crm = paths[3],
    tx = paths[12]
  const a = records(op, false)
  a[0].value = 30
  a[1].value = 31
  assert.deepEqual(metrics(op, filterRows(analyze(op, a), { day: '28' })), {
    Records: 2,
    'Mean min': 30.5,
    Open: 2,
    Late: 1,
  })
  const b = records(crm, false)
  b[1].idle = 14
  b[2].status = 'Won'
  assert.deepEqual(metrics(crm, analyze(crm, b)), {
    Records: 4,
    'Won %': 50,
    Stale: 0,
    Overdue: 1,
  })
  assert.equal(
    analyze(crm, b).filter((r) => r.issues.includes('Repeated contact')).length,
    2,
  )
  const c = records(tx, false)
  c[1].price = 0
  c[2].qty = null
  assert.deepEqual(metrics(tx, analyze(tx, c)), {
    Records: 4,
    Incomplete: 1,
    Quantity: 1,
    Price: 1,
  })
  c[0].source = 'PO-2'
  assert.throws(() => analyze(tx, c))
})
test('wrong decisions fail separately, guarded graph and recovery', () => {
  const op = paths[1]
  const s = {
    ...initial(op),
    choices: [1, 0, 1, 0],
    day: '28',
    status: 'Open',
    answer: '32.5',
    ids: 'B',
    scale: 'zero',
    policy: 'review',
    checked: true,
  }
  assert.deepEqual(grade(op, s), [])
  for (const patch of [
    { day: '' },
    { scale: 'crop' },
    { policy: 'write' },
    { answer: '33' },
    { ids: 'AB' },
    { choices: [] },
    { queue: true },
    { limit: ' ' },
  ]) {
    assert(grade(op, { ...s, ...patch }).length)
  }
  assert.match(trace(op, s, 'repeat').at(-1), /Escalate/)
  assert.match(
    trace(op, { ...s, choices: [1, 0, 0] }, 'clean').at(-1),
    /Blocked/,
  )
  for (const key of ['order', 'fixture', 'visible', 'feedback']) {
    const file = pack(op, s)
    file[key] = {}
    assert.throws(() => recover(JSON.stringify(file)))
  }
  const tx = paths[12]
  assert.throws(() =>
    pack(tx, { ...initial(tx), history: [{ id: 'A', action: 'Approve' }] }),
  )
  assert(
    grade(tx, {
      ...initial(tx),
      history: [...'ABC']
        .map((id) => ({ id, action: 'Route' }))
        .concat({ id: 'C', action: 'Hold' }),
    }).some((x) => x.includes('unresolved')),
  )
})
