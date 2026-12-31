import assert from 'node:assert/strict'
import { test } from 'node:test'
import { answer } from '../src/mentor.js'
import { sessionView } from '../src/working-session.js'
import { moduleContext } from '../src/module-guide.js'
import { chapterModules } from '../src/textbook-data.js'
import { resolvePassage } from '../src/passage.js'
import { macroLessons } from '../src/macro-lessons.js'
import catalogue from '../curriculum/modules.json' with { type: 'json' }
import { roles, material, render, projectLesson } from '../src/uplift/learn.js'
import { createProject, runChecks, reviseProject } from '../src/uplift/project-model.js'
import { noteVersion, validateNote, notebookExport, indexNotes } from '../src/uplift/learn-notes.js'

test('A02 · role choices branch into open canonical lessons and keep independent work intact', () => {
  const data = { lesson: 'B01-01', section: '', notes: [], projects: [] }
  const options = roles.map((r) => r.id)
  assert.deepEqual(
    new Set(options),
    new Set(['owner', 'frontline', 'builder', 'manager', 'generalist', 'facilitator']),
  )
  for (const role of [...roles, { id: '', moduleIds: [] }]) {
    const state = { ...data, role: role.id }
    const before = structuredClone(state)
    const page = render({ tab: 'paths', data: state })
    for (const id of role.moduleIds) {
      assert.ok(catalogue.some((m) => m.id === id))
      assert.ok(role.why[id].trim().length)
      assert.ok(page.includes('href="#' + id + '"'))
    }
    assert.ok(page.includes('href="#modules"'))
    assert.ok(page.includes('href="#textbooks"'))
    assert.deepEqual(state, before)
  }
})
test('Source coverage only · tutor anchors resolve to canonical material even outside a path', () => {
  for (const m of [...catalogue, ...chapterModules.values()]) {
    const lesson = material(m.id)
    for (const passage of [lesson.example, lesson.item, lesson.output]) {
      assert.equal(passage.ref.readingId, m.id)
      assert.ok(resolvePassage(m.id, passage.ref))
    }
    assert.ok(lesson.hint.trim())
    assert.ok(
      render({ tab: 'tutor', data: { lesson: m.id, notes: [] } }).includes('href="#' + m.id + '"'),
    )
  }
  assert.throws(() => material('WF-M04', 'no-such-section'))
})
function chat(id, ref, q, history = []) {
  return answer(q, id, history, false, null, null, id, '', null, {
    threadId: 'lesson-' + id,
    passage: ref,
    module: moduleContext(id),
  })
}
test('A03 · selected examples reach the existing guide. The source is advisory and does not create a project', async () => {
  for (const id of ['WF-M04', 'T03.03', 'B04-01', 'WF-M25', 'B05-01', 'WF-M13', 'WF-M30', 'B01-01']) {
    const lesson = material(id)
    const a = await chat(id, lesson.example.ref, 'Can you explain this passage in simple terms?')
    assert.deepEqual(a.passage, lesson.example.ref)
    assert.equal(sessionView([a]), null)
    const b = await chat(id, lesson.item.ref, 'What does this mean?', [a])
    assert.deepEqual(b.passage, lesson.item.ref)
    assert.equal(sessionView([a, b]), null)
  }
  const id = 'WF-M25',
    ref = material(id).item.ref
  const correction = await chat(id, ref, 'How can I build a website using HTML, CSS and JavaScript?')
  assert.ok(!correction.passage)
  assert.match(correction.text, /index\.html/i)
  for (const q of ['This is garbage.', 'I am not granting permission.', 'Hello!']) {
    const r = await chat(id, ref, q)
    assert.equal(sessionView([r]), null)
    assert.ok(!r.passage)
  }
  const stale = await chat(id, { ...ref, digest: '0'.repeat(64) }, 'Explain this passage.')
  assert.ok(!stale.passage)
})
test('A04 · exact keyboard instructions stay unchanged through edit, search, JSON and Markdown', () => {
  const project = createProject({ objective: 'Organize a coastal concert' })
  const { macro } = material('WF-M04')
  const original = macroLessons['WF-M04'].example
  const note = noteVersion({
    body: macro.body,
    moduleId: 'WF-M04',
    ref: macro.part.ref,
    tags: 'Café, café, RADIO',
    projectId: project.id,
  })
  const edited = noteVersion({ ...note, tags: 'café,radio', ref: note.sourceRefs[0] }, note)
  assert.equal(edited.id, note.id)
  assert.equal(edited.revision, 2)
  assert.equal(note.revision, 1)
  const index = indexNotes({ notes: [noteVersion({ body: 'Coffee' }), edited], projects: [project] })
  const matches = index('cafe coastal', 'WF-M04', project.id)
  assert.deepEqual(matches, [edited])
  const exported = JSON.parse(notebookExport(matches, 'json')).notes[0]
  assert.equal(exported.body, original.trigger + '\n' + original.phrase)
  assert.equal(exported.body.split('\n')[1].length, 1300)
  assert.ok(notebookExport(matches, 'md').includes(exported.body))
  assert.deepEqual(validateNote(exported), edited)
  for (const invalid of [
    { id: 'fake' },
    { body: '  ' },
    { moduleId: 'WF-M05' },
    { revision: 0 },
    { unknown: 1 },
    { tags: ['j', 'J'] },
    { body: 'a'.repeat(32001) },
  ])
    assert.throws(() => validateNote({ ...edited, ...invalid }))
  const hostile = noteVersion({ body: '  start\n\x60\x60\x60\n<img src=x>\nEnd  ' })
  const markdown = notebookExport([hostile], 'md')
  assert.ok(markdown.includes('\x60\x60\x60\x60text\n' + hostile.body + '\n\x60\x60\x60\x60'))
})
test('A03 · project help uses the failing evidence, then retires it on a revision', async () => {
  const p = await runChecks(
    createProject({
      objective: 'Schedule a community concert',
      type: 'instruction',
      content: 'Brief the stage manager',
      constraints: ['Use a paper copy'],
      steps: ['Compare two shifts', 'Omit one date'],
    }),
  )
  const summary = projectLesson(p)
  assert.equal(summary.artifact.id, p.artifacts.at(-1).id)
  assert.equal(summary.issue.criterionId, 'constraints')
  assert.equal(summary.item.ref.readingId, 'WF-M02')
  const revised = reviseProject(p, { content: 'Use a paper copy' })
  assert.equal(projectLesson(revised).artifact, undefined)
  assert.equal(projectLesson(revised).issue, undefined)
})
