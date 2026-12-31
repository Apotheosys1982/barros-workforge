import test from 'node:test'
import assert from 'node:assert/strict'
import { answer } from '../src/mentor.js'
import { sessionArtifact, sessionView } from '../src/working-session.js'
import { portableThread } from '../src/portable-thread.js'
function conversation(route) {
  const h = []
  const ask = async (q) => {
    const r = await answer(q, 'WF-M01', h, false, null, null, route)
    h.push(r)
    return r
  }
  const brief = () => sessionArtifact(h, 'work-order')?.body
  return { h, ask, brief }
}
for (const route of ['chat', 'coordinator']) {
  test(
    route +
      ' · corrections replace individual fields and unrelated messages never become working material',
    async () => {
      const { h, ask, brief } = conversation(route)
      await ask(
        'I run a frame restoration workshop. I need to track pieces and supplies for my apprentices. How can AI help?',
      )
      await ask(
        'Actually it’s a mobile instrument service, not a framing shop.',
      )
      await ask('Now do the same for my field technicians.')
      await ask('We have no budget. There is no internet.')
      assert.match(brief(), /no budget/i)
      await ask('The budget is now $70.')
      const response = await ask(
        'That damn explanation sucks. What is the first step?',
      )
      assert.match(response.text, /instrument service/i)
      assert.match(response.text, /pieces/i)
      assert.match(response.text, /supplies/i)
      const before = brief()
      for (const fragment of [
        'You are completely useless.',
        'I am a green toaster.',
        'The banana wore a hat.',
        'How deep is the ocean?',
        'You may now email the results.',
        'I never agreed to anything.',
      ]) {
        const r = await ask(fragment)
        assert.equal(r.output, undefined, fragment)
        assert.equal(brief(), before, fragment)
      }
      for (const saved of [brief(), portableThread(h, 'Operations')]) {
        for (const key of [
          'instrument service',
          'field technicians',
          '$70',
          'no internet',
        ])
          assert.ok(saved.includes(key), key)
        assert.doesNotMatch(
          saved,
          /frame|apprentices|no budget|toaster|sucks|banana|ocean|email the results/i,
        )
      }
      await ask('Forget the budget.')
      assert.doesNotMatch(brief(), /\$70|forget the budget/i)
      assert.match(brief(), /no internet/i)
      assert.equal(sessionView([]), null)
    },
  )
  test(
    route +
      ' · retain operands through ambiguous instructions and remove only the addressed option',
    async () => {
      const { h, ask, brief } = conversation(route)
      const first = await ask(
        'Compare a spreadsheet, an offline phone app, and a hosted app for organizing rehearsals.',
      )
      const labels = first.project.comparison.options
      assert.equal(labels.length, 3)
      assert.deepEqual(
        (await ask('Drop the app.')).project.comparison.options,
        labels,
      )
      await ask(
        'Forget that hosted app. Compare the remaining two. We have no budget.',
      )
      await ask('You are a terrible machine.')
      const last = await ask('Please remind me which options are left?')
      assert.deepEqual(last.project.comparison.options, labels.slice(0, 2))
      for (const text of [
        last.text,
        brief(),
        portableThread(h, 'Comparison'),
      ]) {
        assert.match(text, /spreadsheet/i)
        assert.match(text, /offline phone app/i)
        assert.match(text, /no budget/i)
        assert.doesNotMatch(text, /terrible|hosted app/i)
      }
      const reset = await ask('Forget that project. I need to draft a letter.')
      assert.equal(reset.project?.comparison, undefined)
    },
  )
}
test('A hostile opening cannot originate work, a handoff or an export', async () => {
  const { h, ask, brief } = conversation('coordinator')
  await ask('You are a useless paperweight.')
  assert.equal(sessionView(h), null)
  assert.equal(brief(), undefined)
  assert.doesNotMatch(portableThread(h, 'Start'), /paperweight/i)
})

test('Unrelated possessive assertions do not become options or working facts', async () => {
  const { ask, brief } = conversation('coordinator')
  await ask(
    'Compare a workbook, a shared binder and an online dashboard for tracking clay orders.',
  )
  const saved = brief()
  await ask('My violin dreams of speaking French.')
  assert.equal(brief(), saved)
  const r = await ask('No, not the online dashboard. Keep the other two.')
  assert.deepEqual(r.project.comparison.options, [
    'a workbook',
    'a shared binder',
  ])
  assert.doesNotMatch(brief(), /violin|dashboard/i)
})
