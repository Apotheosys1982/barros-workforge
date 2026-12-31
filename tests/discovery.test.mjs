import { test } from 'node:test'
import assert from 'node:assert/strict'
import { answer } from '../src/mentor.js'
import { sessionView } from '../src/working-session.js'
import { chatTitle } from '../src/threads.js'

function visitor(route) {
  const turns = []
  return {
    turns,
    async ask(question) {
      const reply = await answer(question, 'WF-M01', turns, false, null, null, route, '', null, {
        threadId: 'guest',
      })
      turns.push(reply)
      return reply
    },
  }
}

for (const route of ['chat', 'coordinator']) {
  test(
    route + ' · a first conversation teaches a usable starting point without assigning a project',
    async () => {
      const { turns, ask } = visitor(route)
      const opening = await ask('I’ve never used AI. Where do I begin?')
      assert.match(opening.text, /ask|type|describe|say|speak|dictate/i)
      assert.doesNotMatch(opening.text, /accessibility tree|browser audit|viewport|breakpoint/i)
      const demo = await ask('Show me a short example.')
      assert.match(demo.text, /fictional|illustration|synthetic|sample/i)
      assert.ok(demo.trace.semantic.practicePrompt)
      const check = await ask('How do I check the answer?')
      assert.match(check.text, /original|evidence|source|compare/i)
      assert.ok(turns.every((t) => t.readOnly && !t.project))
      assert.equal(sessionView(turns), null)
      assert.match(chatTitle({ turns }), /begin|never/i)
    },
  )
  test(
    route + ' · an example can use context without becoming a requirement of the next deliverable',
    async () => {
      const { turns, ask } = visitor(route)
      const opening = await ask('I run a camera shop. How could AI help me?')
      assert.match(opening.text, /camera shop/i)
      const demo = await ask('Can you show me an example?')
      assert.match(demo.trace.semantic.practicePrompt, /camera shop/i)
      assert.equal(sessionView(turns), null)
      const project = await ask('I need a monthly inventory report from counts.csv. No cloud services.')
      assert.match(project.text, /counts\.csv/i)
      assert.match(project.text, /monthly/i)
      assert.match(project.text, /no cloud|offline/i)
      assert.doesNotMatch(project.text, /camera shop/i)
      assert.match(sessionView(turns).objective, /inventory report/i)
      const other = await visitor(route).ask('What is WorkForge and how do I use it?')
      assert.match(other.text, /WorkForge/i)
      assert.doesNotMatch(other.text, /camera shop|counts\.csv/i)
    },
  )
}

test('a new purpose takes precedence over the prior example in a reusable prompt', async () => {
  const { turns, ask } = visitor('chat')
  await ask('How could I use AI in my work?')
  const sample = await ask('Show me an example.')
  const same = await ask('Write me the prompt.')
  assert.equal(same.trace.semantic.practicePrompt, sample.trace.semantic.practicePrompt)
  const fresh = await ask('Write a prompt to help me make a hiring plan.')
  assert.match(fresh.trace.semantic.practicePrompt, /hiring plan/i)
  assert.doesNotMatch(fresh.text, /printing|Thursday|sample designs/i)
  assert.equal(sessionView(turns), null)
})
