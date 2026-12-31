import test from 'node:test'
import assert from 'node:assert/strict'
import { answer } from '../src/mentor.js'
import { moduleContext } from '../src/module-guide.js'
import { projectionFor, validateGuide } from '../src/request-review.js'
import { comparisonDraft } from '../src/work-recovery.js'
import { sessionArtifact } from '../src/working-session.js'
import { active, archive, transcriptOnly, decode } from '../src/threads.js'
import { portableThread } from '../src/portable-thread.js'
import { buildKnowledge } from '../knowledge.mjs'
import modules from '../curriculum/modules.json' with { type: 'json' }
import pkg from '../package.json' with { type: 'json' }
const ask = (q, h = [], id = 'WF-M04', scope = 'test') =>
  answer(q, id, h, false, null, null, id, '', null, {
    module: moduleContext(id),
    threadId: scope,
  })

test('Correct one field without inheriting a prior example or dropping the recurring work', async () => {
  for (const [job, anchor] of [
    ['summarize library acquisition notes', 'acquisition'],
    ['match trial lists with enrollment records', 'enrollment'],
    ['draft trail announcements', 'announcements'],
  ]) {
    const start = await ask(
      'I regularly ' +
        job +
        '. Create a reusable macro that works on my iPhone. Keep uncertain dates out.',
    )
    const edit = await ask(
      'I actually use Gboard on Android, not iPhone. Show both fields.',
      [start],
    )
    assert.equal(edit.activeRequest.task, job)
    assert.equal(edit.activeRequest.keyboard, 'Gboard')
    assert.equal(edit.macroDraft.phrase, start.macroDraft.phrase)
    assert.ok(edit.macroDraft.phrase.toLowerCase().includes(anchor))
    assert.match(edit.macroDraft.phrase, /uncertaindates/i)
    assert.doesNotMatch(
      edit.text +
        edit.handoff +
        JSON.stringify(projectionFor(edit.activeRequest)),
      /iphone|ios\b/i,
    )
    assert.equal(
      validateGuide(
        edit.activeRequest,
        'Try the keyboard settings to get started.',
      ),
      false,
    )
    assert.equal(
      validateGuide(
        edit.activeRequest,
        edit.text.replace(edit.macroDraft.phrase, ''),
      ),
      false,
    )
    const change = await ask('Use SwiftKey instead.', [start, edit])
    assert.match(change.text, /SwiftKey/)
    assert.doesNotMatch(change.text + change.handoff, /gboard|iphone/i)
    const other = await ask('How do I build a website using HTML?', [
      start,
      edit,
      change,
    ])
    assert.doesNotMatch(other.text, /swiftkey|gboard|shortcut/i)
    assert.equal(other.activeRequest, undefined)
  }
})

test('Keep statements distinct from corrections and requests for a new goal', async () => {
  const h = []
  for (const q of [
    'I regularly write tour announcements. Make me a macro.',
    'It is for students.',
    'Actually make it for teachers.',
  ])
    h.push(await ask(q, h))
  assert.equal(h[2].activeRequest.task, 'write tour announcements')
  assert.match(h[2].macroDraft.phrase, /teachers/i)
  assert.doesNotMatch(h[2].text + h[2].handoff, /students/i)
  const switched = await ask(
    'New topic. Create a macro to extract volcano names from field reports.',
    h,
  )
  assert.doesNotMatch(
    switched.text + switched.handoff,
    /teachers|tour announcements/i,
  )
})

test('A comparison order reopens as editable context without inferred selection or authority', async () => {
  const q =
    'Keep data offline. Compare a notebook, a spreadsheet and a standalone HTML file. Do not choose for me.'
  const original = await ask(q)
  const draft = sessionArtifact([original], 'work-order')
  assert.ok(draft)
  const fresh = await ask(comparisonDraft(draft.body))
  assert.deepEqual(fresh.activeRequest.options, original.activeRequest.options)
  assert.ok(!fresh.activeRequest.choice)
  assert.match(fresh.project.notes, /offline/i)
  const labels = original.activeRequest.options
  assert.ok(labels.every((x) => portableThread([original], 'test').includes(x)))
  for (const l of labels)
    assert.equal(
      validateGuide(
        original.activeRequest,
        labels.filter((x) => x !== l).join(' '),
      ),
      false,
    )
  assert.throws(() =>
    comparisonDraft(
      draft.body.replace('No approach recorded.', 'Selected approach'),
    ),
  )
  assert.throws(() =>
    comparisonDraft(
      draft.body.replace('Requested comparison', 'Skipped comparison'),
    ),
  )
})

test('A historical reader can inspect text without resuming or authorizing anything', async () => {
  const key = 'WF-M04',
    s = active(key).current
  const a = await ask(
    'I regularly summarize field notes. Create a reusable macro for Android.',
    [],
    key,
    s.id,
  )
  s.turns.push({ ...a, time: new Date().toISOString(), model: 'model-off' })
  const file = await archive(key)
  assert.equal(
    (await decode(key, file)).current.turns[0].macroDraft.phrase,
    a.macroDraft.phrase,
  )
  assert.match(await transcriptOnly(key, file), /field notes/i)
  await assert.rejects(() => transcriptOnly('WF-M05', file))
  await assert.rejects(() =>
    transcriptOnly(key, file.replace('notes', 'fiction')),
  )
})

test('The agent-readable delivery guide retains executable local steps and alternative hosting explanations', () => {
  const text = buildKnowledge({ modules, version: pkg.version }).get(
    'okf/modules/B11-01.md',
  )
  for (const word of ['Caddy', 'localhost', 'GitHub', 'Vercel', 'VPS'])
    assert.ok(text.includes(word))
})
