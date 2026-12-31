import assert from 'node:assert/strict'
import test from 'node:test'
import { answer } from '../src/mentor.js'

// Functional probes of a local operator-controlled brief. Every input,
// comparison and expected value is visible to implementers.
function conversation() {
  const turns = []
  return async (q) => {
    const t = await answer(q, 'B01-01', turns, false, null, null, 'B01-01')
    assert.equal(t.trace.invocations, 0)
    turns.push(t)
    return t
  }
}
test('A named comparison uses supplied measurements without selecting the winner', async () => {
  const ask = conversation()
  await ask(
    'I would like to get back into printmaking. Ask about my situation.',
  )
  const t = await ask(
    'My budget is $47. Compare a kit for $49.50 with borrowed supplies for $19.',
  )
  assert.deepEqual(
    t.project.paths.map((x) => x[0]),
    ['a kit for $49.50', 'borrowed supplies for $19'],
  )
  assert.match(t.project.paths[0][1], /\$2\.50/)
  assert.match(t.project.paths[1][1], /\$28/)
  assert.equal(t.project.choice, undefined)
  const selected = await ask('I choose option 2.')
  assert.equal(selected.project.choice, 'borrowed supplies for $19')
  const retracted = await ask('I changed my mind.')
  assert.equal(retracted.project.choice, undefined)
  assert.equal(retracted.project.alternatives.length, 0)
  const own = await ask('I choose to watch a demonstration.')
  assert.match(own.output.body, /watch a demonstration/)
  const different = await ask(
    'Compare a tutorial for 25 minutes with a studio for $10.',
  )
  assert.doesNotMatch(different.text, /\$15|15 minutes/)
  assert.equal(different.project.choice, own.project.choice)
})
test('A precise restatement revises one fact. An unclear one stays unresolved across export.', async () => {
  const ask = conversation()
  await ask('Our rehearsals rarely finish on time. Ask me one question.')
  await ask('We meet Tuesday. Only the conductor can stay late.')
  const update = await ask('Actually, we meet Thursday now.')
  assert.match(update.project.notes, /Thursday/)
  assert.doesNotMatch(update.output.body, /Tuesday/)
  assert.match(update.output.body, /conductor/)
  const conflict = await ask('Actually, only guests may remain.')
  assert.ok(conflict.project.pending)
  const saved = await ask('Export the brief.')
  assert.match(saved.output.body, /unresolved/i)
  assert.match(saved.output.body, /guests/)
  const clarified = await ask('Replace conductor with pianist.')
  assert.match(clarified.output.body, /pianist/)
  assert.doesNotMatch(clarified.output.body, /conductor/)
  assert.ok(clarified.project.pending)
  const withdrawn = await ask('Discard amendment.')
  assert.equal(withdrawn.project.pending, undefined)
  assert.doesNotMatch(withdrawn.output.body, /guests|Tuesday/)
  assert.match(withdrawn.output.body, /pianist/)
})
test('The operator can explain an unfamiliar difficulty without selecting a goal first', async () => {
  const ask = conversation()
  const first = await ask('Our new mural fades in sunlight.')
  assert.match(first.project.objective, /mural/)
  const more = await ask('Only natural pigments. What should we consider?')
  assert.match(more.project.notes, /pigments/)
  assert.equal(more.project.choice, undefined)
  assert.match(more.text, /pigments/)
  const notes = await ask('We care about contrast. Show me options.')
  assert.match(notes.project.considerations.join(' '), /contrast/)
  assert.match(notes.project.check, /pigments/)
  assert.equal(notes.project.choice, undefined)
})

test('Rejecting a selected method leaves the wider objective in place', async () => {
  const ask = conversation()
  await ask('I struggle with pacing. Ask about this.')
  await ask('I choose a small pendulum.')
  const stopped = await ask('I don’t want the pendulum anymore.')
  assert.equal(stopped.project.choice, undefined)
  const alternate = await ask('I choose a timer.')
  assert.match(alternate.project.choice, /timer/)
  const reopened = await ask('Drop that option.')
  assert.equal(reopened.project.choice, undefined)
  const file = await ask('Export the brief.')
  assert.match(file.output.body, /pacing/)
  assert.doesNotMatch(file.output.body, /timer/)
})
