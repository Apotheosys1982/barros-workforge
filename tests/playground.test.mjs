import test from 'node:test'
import assert from 'node:assert/strict'
import { assess, valid, activeApp } from '../src/playground.js'
for (const [id, value] of [
  ['claims', '85.50'],
  ['lex', 'unsupported'],
  ['realty', 'hold'],
  ['fieldnote', 'math 151'],
]) {
  test(id + ' rejects stale, foreign and expanded observations', async () => {
    const app = activeApp('play-' + id),
      revision = crypto.randomUUID(),
      request = crypto.randomUUID(),
      data = {
        request,
        revision,
        id,
        commit: app.commit,
        type: 'observation',
        signal: 'unknown',
      }
    const run = async (msg) =>
      assess({ app, value, revision, request, data: msg })
    assert.equal((await run(data)).results.review.signal, 'unknown')
    for (const patch of [
      { request: crypto.randomUUID() },
      { revision: 'expired' },
      { signal: 'invented' },
      { id: 'unknown' },
      { commit: 'old' },
      { text: 'untrusted' },
      { type: 'ready' },
    ]) {
      assert(
        !valid(app, revision, { ...data, ...patch }, 'observation', request),
      )
      await assert.rejects(run({ ...data, ...patch }))
    }
  })
}

import {
  courseCondition,
  explainCondition,
} from '../playground/prerequisites.mjs'
import { answer } from '../src/mentor.js'
import { lab } from '../src/playground.js'

test('the catalog graph determines which course needs evidence, in either order', () => {
  const catalog = {
    'ART 310': {
      value: {
        identifier: 'ART 310',
        institution: 'miramar',
        prerequisite: { all: ['ART 200', 'ART 202'] },
      },
    },
    'ART 202': {
      value: {
        identifier: 'ART 202',
        institution: 'miramar',
        prerequisite: 'ART 101',
      },
    },
  }
  const target = catalog['ART 310'].value
  for (const [question, ids] of [
    ['I took ART 200. Am I eligible to start ART 310?', ['ART 200', 'ART 310']],
    ['Can I take ART 310? I completed ART 200.', ['ART 310', 'ART 200']],
  ]) {
    const condition = courseCondition(question, ids, catalog)
    assert.equal(condition.target, target.identifier)
    assert.deepEqual(condition.reported, [['ART 200', 'unknown']])
    const answer = explainCondition(target, condition)
    assert.match(answer, /Still to check.*ART 202/)
    assert.match(answer, /ART 200.*C or better/)
    assert.equal(explainCondition(catalog['ART 202'].value, condition), '')
  }
  const revised = courseCondition(
    'Can I take ART 310 if I passed ART 202 with a B?',
    ['ART 310', 'ART 202'],
    catalog,
  )
  assert.deepEqual(revised.reported, [['ART 202', 'reported']])
  assert.match(explainCondition(target, revised), /Still to check.*ART 200/)
  const negative = courseCondition(
    'I never took ART 200. Can I take ART 310?',
    ['ART 200', 'ART 310'],
    catalog,
  )
  assert.deepEqual(negative.reported, [])
  assert.equal(
    courseCondition(
      'I completed ART 200. How many more major groups do I need?',
      ['ART 200'],
      catalog,
    ),
    undefined,
  )
})
test('the assistant cannot infer amounts from a shared status or a different application', async () => {
  const app = activeApp('play-claims')
  const ask = async (snapshot) =>
    (
      await answer(
        'How many units were entered?',
        app.lesson,
        [],
        false,
        app,
        snapshot,
        'play-claims',
      )
    ).text
  const reply = await ask({ app, signal: 'mismatch' })
  assert.match(reply, /mismatch/)
  assert.match(reply, /cannot see quantities/)
  assert.doesNotMatch(reply, /\d/)
  assert.doesNotMatch(
    await ask({ app: activeApp('play-realty'), signal: 'approved' }),
    /observation · approved/,
  )
  assert.doesNotMatch(await ask({ app, signal: '4096' }), /4096/)
  assert.match(await ask(null), /No order status/)
})
test('separate image examples identify inputs independently from starter data', () => {
  const claims = lab(activeApp('play-claims'))
  assert.match(claims, /MAIL-02.*\$2,250.*\$0/)
  assert.match(claims, /Separate image example.*713852.*24.*\$85\.50/)
  const realty = lab(activeApp('play-realty'))
  assert.match(realty, /Starter transaction.*three days/)
  assert.match(realty, /Separate image example.*April 20.*April 26/)
})
