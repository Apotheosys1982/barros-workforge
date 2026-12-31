import test from 'node:test'
import assert from 'node:assert/strict'
import { answer } from '../src/mentor.js'
import { moduleContext } from '../src/module-guide.js'
import { portableThread } from '../src/portable-thread.js'
import { sessionArtifact } from '../src/working-session.js'
import {
  projectionFor,
  validateGuide,
  scopedProposal,
} from '../src/request-review.js'
import { comparisonDraft } from '../src/work-recovery.js'
import { active, archive, decode } from '../src/threads.js'

function thread(
  route = 'coordinator',
  local = false,
  id = crypto.randomUUID(),
) {
  const history = []
  const module = route.startsWith('WF-') ? moduleContext(route) : null
  const ask = async (q) => {
    const turn = await answer(
      q,
      module?.id || 'WF-M01',
      history,
      local,
      null,
      null,
      route,
      '',
      null,
      { module, threadId: id },
    )
    history.push(turn)
    return turn
  }
  return { history, ask }
}

test('Source pairs are inputs, revisions change checks, and negated transfer never replaces the requested local draft', async () => {
  for (const [route, task] of [
    ['WF-M04', 'comparing certificates and purchase orders'],
    ['chat', 'compare dispatch logs with receipts'],
    ['coordinator', 'comparing manifests against tickets'],
  ]) {
    const { ask, history } = thread(route)
    const initial = await ask(
      'Give me a reusable macro ' +
        (task.startsWith('comparing') ? 'for ' : 'to ') +
        task +
        '. Flag discrepancies. Never send without approval. Android with Samsung Keyboard.',
    )
    const revised = await ask(
      'Correction. These are paired records, not alternatives to compare. Flag duplicate reference codes, missing files and unit discrepancies. Keep my keyboard. Give me the revised macro, not a request for another model.',
    )
    assert.equal(revised.activeRequest.topic, 'macro')
    assert.equal(revised.activeRequest.task, task)
    assert.equal(revised.activeRequest.keyboard, 'Samsung Keyboard')
    assert.equal(revised.macroDraft.trigger, initial.macroDraft.trigger)
    assert.notEqual(initial.macroDraft.phrase, revised.macroDraft.phrase)
    for (const m of [initial, revised]) {
      assert.match(m.macroDraft.phrase, /Align.*Keys/)
      assert.match(m.macroDraft.phrase, /NeverSendWithoutApproval/)
      assert.doesNotMatch(m.text, /Alternatives|LeaveTheChoiceOpen/i)
    }
    const exports = [
      revised.macroDraft.phrase,
      revised.handoff,
      portableThread(history, 'Draft'),
      JSON.stringify(projectionFor(revised.activeRequest)),
    ]
    for (const result of exports) {
      assert.match(result.replaceAll(' ', ''), /duplicateReferenceCodes/i)
      assert.match(result.replaceAll(' ', ''), /missingFiles/i)
      assert.match(result.replaceAll(' ', ''), /unitDiscrepancies/i)
    }
    const update = await ask('Actually, the keyboard is unknown.')
    assert.equal(update.macroDraft.phrase, revised.macroDraft.phrase)
    assert.doesNotMatch(update.text, /Samsung/i)
  }
})

const start =
  'I’m on iPhone. I coordinate community workshops and need a weekly review of overdue bookings. Compare a workbook, a local HTML page and a hosted portal. Give me a reusable macro. Never send any messages.'
const update =
  'Actually I use Android, keyboard unknown. Preserve all alternatives. Make the local HTML page the default. Leave my saved macro unchanged.'
test('A change to one project slot cannot replace the work or the remaining outputs, even in a different surface', async () => {
  for (const [route, local] of [
    ['coordinator', false],
    ['chat', true],
    ['WF-M04', true],
  ]) {
    const { ask, history } = thread(route, local)
    const initial = await ask(start)
    assert.equal(initial.project.comparison.options.length, 3)
    assert.match(
      initial.project.objective,
      /weekly review of overdue bookings/i,
    )
    assert.match(initial.macroDraft.phrase, /DueDate/)
    assert.equal(initial.activeRequest.status, 'open')
    const snapshot = JSON.stringify(initial)
    const revised = await ask(update)
    assert.equal(JSON.stringify(initial), snapshot)
    assert.equal(revised.project.choice, 'a local HTML page')
    assert.equal(revised.project.objective, initial.project.objective)
    assert.deepEqual(
      revised.project.comparison.options,
      initial.project.comparison.options,
    )
    assert.equal(revised.macroDraft, undefined)
    const current = [
      revised.text,
      sessionArtifact(history, 'work-order').body,
      portableThread(history, 'Draft'),
      JSON.stringify(projectionFor(revised.activeRequest)),
    ]
    for (const view of current) {
      assert.match(view, /weekly review of overdue bookings/i)
      assert.match(view, /community workshops/i)
      assert.match(view, /Android/i)
      assert.match(view, /keyboard unknown/i)
      assert.match(view, /saved macro unchanged/i)
      assert.match(view, /workbook/i)
      assert.match(view, /local HTML page/i)
      assert.match(view, /hosted portal/i)
      assert.doesNotMatch(view, /iPhone|iOS\b|Samsung|SwiftKey|Gboard/i)
    }
    assert.equal(revised.trace.authority.permissions.external, false)
    assert.equal(
      validateGuide(
        revised.activeRequest,
        revised.text.replaceAll(
          'weekly review of overdue bookings',
          'something else',
        ),
      ),
      false,
    )
    assert.equal(
      scopedProposal(
        revised.activeRequest,
        'Check the hosted portal using your iPhone.',
      ),
      false,
    )
    const cleared = await ask(
      'New project. Compare a notebook and a spreadsheet.',
    )
    assert.doesNotMatch(
      cleared.text,
      /bookings|workshops|Android|keyboard|macro/i,
    )
  }
})

test('Thread replay and draft recovery preserve the mixed objective without inventing authority', async () => {
  const key = 'tool:coordinator',
    store = active(key).current
  const { ask, history } = thread('coordinator', false, store.id)
  const initial = await ask(start)
  const copy = await thread().ask(
    comparisonDraft(sessionArtifact(history, 'work-order').body),
  )
  assert.deepEqual(
    copy.project.comparison.options,
    initial.project.comparison.options,
  )
  assert.equal(copy.project.objective, initial.project.objective)
  assert.ok(!copy.project.choice)
  await ask(update)
  store.turns.push(
    ...history.map((t) => ({
      ...t,
      time: new Date().toISOString(),
      model: 'model-off',
    })),
  )
  const revived = (await decode(key, await archive(key))).current.turns.at(-1)
  assert.equal(revived.project.objective, initial.project.objective)
  assert.equal(revived.project.choice, 'a local HTML page')
  assert.doesNotMatch(revived.text, /iphone/i)
  assert.equal(revived.trace.authority.permissions.external, false)
})

test('Two documents may compete for selection, while a new matching condition alone can amend a record operation', async () => {
  const selection = thread()
  const alternatives = await selection.ask(
    'I need a reusable macro for comparing competing provider invoices and agency invoices. Keep the decision open.',
  )
  assert.match(alternatives.macroDraft.phrase, /Alternatives/i)
  assert.doesNotMatch(alternatives.macroDraft.phrase, /AlignItems/i)
  const audit = thread()
  await audit.ask(
    'Make a reusable macro to compare maintenance reports against service records. Never send anything.',
  )
  const correction = await audit.ask(
    'Flag duplicate serials and inconsistent names too.',
  )
  assert.match(
    correction.macroDraft.phrase,
    /AlignItems.*DuplicateSerials.*InconsistentNames.*DoNotSendAnything/i,
  )
  assert.doesNotMatch(correction.macroDraft.phrase, /Alternatives/i)
})
