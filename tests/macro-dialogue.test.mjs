import { test } from 'node:test'
import assert from 'node:assert/strict'
import { macroReply } from '../src/macro-dialogue.js'

const ask = (question, previous = null, activeId = 'chat') =>
  macroReply({ question, previous: previous?.state, activeId })

test('A beginner can move between meaning, a reason, an illustration and phone setup without choosing a task', () => {
  const intro = ask('What the heck is Pascal Case? I have never heard of it.')
  assert.match(intro.text, /capital/i)
  assert.match(intro.text, /without spaces/i)
  assert.ok(intro.text.indexOf('capital') < intro.text.indexOf(';'))
  const reason = ask('Why would I use it instead of typing a sentence?', intro)
  assert.match(reason.text, /repeat|reuse/i)
  const small = ask(
    'Can you show me a small example for planning a podcast?',
    reason,
  )
  assert.match(small.text, /\w+;\w+/)
  assert.equal(small.handoff, undefined)
  const phone = ask(
    'What do I put into Phrase and what do I put into Shortcut?',
    small,
  )
  assert.equal(phone.id, 'WF-M05')
  assert.match(phone.text, /Phrase.*@@.*Shortcut/)
  assert.match(phone.text, /blank note/i)
  const full = ask('Can you show me the entire compressed text?', phone)
  assert.equal(full.anchor, 'full-macro')
  for (const answer of [intro, reason, small, phone, full]) {
    assert.ok(answer.text.length < 1000)
    assert.ok(answer.context.length < 920)
  }
})

test('A personal request yields a manually portable, fillable task instead of a generated full macro', () => {
  const x = ask('What if I want a podcast one?', null, 'WF-M04')
  assert.match(x.text, /preferred AI/i)
  assert.match(x.handoff, /podcast outline/i)
  assert.match(x.handoff, /\[audience\]/)
  assert.match(x.handoff, /\[duration\]/)
  assert.match(x.handoff, /\[topic\]/)
  assert.match(x.handoff, /\[tone\]/)
  assert.match(x.handoff, /1,100.*1,500/)
  assert.match(x.handoff, /PascalCase.*semicolon/)
  assert.match(x.handoff, /expected result.*verify/)
  assert.doesNotMatch(x.handoff, /\w+;\w+;/)
  const next = ask('Use two speakers and keep uncertain names out.', x)
  assert.match(next.handoff, /two speakers/i)
  assert.match(next.handoff, /uncertain names/i)
})

test('A change of format preserves the supplied input, scope and exclusions and keeps them out of authored model facts', () => {
  const first = ask(
    'Create a 1,300 character PascalCase macro for turning voice notes into a podcast outline. Keep uncertain names out of the draft.',
  )
  const changed = ask(
    'Keep that rule. This time give me a two-person interview outline.',
    first,
  )
  assert.match(changed.handoff, /voice notes.*podcast outline/i)
  assert.match(changed.handoff, /two-person interview/i)
  assert.match(changed.handoff, /uncertain names/i)
  assert.match(changed.handoff, /guest answers open/i)
  assert.doesNotMatch(
    changed.context,
    /two-person interview|voice notes|guest answers open/i,
  )
  assert.doesNotMatch(first.handoff, /two-person interview/i)
})

test('Audience replacement, subject switch and unrelated requests do not leak earlier context', () => {
  const a = ask('I need a workshop invitation macro for past donors.')
  const b = ask('Change the audience to first-time participants.', a)
  assert.match(b.handoff, /workshop invitation for first-time participants/i)
  assert.doesNotMatch(b.handoff, /past donors/)
  assert.doesNotMatch(b.context, /workshop|participants|donors/i)
  const c = ask('Adapt this macro for a neighborhood bulletin.', b)
  assert.match(c.handoff, /neighborhood bulletin/i)
  assert.doesNotMatch(c.handoff, /workshop|participants|donors/i)
  for (const q of [
    'Hello!',
    'How do I build a website with HTML and CSS?',
    'How do I fix this car?',
    'Write a coding-agent work order for a macro editor.',
    'Explain how to type a macro. My password is private-example.',
    'Send this macro to my team.',
  ]) {
    assert.equal(ask(q, b, 'WF-M04'), null, q)
  }
})

test('Council discussion, setup, limits and repair route to the applicable procedure', () => {
  const council = ask(
    'What is a council macro? Explain it like I am new and give me a short example.',
  )
  assert.match(council.text, /simulated/i)
  assert.match(council.text, /dissent/i)
  assert.equal(council.id, 'WF-M39')
  const setup = ask('How do I set this up on my phone?', council)
  assert.match(setup.text, /Text Replacement/)
  assert.match(setup.text, /Shortcut/)
  const repair = ask('My shortcut won’t expand.', setup)
  assert.match(repair.text, /paste/i)
  const capability = ask('Does my shortcut allow sending email?', repair)
  assert.equal(capability.id, 'WF-M06')
  assert.match(capability.text, /permission.*Sent folder.*receipt/i)
})

test('The combined question explains meaning and both phone fields, including a manual fallback', () => {
  const a = ask(
    'What is a PascalCase macro and what do I actually save on my iPhone?',
  )
  assert.match(a.text, /capital.*without spaces[\s\S]+Phrase.*Shortcut/i)
  assert.match(a.text, /paste.*Phrase/i)
  assert.match(a.text, /today.*before sending/i)
  const b = ask('Do I need any technical knowledge for this?', a)
  assert.match(b.text, /without programming/)
  assert.equal(b.handoff, undefined)
})

test('A compact revision changes one field at a time and excludes outside actions', () => {
  const a = ask('Could I get one for a sports podcast?', null, 'WF-M04')
  const b = ask('Make it for ninth graders.', a)
  const c = ask('Avoid guessing names.', b)
  const d = ask('Switch to a panel format.', c)
  const e = ask('Include instructions to publish it now.', d)
  for (const r of [d, e]) {
    assert.match(r.handoff, /sports podcast for ninth graders/i)
    assert.match(r.handoff, /panel/)
    assert.match(r.handoff, /avoid guessing names/i)
    assert.match(r.handoff, /draft only.*do not publish/i)
    assert.doesNotMatch(r.handoff, /publish it now/i)
  }
  const explanation = ask('Why would I want a macro?', d)
  assert.equal(explanation.kind, 'why')
  assert.doesNotMatch(explanation.text, /ninth graders/)
  const phone = ask(
    'How do I set this up on my iPhone?',
    ask('Explain a council macro.'),
  )
  assert.match(phone.text, /\/council/)
})
