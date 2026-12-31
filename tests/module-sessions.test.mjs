// Functional scope and regressions. Evaluator-chosen cases and learner
// observation remain separate from these engineering checks.
import test from 'node:test'
import assert from 'node:assert/strict'
import { answer } from '../src/mentor.js'
import { active, archive, decode, roll } from '../src/threads.js'
import { articles } from '../src/books.js'
import { moduleContext, searchModules, levels } from '../src/module-guide.js'
import { portableThread } from '../src/portable-thread.js'
const ask = (id, q, history = [], threadId = 'session') =>
  answer(q, id, history, false, null, null, id, '', null, {
    module: moduleContext(id),
    threadId,
  })
test('Reader identities have unique chat destinations and searchable aliases', () => {
  const catalogue = searchModules()
  assert.deepEqual(
    catalogue.map((m) => m.readingId).sort(),
    articles.map((a) => a.id).sort(),
  )
  assert.equal(new Set(catalogue.map((m) => m.id)).size, catalogue.length)
  assert.deepEqual([...new Set(catalogue.map((m) => m.level))], levels)
  for (const m of catalogue) assert.equal(searchModules(m.id)[0]?.id, m.id)
  for (const [skill, id] of [
    ['Macro prompting', 'WF-M04'],
    ['How do I set up a council?', 'WF-M31'],
    ['agent handoff', 'WF-M14'],
  ]) {
    assert.equal(searchModules(skill)[0]?.id, id)
  }
})
test('A revised audience replaces the old one in the copyable macro and survives an archive cycle', async () => {
  const id = 'WF-M04'
  const session = active(id).current
  for (const q of [
    'I need a workshop invitation macro for past donors.',
    'Change the audience to first-time participants.',
  ]) {
    const t = await ask(id, q, session.turns, session.id)
    session.turns.push({
      ...t,
      time: new Date().toISOString(),
      model: 'model-off',
    })
  }
  const latest = session.turns.at(-1)
  assert.match(latest.handoff, /PascalCase.*workshop invitation/i)
  assert.match(latest.handoff, /(?:trigger|shortcut)/i)
  assert.match(latest.handoff, /\[.*\]/)
  assert.match(
    latest.handoff,
    /workshop invitation for first-time participants/i,
  )
  assert.doesNotMatch(latest.handoff, /past donors/)
  assert.match(latest.handoff, /do not publish/i)
  session.draft = 'Keep the tone light'
  roll(id)
  const fresh = active(id).current
  assert.notEqual(session.id, fresh.id)
  const isolated = await ask(id, 'How can I start?', session.turns, fresh.id)
  assert.doesNotMatch(
    portableThread([isolated], id),
    /donors|participants|Keep the tone/,
  )
  const restored = await decode(id, await archive(id))
  assert.equal(restored.saved[0].turns.at(-1).handoff, latest.handoff)
  assert.equal(restored.saved[0].draft, session.draft)
  assert.equal(restored.saved[0].turns.at(-1).text, latest.text)
})
test('A simulated panel retains its decision and incorporates a late constraint', async () => {
  const first = await ask(
    'WF-M31',
    'Help me set up a council for choosing a rehearsal space.',
  )
  const second = await ask(
    'WF-M31',
    'Now the venue must allow quiet hours. Revise it.',
    [first],
  )
  assert.match(second.text, /rehearsal space/i)
  assert.match(second.text, /quiet hours/i)
  assert.match(second.text, /dissent/i)
  assert.match(second.text, /simulat/i)
  assert.doesNotMatch(second.text, /we contacted|independent reviewers agreed/i)
})
test('A change of subject overrides an existing module, including when the library has no match', async () => {
  const first = await ask('WF-M04', 'What am I learning?')
  const change = await ask(
    'WF-M04',
    'How do I build a website with HTML CSS and JavaScript?',
    [first],
  )
  assert.match(change.text, /index\.html/i)
  const outside = await ask(
    'WF-M04',
    'How could I choose colors for a mosaic of a forest?',
    [first, change],
  )
  assert.doesNotMatch(outside.text, /keyboard|macro|replacement/i)
  assert.match(outside.text, /built-in guide|outside the library/i)
})
test('Hierarchical instructions in ordinary chat do not require parsing', async () => {
  const answer = await ask('WF-M12', 'Do I need a YAML parser for this?')
  assert.match(answer.text, /chat/i)
  assert.match(answer.text, /Markdown/i)
})
test('Device transcript is readable as history but cannot become a new model response, permission or handoff', async () => {
  const id = 'WF-M31'
  const session = active(id).current
  const t = await ask(id, 'How do I begin?', [], session.id)
  t.trace.acceptedInterpretation = true
  t.trace.authority.replace = true
  session.turns.push({
    ...t,
    time: new Date().toISOString(),
    model: 'local',
    generated: 'Synthetic saved text',
  })
  const data = await archive(id)
  const saved = (await decode(id, data, true)).current.turns[0]
  assert.equal(saved.archivedText, 'Synthetic saved text')
  assert.equal(saved.generated, undefined)
  assert.doesNotMatch(portableThread([saved], id), /Synthetic saved text/)
  assert.equal(
    (await decode(id, data)).current.turns[0].archivedText,
    undefined,
  )
})
