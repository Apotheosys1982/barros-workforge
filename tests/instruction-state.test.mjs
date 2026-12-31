import { test } from 'node:test'
import assert from 'node:assert/strict'
import { answer } from '../src/mentor.js'
import { moduleContext } from '../src/module-guide.js'
import { portableThread } from '../src/portable-thread.js'
import catalogue from '../curriculum/modules.json' with { type: 'json' }
function session(id, route = id) {
  const turns = []
  return {
    turns,
    ask: async (q, key = 'local') => {
      const result = await answer(
        q,
        id,
        turns,
        false,
        null,
        null,
        route,
        '',
        null,
        { module: route === id ? moduleContext(id) : null, threadId: key },
      )
      turns.push(result)
      return result
    },
  }
}
test('Every reader carries a supplied project, audience change, format and scope through an actual handoff', async () => {
  for (const { id } of catalogue) {
    const { ask, turns } = session(id)
    const first = await ask(
      'Write a prompt for my preferred assistant. Project: Driftwood. Audience: volunteer bakers. Format: bullet list. Draft only.',
    )
    assert.match(first.handoff || '', /volunteer bakers/i, id)
    const next = await ask(
      'Replace volunteer bakers with new coaches. Revise the prompt and leave only missing facts blank.',
    )
    assert.equal(next.activeRequest?.topic, 'instruction', id)
    for (const v of [next.handoff, portableThread(turns, id)]) {
      for (const value of [
        'Driftwood',
        'new coaches',
        'bullet list',
        'Draft only',
      ])
        assert.ok(v.includes(value), id + ' missing ' + value)
      assert.doesNotMatch(v, /volunteer bakers/i, id)
    }
    assert.ok(next.blankTemplate?.includes('['), id)
    assert.doesNotMatch(next.blankTemplate, /Driftwood|bakers|coaches/, id)
    assert.match(turns[0].handoff, /volunteer bakers/i)
  }
})
test('A later removal, a blank template and an isolated conversation do not revive replaced text', async () => {
  const { ask } = session('B04-01')
  await ask(
    'Prepare a prompt for another AI. The project is Bloom. My audience is a night shift. Use Markdown.',
  )
  const change = await ask(
    'The audience is now daytime supervisors. Remove the project name.',
  )
  assert.match(change.handoff, /daytime supervisors/)
  assert.match(change.handoff, /Markdown/)
  assert.doesNotMatch(change.handoff, /night shift|Bloom/i)
  const blank = await ask('Give me a blank template without any of my details.')
  assert.doesNotMatch(blank.handoff, /supervisors|Bloom|night shift/i)
  const unrelated = await ask(
    'Give me a prompt for my preferred AI. Project: Juniper.',
    'other',
  )
  assert.doesNotMatch(unrelated.handoff, /supervisors|Bloom|night shift/i)
})
test('A changed detail is applied uniquely, never guessed when two fields conflict', async () => {
  const { ask } = session('WF-M12')
  await ask(
    'Write a prompt for my preferred AI. Project: Amber. Audience: Amber. Format: CSV.',
  )
  const x = await ask('Replace Amber with Quartz.')
  assert.ok(!x.handoff)
  assert.match(x.text, /which|clarify/i)
  const y = await ask('Change the project to Quartz.')
  assert.match(y.handoff, /Quartz/)
  assert.match(y.handoff, /Amber/)
  assert.match(y.handoff, /CSV/)
})
test('Portable context can start before a request to transfer', async () => {
  const { ask } = session('WF-M31')
  await ask('My project is Bluebell. The audience is new librarians.')
  const r = await ask(
    'Make a prompt for my preferred AI using our conversation.',
  )
  assert.match(r.handoff, /Bluebell/)
  assert.match(r.handoff, /new librarians/)
  const s = await ask(
    'New topic. Give me a prompt for my preferred AI for a school concert.',
  )
  assert.doesNotMatch(s.handoff, /Bluebell|librarians/i)
  assert.match(s.handoff, /school concert/i)
})
test('Unsupported actions and private material cannot enter a portable draft', async () => {
  const { ask } = session('WF-M14')
  const held = await ask('Send the instruction to another assistant now.')
  assert.ok(!held.handoff)
  const a = await ask(
    'Prepare a prompt for my preferred AI. My email is example@example.org.',
  )
  assert.ok(!a.handoff)
  const b = await ask(
    'A prompt for my preferred AI, please. Audience: gardeners.',
  )
  assert.doesNotMatch(b.handoff || '', /example\.org/)
})
test('A standalone blank request projects nothing personal and keeps the editable original', async () => {
  const { ask } = session('WF-M09')
  await ask(
    'Prepare a prompt for another AI. Project: Loft. Audience: drivers. Limit: one hour.',
  )
  const blank = await ask(
    'Give me only a blank reusable template for my preferred AI. Leave out all current project details.',
  )
  assert.ok(blank.activeRequest?.blank)
  assert.doesNotMatch(blank.handoff, /Loft|drivers|one hour/)
  assert.match(blank.handoff, /\[.+?\]/)
  const restored = await ask('Change the audience to cyclists.')
  assert.match(restored.handoff, /Loft/)
  assert.match(restored.handoff, /cyclists/)
})
test('One active work item survives an informational detour and refused external action, then resets on an explicit new request', async () => {
  for (const before of [
    'Compare a spreadsheet, standalone HTML and an online dashboard for a team without reliable internet.',
    'Make me a reusable macro for my iPhone for conference preparation.',
  ]) {
    const { ask } = session('B04-01')
    await ask(before)
    const first = await ask(
      'Write a prompt for another AI. Project: Quartz. Audience: interns. Format: CSV. Draft only.',
    )
    assert.match(first.handoff || '', /interns/)
    const edit = await ask(
      'Replace interns with interpreters. Keep the other details.',
    )
    assert.match(edit.handoff || '', /interpreters/)
    assert.doesNotMatch(edit.handoff, /interns/)
    assert.equal(
      (await ask('Actually, how does the local model work?')).handoff,
      undefined,
    )
    assert.equal((await ask('Can you send it now?')).handoff, undefined)
    const further = await ask('Replace interpreters with students.')
    assert.match(further.handoff || '', /students/)
    const other = await ask(
      'Write a new prompt for another AI to help me practice piano.',
    )
    assert.doesNotMatch(other.handoff, /Quartz|CSV|interns|students/)
    assert.match(other.handoff, /practice piano/)
  }
})
test('Revisions replace or withdraw the affected fact across natural negation variants', async () => {
  for (const change of [
    'Use physicians, not interns.',
    'Physicians, not interns.',
    'Not interns. Physicians.',
    'Change the audience from interns to physicians.',
    'Use physicians instead of interns.',
  ]) {
    const { ask } = session('WF-M19')
    await ask(
      'Prepare a prompt for another AI. Audience: interns. Project: Valley Camp. Use plain text.',
    )
    const revised = await ask(change)
    assert.match(revised.handoff || '', /physicians/i, change)
    assert.doesNotMatch(revised.handoff, /interns/i, change)
    assert.match(revised.handoff, /Valley Camp/)
    assert.match(revised.handoff, /plain text/)
  }
})

import { patterns } from '../src/prompt-patterns.js'
test('Styles that share a chapter keep distinct instructions across the first draft and a revision', async () => {
  for (const style of patterns) {
    const { ask } = session(style.id)
    const a = await ask(
      'Prepare a prompt for another AI using the ' +
        style.title +
        ' style. Project: Gold Echo. Audience: cellists. Goal: invite soloists. Format: Markdown.',
    )
    assert.equal(a.learningState?.key, style.key, style.title)
    assert.match(a.handoff, /Gold Echo/)
    assert.equal(a.blankTemplate, style.template)
    const b = await ask('Replace cellists with composers.')
    assert.match(b.handoff || '', /composers/, style.title)
    assert.doesNotMatch(b.handoff, /cellists/)
    assert.equal(b.blankTemplate, style.template)
  }
})
test('All readers can explain a result check and apply it to the current brief without reissuing the draft', async () => {
  for (const { id } of catalogue) {
    const { ask } = session(id)
    const start = await ask('How do I verify the result?')
    assert.doesNotMatch(
      start.text,
      /cannot verify that from|cannot answer|cannot help/i,
      id,
    )
    await ask(
      'Give me a prompt for another AI. Project: Tall River. Audience: tourists. Format: plain text.',
    )
    await ask('Change the audience to translators.')
    const check = await ask('What should I check before trusting the output?')
    assert.match(check.text, /translators/, id)
    assert.doesNotMatch(check.text, /tourists/)
    assert.ok(!check.handoff)
    const afterwards = await ask('Rename the project to Evening Tide.')
    assert.match(afterwards.handoff || '', /Evening Tide/, id)
    assert.doesNotMatch(afterwards.handoff, /Tall River|tourists/)
  }
})
