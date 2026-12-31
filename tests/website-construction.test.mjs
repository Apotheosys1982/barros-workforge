// Functional checks for intent selection, source binding and the actual
// downloaded script. The author of these checks cannot judge learner transfer.
import assert from 'node:assert/strict'
import test from 'node:test'
import { runInNewContext } from 'node:vm'
import { answer } from '../src/mentor.js'
import { browserConstruction } from '../src/conversation.js'

test('A website goal outranks incidental vocabulary in unrelated readings', async () => {
  for (const [lesson, route, question] of [
    [
      'WF-M01',
      'chat',
      'Teach me how to build a website with HTML CSS and JavaScript',
    ],
    ['B01-01', 'B01-01', 'How do I make a web page using HTML, JS and CSS?'],
    [
      'WF-M01',
      'WF-M01',
      'Show a beginner how to create a small site with HTML and CSS.',
    ],
    [
      'B06-01',
      'chat',
      'How can I get a coding assistant to develop my first website?',
    ],
    [
      'B01-01',
      'chat',
      'I want to make a website using HTML, JavaScript, and CSS.',
    ],
  ]) {
    const response = await answer(
      question,
      lesson,
      [],
      false,
      null,
      null,
      route,
    )
    assert.equal(response.trace.invocations, 0)
    assert.equal(response.id, 'B03-01')
    assert.equal(response.output?.name, 'index.html')
    assert.match(response.text, /HTML.*CSS.*JavaScript/s)
    assert.match(response.text, /coding assistant/i)
    assert.match(response.text, /open.*browser/i)
    assert.match(response.text, /keyboard/i)
    assert.match(response.text, /B06-01/)
    assert.match(response.text, /B11-01/)
    assert.doesNotMatch(
      response.text,
      /friday report|phone.s menu|counter\.html/i,
    )
  }
})

test('A website question preserves other intents and authorization boundaries', async () => {
  for (const q of [
    'What do HTML, CSS and JavaScript each do?',
    'How can I find a word on a web page?',
    'How do I build an HTML dashboard for orders?',
    'Can you make a site with no JavaScript? Ask me questions first.',
    'How can I publish a website?',
  ])
    assert.equal(browserConstruction(q), undefined, q)
  const unsupported = await answer(
    'Build a website and publish it now.',
    'B01-01',
    [],
    false,
    null,
    null,
    'chat',
  )
  assert.equal(unsupported.output, undefined)
  assert.doesNotMatch(unsupported.text, /I (?:have )?published/i)
})

test('Download works offline and the disclosure state follows both clicks', async () => {
  const reply = await answer(
    'How can we create a landing page?',
    'B01-01',
    [],
    false,
    null,
    null,
    'chat',
  )
  const html = reply.output.body
  assert.doesNotMatch(html, /<script[^>]+src=|<link |https?:\/\/|\bfetch\(/i)
  const id = html.match(/aria-controls="([^"]+)"/)[1]
  assert.ok(html.includes('id="' + id + '" hidden'))
  const panel = { hidden: true }
  const attrs = {}
  let click
  const button = {
    addEventListener(name, listener) {
      assert.equal(name, 'click')
      click = listener
    },
    setAttribute(name, value) {
      attrs[name] = value
    },
  }
  const document = {
    querySelector: (q) => (q === 'button' ? button : null),
    getElementById: (key) => (key === id ? panel : null),
  }
  runInNewContext(
    html.match(/<script>([\s\S]+?)<\/script>/)[1],
    { document },
    { timeout: 1000 },
  )
  for (const open of [true, false]) {
    click()
    assert.equal(panel.hidden, !open)
    assert.equal(attrs['aria-expanded'], String(open))
  }
})

test('Asking how to construct a website pauses a different project without mixing the example into it', async () => {
  for (const route of ['chat', 'B01-01']) {
    const history = []
    const ask = async (q) => {
      const turn = await answer(q, 'B01-01', history, false, null, null, route)
      history.push(turn)
      return turn
    }
    await ask(
      'I want to write a beginner guide explaining technology to my team. Ask me one question.',
    )
    const changed = await ask(
      'Actually, my readers are phone users, not my team.',
    )
    assert.ok(changed.project)
    const site = await ask(
      'How do I start building a website with HTML, CSS and JavaScript?',
    )
    assert.equal(site.id, 'B03-01')
    assert.equal(site.output.name, 'index.html')
    assert.deepEqual(site.project, { ...changed.project, paused: true })
    assert.doesNotMatch(site.output.body, /phone users|my team/)
  }
})
