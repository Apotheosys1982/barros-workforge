import { test } from 'node:test'
import assert from 'node:assert/strict'
import { maxRequestBytes, readRequest } from '../src/request-editor.js'
import { portableThread } from '../src/portable-thread.js'
import { answer } from '../src/mentor.js'
import { moduleContext } from '../src/module-guide.js'

test('An edited text file reopens as plain text without trimming or interpreting content', async () => {
  const raw = '  Team workshop → [date] 🧵\n\nKeep “A & B” and <notes>.\n'
  assert.equal(await readRequest(new File([raw], 'Workshop.txt')), raw)
  assert.equal(
    await readRequest(new File([raw.replaceAll('\n', '\r\n')], 'copy.TXT')),
    raw,
  )
  // The separate editor must never silently crop a longer file for chat.
  const long = 'Long draft. '.repeat(250)
  assert.equal(await readRequest(new File([long], 'full.txt')), long)
})

test('Invalid, empty or oversized files do not become chat content', async () => {
  for (const file of [
    new File(['  \n'], 'empty.txt'),
    new File(['A\u0000B'], 'broken.txt'),
    new File([new Uint8Array([255])], 'binary.txt'),
    new File(['x'.repeat(maxRequestBytes + 1)], 'too-large.txt'),
    new File(['text'], 'other.json'),
  ])
    await assert.rejects(readRequest(file))
})

test('The current instruction travels without earlier facts, raw model output, unrelated drafts or a second template', () => {
  const first = {
    question: 'Draft for Tuesday',
    text: 'First version',
    handoff: 'Prepare Tuesday.',
  }
  const corrected = {
    activeRequest: { topic: 'instruction' },
    handoff: 'Draft a reminder for Thursday. Leave [location] open.',
    blankTemplate: 'Reusable version for [meeting].',
    generated: 'Previous wording',
    question: 'Replace Tuesday with Thursday.',
  }
  assert.equal(portableThread([first, corrected], 'Test'), corrected.handoff)
  const held = { ...corrected, handoff: undefined }
  assert.doesNotMatch(
    portableThread([first, held], 'Test'),
    /Tuesday|Thursday|Reusable version|Previous wording/,
  )
})

test('A clarification, blank template or private turn cannot reopen earlier details on a later export', async () => {
  const id = 'B04-01'
  const history = []
  const ask = async (question) => {
    const reply = await answer(
      question,
      id,
      history,
      false,
      null,
      null,
      id,
      '',
      null,
      {
        module: moduleContext(id),
        threadId: 'transfer-check',
      },
    )
    history.push(reply)
    return portableThread(history, id)
  }
  const initial = await ask(
    'Write a prompt for my preferred assistant. Project: Amber. Audience: Amber. Format: CSV.',
  )
  assert.match(initial, /Amber/)
  const clarification = await ask('Replace Amber with Quartz.')
  assert.doesNotMatch(clarification, /Amber|Quartz/)
  const blank = await ask('Give me a blank template without any of my details.')
  assert.doesNotMatch(blank, /Amber|Quartz/)
  assert.doesNotMatch(await ask('Thanks.'), /Amber|Quartz/)
  const privateTurn = await ask('My email is example@example.org.')
  assert.doesNotMatch(privateTurn, /Amber|Quartz|example\.org/)
  const next = await ask('How do I begin?')
  assert.match(next, /How do I begin/)
  assert.doesNotMatch(next, /Amber|Quartz|example\.org/)
})

test('Ordinary follow-ups stay together inside their own conversation', () => {
  const item = (threadId, question) => ({
    id: 'B01-01',
    question,
    text: 'Guide',
    trace: { authority: { threadId } },
  })
  const packet = portableThread(
    [
      item('a', 'Earlier conversation'),
      item('b', 'I design lamps.'),
      item('b', 'What else could I try?'),
    ],
    'Chat',
  )
  assert.match(packet, /design lamps/)
  assert.match(packet, /What else/)
  assert.doesNotMatch(packet, /Earlier conversation/)
})
