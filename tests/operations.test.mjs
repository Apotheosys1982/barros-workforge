import { test } from 'node:test'
import assert from 'node:assert/strict'
import { advance, begin, replay, lessons } from '../src/executive.js'
import { path, controls } from './operations-fixtures.mjs'
const failures = [
  [
    ['source', '0', 'signed'],
    ['objective', 'Fix it', 'Ambiguous'],
    ['action', '0', 'draft'],
    ['analysis', '1', 'compare'],
  ],
  [
    ['cap2', '0', 'capability'],
    ['scope1', '2', 'authority'],
    ['agent3', ' willow ', 'certify'],
  ],
  [
    ['approval', '2', 'blocked'],
    ['plan', '1', 'Cycle'],
    ['advice', '1', 'advice'],
    ['operator', '3', 'specialist'],
    ['data', '0', 'Restricted'],
    ['challenge', '0', 'counterexample'],
  ],
  [
    ['claim', '0', 'Unsupported'],
    ['forecast', 'Q', 'IDs'],
  ],
  [
    ['revision', 'r1', 'Stale'],
    ['memory', '0', 'session'],
    ['transfer', '1', 'Incomplete'],
    ['engineer', '1', 'engineer'],
  ],
  [
    ['reviewer', '2', 'Self'],
    ['review', '1', 'Replay'],
    ['prevention', '0', 'Repeat'],
    ['policy', '', 'Repeat'],
    ['check', '1', 'omission'],
  ],
  [
    ['decision', '2', 'rollout'],
    ['changed', 'Z', 'queue'],
  ],
]
for (let n = 0; n < 3; n++)
  test(
    'transfer ' + n + ' · reject 26 bad decisions, recover and test tampering',
    async () => {
      let a = begin(n)
      const [, initial, gap, control] = controls[n]
      for (const [i, step] of path(n).entries()) {
        for (const [field, value, why] of failures[i]) {
          const result = await advance(a, { ...step, [field]: value })
          assert.equal(result.stage, i)
          assert.equal(result.events.at(-1).status, 'blocked')
          assert(
            result.events.at(-1).message.includes(why),
            result.events.at(-1).message,
          )
          assert.deepEqual(result.effects, [])
          a = result
        }
        a = await advance(a, step)
        assert.equal(a.stage, i + 1, a.events.at(-1).message)
      }
      assert.deepEqual(a.receipt.artifact, [initial])
      assert.deepEqual(a.gap.missing, [gap])
      assert.deepEqual(a.repair.artifact, control.split(','))
      assert.deepEqual(a.receipt.waves, [
        ['source'],
        ['audit', 'draft'],
        ['compare'],
      ])
      assert.deepEqual(await replay(JSON.parse(JSON.stringify(a))), a)
      for (const mutate of [
        (b) => b.events.splice(1, 1),
        (b) => b.repair.artifact.push('Z'),
        (b) => (b.events[0].status = 'accepted'),
        (b) => (b.order.authorization = 'granted'),
        (b) => (b.facts.agent3 = b.facts.agent2),
      ]) {
        const b = structuredClone(a)
        mutate(b)
        await assert.rejects(replay(b))
      }
    },
  )
test('fourteen worked decisions', () => {
  assert.equal(lessons.length, 14)
  for (const x of lessons) assert.equal(x.length, 10)
})
