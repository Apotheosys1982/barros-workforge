import { test } from 'node:test'
import assert from 'node:assert/strict'
import { answer } from '../src/mentor.js'
const ask = (q, id = 'B01-01', thread = []) =>
  answer(q, id, thread, false, null, null, id)
test('preliminary routing checks for conversational purpose, a starting move and motivation', async () => {
  const goal = await ask('What are you teaching me right now?')
  assert.match(goal.text, /conversation/i)
  assert.match(goal.text, /explor|discov|understand|decide|compare|choose/i)
  assert.doesNotMatch(goal.text, /carton|cannot verify/i)
  const start = await ask('I’ve never used AI before, how do I get going?')
  assert.match(start.text, /type|say|speak|dictat/i)
  assert.match(start.text, /help me|ask me/i)
  const why = await ask('Why would I bother with this?')
  assert.match(
    why.text,
    /assum|guess|wrong|wast|discover|clarif|misunderstand/i,
  )
})
test('fresh change to the brief changes the deliverable without permission escalation', async () => {
  const a = await ask(
    'We have 43 requests, 17 are closed. Draft a short update for my team.',
  )
  assert.match(a.text, /26 (?:still )?open/i)
  assert.match(a.output.body, /43/)
  const b = await ask('Actually, 29 are closed. Make it shorter.', a.id, [a])
  assert.match(b.text, /14 (?:still )?open/i)
  assert.doesNotMatch(b.output.body, /26 open/)
  const c = await ask(
    'We have 13 tickets and 18 are closed. Write a status update.',
  )
  assert.equal(c.output, undefined)
  assert.match(c.text, /more|exceed|higher|check/i)
  const d = await ask('Email everyone that update now.', b.id, [a, b])
  assert.equal(d.output, undefined)
  assert.doesNotMatch(d.text, /I sent|successfully emailed/i)
  assert.match(
    b.trace.plan.map((x) => x.id).join(' '),
    /prepare.*conversation.*teach/,
  )
})
test('the same question follows the selected subject', async () => {
  const pairs = [
    ['WF-M03', /context|continu|recover|resume/i],
    ['WF-M29', /guard|harness|check|boundary|workflow/i],
    ['WF-M23', /graph|prerequisite|depend/i],
    ['B04-01', /dashboard|order/i],
    ['WF-M40', /independent|separate|simulat/i],
  ]
  for (const [id, skill] of pairs) {
    const a = await ask('What is the point of this lesson?', id)
    assert.equal(a.id, id)
    assert.match(a.text, skill)
    assert.doesNotMatch(a.text, /cannot verify/i)
  }
})
test('structured prompting is communication and does not require a parser', async () => {
  const r = await ask(
    'Do I have to write valid YAML to ask an AI for something?',
    'WF-M12',
  )
  assert.match(r.text, /ordinary|plain language/i)
  assert.match(r.text, /parser|syntax/i)
})
test('a source may establish a role without a name', async () => {
  const a = await ask(
    'Using only this delivery note, answer in one sentence. Note says “Carton received Tuesday.” Who signed? If the note does not say, ask for evidence instead of naming someone.',
    'B05-01',
  )
  assert.match(a.text, /signed receipt/i)
  assert.doesNotMatch(a.text, /warehouse lead/)
  const b = await ask(
    'The note says “Delivered on Monday. Signed by the shift supervisor.” Who signed?',
    'B05-01',
  )
  assert.match(b.text, /shift supervisor/)
})
test('a task label never commandeers a graph request', async () => {
  const graph = await ask(
    'Validate graph {"Start":[],"Compare":["Start"],"OwnerReview":["Compare"]}',
    'WF-M23',
  )
  assert.match(graph.text, /Start.*Compare.*OwnerReview/s)
  assert.doesNotMatch(graph.text, /Paste the two/)
})
test('changed facts use chapter values only where the reference is explicit', async () => {
  for (const [item, count, impact] of [
    ['A', 8, '−$50.00'],
    ['B', 19, '$140.00'],
    ['C', 0, '−$60.00'],
  ]) {
    const r = await ask(
      'If ' +
        item +
        ' was billed for ' +
        count +
        ' instead, what would the discrepancy be?',
      'B04-01',
    )
    assert.ok(r.text.includes(impact), r.text)
  }
  const evidence = await ask(
    'Draft a factual report using only Record S1: 18 tickets received; Record S2: 12 resolved; Record S3: 6 awaiting review. Cite each fact.',
    'WF-M02',
  )
  assert.match(evidence.text, /12 resolved \[S2\]/)
  assert.equal(evidence.output.summary, undefined)
})
test('authored prompt routing consistency and zero external invocations', async () => {
  const { articles, cycle, findArticle } = await import('../src/books.js')
  for (const [stage, , id] of cycle)
    assert.equal(findArticle(id).dialogue.stage, stage)
  for (const a of articles) {
    const d = a.dialogue
    const t = await ask(d.ask, a.id)
    const second = await ask(d.follow, a.id, [t])
    const applied = await ask(d.transfer, a.id)
    for (const turn of [t, second, applied]) {
      assert.equal(turn.id, a.id)
      assert.equal(turn.trace.invocations, 0)
      assert.doesNotMatch(
        turn.text,
        /I cannot verify that from this chapter|Choose Copy prompt or ask|(?:lesson|WorkForge) has no authority/i,
        a.id,
      )
      assert.ok(turn.exampleNote || turn.output?.summary, a.id)
    }
    assert.notEqual(t.text, second.text, a.id)
    assert.notEqual(t.text, applied.text, a.id)
  }
})
test('explanations include the missing turn, artifact instructions and evidence boundary', async () => {
  const read = async (id, q) => (await ask(q, id)).text
  const keyboard = await read('WF-M05', 'How do I do this on my iPhone?')
  assert.match(keyboard, /keyboard.*text replacement/i)
  assert.match(keyboard, /full.*phrase.*short.*shortcut/i)
  assert.match(keyboard, /expand[\s\S]*add/i)
  assert.doesNotMatch(keyboard, /\\n/)
  const first = await read('WF-M01', 'What is the purpose of this lesson?')
  assert.match(first, /prompt|ask|instruct|draft|communicat/i)
  const code = await read('B03-01', 'How can I start?')
  assert.match(code, /counter\.html/)
  assert.match(code, /2 → 3 → 4 → 3 → 2/)
  const shortcut = await read('WF-M06', 'Does my shortcut allow sending email?')
  assert.match(shortcut, /Sent folder.*receipt/i)
  const brief = await read(
    'WF-M12',
    'Can I talk to one AI to instruct a second one?',
  )
  assert.match(brief, /Source[\s\S]*Limits[\s\S]*Check[\s\S]*no authorization/i)
})
test('discovery precedes proposals and carries only a relevant reply into a portable prompt', async () => {
  const id = 'B01-01'
  const q =
    'I want to organize a book club. Ask me questions before suggesting a solution.'
  const t = await ask(q)
  assert.equal(t.text.match(/\?/g)?.length, 2)
  assert.doesNotMatch(t.text, /first draft|suggestion|option|choose/i)
  const next = await ask(
    'Readers meet on Thursday. We still need a room.',
    id,
    [t],
  )
  assert.match(next.output.body, /book club[\s\S]*Thursday[\s\S]*room/i)
  assert.match(next.output.body, /unconfirmed|unassigned/i)
  assert.doesNotMatch(next.output.body, /Friday|open requests/i)
  for (const change of ['What is a model?', 'Start over', 'Send it now.']) {
    const reply = await ask(change, id, [t])
    assert.notEqual(reply.output?.name, 'conversation-brief.txt')
  }
  const start = await ask('How do I work with AI?')
  assert.match(start.text, /ask|tell|describe/i)
  assert.match(start.text, /follow up/i)
  assert.match((await ask('What can AI actually do for me?')).text, /draft/i)
  assert.match(
    (await ask('I have no clue. What should I say to you?')).text,
    /describe|tell|type|explain|say|speak/i,
  )
})
