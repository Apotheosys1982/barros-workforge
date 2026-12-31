// Implementation-facing probes of comparison state and export behavior.
// Runner inputs here are public fixtures, separate from evaluator-held work.
import assert from 'node:assert/strict'
import test from 'node:test'
import { answer } from '../src/mentor.js'
import { comparisonOptions } from '../src/comparison.js'
import { projectContext } from '../src/project.js'
import { sessionArtifact } from '../src/working-session.js'
import { compilePlan } from '../src/plan.js'
import { parse } from 'yaml'

function chat() {
  const history = []
  return {
    history,
    async ask(q) {
      const r = await answer(
        q,
        'WF-M01',
        history,
        false,
        null,
        null,
        'coordinator',
      )
      history.push(r)
      return r
    },
  }
}
test('Delimited, numbered and quoted options retain their names and ordering', () => {
  assert.deepEqual(
    comparisonOptions(
      'Compare three choices: "art, craft and design", reading and dance by price and reach.',
    ),
    ['art, craft and design', 'reading', 'dance'],
  )
  assert.deepEqual(
    comparisonOptions('Compare these:\n1. Sun\n2. Stars\n3. Clouds\n4. Fog'),
    ['Sun', 'Stars', 'Clouds', 'Fog'],
  )
  assert.deepEqual(comparisonOptions('Compare pine with oak.'), ['pine', 'oak'])
  assert.deepEqual(comparisonOptions('Do not compare pine with oak.'), [])
})
test('A stated comparison survives both portable instruction paths with human authority intact', async () => {
  const { ask, history } = chat()
  await ask('I run an exhibition. Ask one question first.')
  const views = [
    'a local HTML display',
    'a hosted web service',
    'a printed notebook',
    'a workbook',
  ]
  const t = await ask(
    'The data must stay on one device. Compare ' +
      views.join(', ') +
      ', and leave the choice to me.',
  )
  assert.deepEqual(
    t.project.paths.map(([label]) => label),
    views,
  )
  assert.equal(t.project.choice, undefined)
  assert.match(t.project.paths[1][1], /conflict/i)
  const txt = sessionArtifact(history, 'work-order').body
  const plan = compilePlan({
    goal: 'Create a work order for this.',
    prior: projectContext(t.project),
    source: 'Synthetic',
    revision: 'one',
  })
  const received = parse(plan.body).untrustedDraft
  for (const label of views) {
    assert.ok(txt.includes(label))
    assert.ok(received.decision.mandatoryImplementation.includes(label))
  }
  assert.match(txt, /one device/)
  assert.match(received.decision.sourceReferences.prior, /one device/)
  assert.doesNotMatch(received.owner, /engineer/i)
  assert.match(txt, /no approach recorded/i)
})
test('Unfamiliar alternatives can be revised, preferred, selected and withdrawn without category substitution', async () => {
  const { ask, history } = chat()
  const first = await ask(
    'Compare emerald, plum, jade and blue on durability and price.',
  )
  assert.match(first.text, /unknown|open question/i)
  assert.match(first.text, /durability/)
  assert.equal(first.project.paths.length, 4)
  const change = await ask('Replace jade with gold.')
  assert.equal(change.project.paths[2][0], 'gold')
  assert.doesNotMatch(sessionArtifact(history, 'work-order').body, /jade/)
  const pref = await ask('I prefer gold.')
  assert.equal(pref.project.choice, undefined)
  assert.equal(pref.project.comparison.status, 'preferred')
  assert.equal((await ask('I choose option 4.')).project.choice, 'blue')
  const open = await ask('I withdraw my selection.')
  assert.equal(open.project.choice, undefined)
  assert.equal(open.project.comparison.status, 'open')
  assert.deepEqual(open.project.comparison.options, [
    'emerald',
    'plum',
    'gold',
    'blue',
  ])
  const reset = await ask(
    'Start over. I am planning a music festival. Ask one question.',
  )
  assert.equal(reset.project?.comparison, undefined)
})
test('A fresh list never resolves an ordinal against the previous list', async () => {
  const { ask } = chat()
  await ask('Compare red, green and silver.')
  const changed = await ask('Compare blue and bronze. I choose option 2.')
  assert.equal(changed.project.choice, undefined)
  assert.deepEqual(changed.project.comparison.options, ['blue', 'bronze'])
  const more = await ask('Add gold to the list.')
  assert.deepEqual(more.project.comparison.options, ['blue', 'bronze', 'gold'])
  const removed = await ask('Remove blue from the list.')
  assert.deepEqual(removed.project.comparison.options, ['bronze', 'gold'])
  const terms = await ask('Compare by price and durability.')
  assert.deepEqual(terms.project.comparison.options, ['bronze', 'gold'])
  assert.match(terms.text, /price and durability/)
})
test('Operator-specified alternatives stay available from the module and general chat', async () => {
  for (const [id, route] of [
    ['WF-M04', 'WF-M04'],
    ['WF-M01', 'chat'],
    ['WF-M01', 'coordinator'],
  ]) {
    const history = []
    const ask = async (q) => {
      const t = await answer(q, id, history, false, null, null, route)
      history.push(t)
      return t
    }
    const t = await ask(
      'Compare a local workbook, a hosted service and a printed ledger for my team.',
    )
    assert.deepEqual(
      t.project.paths.map((x) => x[0]),
      ['a local workbook', 'a hosted service', 'a printed ledger'],
    )
    const selected = await ask('I choose the third one.')
    assert.equal(selected.project.choice, 'a printed ledger')
    const next = await ask('Reopen the decision.')
    assert.equal(next.project.choice, undefined)
    assert.equal(next.project.paths.length, 3)
  }
})
test('Quoted labels and their punctuation stay unchanged while comparison criteria travel separately', async () => {
  const { ask, history } = chat()
  const names = [
    'Open by appointment',
    'Night and day, LLC',
    'Version 1. Community',
  ]
  const first = await ask(
    'Compare ' +
      names.map((n) => JSON.stringify(n)).join(', ') +
      '. Judge each by accessibility and operating cost.',
  )
  assert.deepEqual(first.project.comparison.options, names)
  assert.match(
    first.project.comparison.criteria.join(' '),
    /accessibility and operating cost/,
  )
  const body = sessionArtifact(history, 'work-order').body
  for (const label of names) assert.ok(body.includes(label))
})
test('Comparable amounts share a baseline and preserve explicit cost caps for a longer list', async () => {
  const { ask } = chat()
  const result = await ask(
    'My budget is $100. Compare a class for $60, a book for $10 and a kit for $115.',
  )
  assert.equal(result.project.choice, undefined)
  assert.match(result.project.paths[2][1], /\$15\.00/)
  assert.match(result.project.paths[1][1], /\$90\.00/)
})

test('Short export instructions resolve to the same active comparison as a full request', async () => {
  const { ask } = chat()
  const start = await ask('Compare river, rail and road by elapsed time.')
  for (const goal of [
    'Produce a comparison work order.',
    'Prepare a work order for the current comparison.',
    'Draft a work order.',
  ]) {
    const result = compilePlan({
      goal,
      prior: projectContext(start.project),
      source: 'Synthetic',
      revision: '1',
    })
    const received = parse(result.body).untrustedDraft
    assert.match(received.decision.mandatoryImplementation, /river.+rail.+road/)
    assert.match(received.decision.sourceReferences.prior, /elapsed time/)
  }
})
