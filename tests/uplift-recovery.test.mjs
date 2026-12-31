import test from 'node:test'
import assert from 'node:assert/strict'
import { empty } from '../src/uplift/store.js'
import { fileText, hash } from '../src/uplift/shared.js'
import { makeBundle, unpack, merge, summary } from '../src/uplift/portfolio.js'
import { newCase, advance, validateScenario } from '../src/uplift/scenarios.js'
import { priority } from '../src/uplift/plan.js'
import { inspect } from '../src/uplift/guidance.js'
import { createProject, runChecks, reviseProject } from '../src/uplift/project-model.js'
import reference from '../src/uplift/reference.json' with { type: 'json' }
const make = () =>
  createProject({
    objective: 'Reconcile tool kit units',
    constraints: ['No delivery until confirmed'],
    type: 'calculation',
    steps: ['Keep returned units separate', 'Reject duplicate rows'],
    expected: '22',
    content: 'tiles | 5 | 3\ncord | 2 | 4',
  })
test('Two valid routes and a bad commitment preserve separate outcomes for all four cases', async () => {
  for (const [id, correct] of Object.entries({
    claims: '85.50',
    realty: 'hold',
    fieldnote: 'MATH 151',
    lex: 'unsupported',
  })) {
    const sim = newCase(id)
    const freeze = await advance(sim, 'commit')
    await assert.rejects(advance(freeze, 'verify', correct, 'skip hold'))
    for (const alternative of ['hold', 'escalate']) {
      let s = await advance(freeze, alternative)
      s = await advance(s, 'verify', 'no proof', 'Seek new source')
      assert.equal(s.events.at(-1).state, 'revise')
      s = await advance(s, 'verify', correct, 'Escalate unsigned claims')
      assert.equal(s.events.at(-1).state, 'checked')
      await validateScenario(s)
      s.events[2].state = 'checked'
      await assert.rejects(validateScenario(s))
    }
  }
})
test('Hashing the wrong result again cannot turn a failed run into evidence of a pass', async () => {
  const d = empty(),
    p = await runChecks(make())
  d.projects = [p]
  d.active = p.id
  const text = await makeBundle(d, new Set([p.id]))
  const incoming = await unpack(text)
  assert.throws(() => merge(d, incoming))
  const changed = JSON.parse(text)
  const forged = changed.personal.projects[0]
  forged.evidence.find((r) => r.status === 'fail').status = 'pass'
  changed.manifest[0].sha256 = await hash(JSON.stringify(forged))
  delete changed.sha256
  changed.sha256 = await hash(JSON.stringify(changed))
  await assert.rejects(unpack(JSON.stringify(changed)))
  await assert.rejects(unpack('{"schema":"wf.uplift.v1"}'))
  await assert.rejects(unpack('{'))
  await assert.rejects(fileText(new Blob(['a'.repeat(2000001)])))
  await assert.rejects(unpack('a'.repeat(5000001)))
  const dup = structuredClone(d)
  dup.projects.push(p)
  await assert.rejects(makeBundle(dup, new Set([p.id])))
  assert(!summary(d, new Set([p.id])).includes(d.team.learnKey))
})
test('Current checks answer guide questions without writing state or inheriting a stale approval', async () => {
  const p = await runChecks(make()),
    data = empty()
  const snap = structuredClone(p)
  const first = inspect({ data, project: p })[1]
  assert.match(first.text, /23\.00/)
  assert.deepEqual(p, snap)
  const revision = reviseProject(p, { expected: '23' })
  assert.match(inspect({ data, project: revision })[1].text, /no run/i)
  const checked = await runChecks(revision)
  assert.match(inspect({ data, project: checked })[1].text, /no human review/i)
})
test('Authority and data risk outrank stated readiness, even on a daily workflow', () => {
  const candidate = {
    authority: 'Approved pilot',
    risk: 'Synthetic or public',
    frequency: 'Daily',
    readiness: 'Can explain the check to others',
  }
  const score = priority(candidate)[0]
  assert(priority({ ...candidate, authority: 'Denied' })[0] < score)
  assert(priority({ ...candidate, risk: 'Unknown' })[0] < score)
  assert(priority({ ...candidate, frequency: 'Weekly' })[0] < score)
})
test('The shorter field guide asset remains exact, labeled as a sample and outside individual achievement', async () => {
  assert.equal(reference.phrase.length, 370)
  assert.equal(reference.commands.length, 8)
  const p = await runChecks(
    createProject({
      type: 'macro',
      objective: 'Check the sample',
      trigger: '@@Sample',
      content: reference.phrase,
      reference: reference.phrase,
    }),
  )
  assert(p.artifacts.at(-1).synthetic)
})
