import field from './reference.json' with { type: 'json' }
import { download } from './shared.js'
import catalogue from '../../curriculum/modules.json' with { type: 'json' }
import { chapterModules } from '../textbook-data.js'
import { findModule } from '../module-guide.js'
import { passages, passageReply } from '../passage.js'
import { macroLessons } from '../macro-lessons.js'
import { currentArtifact, currentEvidence } from './project-model.js'
import { esc as e } from './shared.js'
import { roles, fieldwork } from './learn-paths.js'
import { openEditor, notebook, bindNotes } from './learn-notes.js'

export { roles }
export { validateNote } from './learn-notes.js'

const link = (id) => `<a href="#${e(id)}">${e(findModule(id).title)}</a>`
const recommendations = {
  instruction: ['WF-M02', 'WF-M13'],
  macro: ['WF-M04', 'WF-M05'],
  calculation: ['B04-01', 'B05-02'],
}
const suggestions = {
  instruction:
    'Give someone just the latest instructions. Ask them to point to the line that tells them when to stop. If two readers disagree, revise that line and repeat the test.',
  macro:
    'Expand the shortcut into a blank draft. Compare the first and last steps and every separator with your saved phrase. Change only the current request. The procedure should remain unchanged.',
  calculation:
    'Choose a row you can verify by hand. Add one unit. The total should change by exactly one unit price. Check that restoring the original count restores the total.',
}
// The tutor may inspect a checked file in this browser. Resolve the relevant
// reading locally from its current evidence, keeping file IDs and user content
// out of the natural-language request. A changed brief invalidates its old run.
export function projectLesson(project) {
  if (!project) return null
  const artifact = currentArtifact(project)
  const issue =
    artifact &&
    currentEvidence(project).find((row) => row.checkKind === 'structural' && row.status === 'fail')
  const target =
    {
      constraints: 'WF-M02',
      brief: 'WF-M13',
      fidelity: 'WF-M04',
      calculation: 'B04-01',
      integrity: 'B12-02',
    }[issue?.criterionId] || recommendations[project.type][0]
  const item = passages(target).find((part) => part.id === 'independent-check')
  return { artifact, issue, target, item }
}
function suggested(project, discuss = false) {
  if (!project) return ''
  const { artifact, issue, target, item } = projectLesson(project)
  const paths = [...new Set([...project.linkedModuleIds, ...recommendations[project.type]])]
  return `<section class="ul-section"><p class="ul-kicker">Your project · Revision ${project.revision}</p><h2>${e(project.objective)}</h2>
 ${issue ? `<p class="ul-warn">Check this first. ${e(issue.rationale)}</p>` : ''}
 <p>${suggestions[project.type]}</p>
 <p class="ul-muted">${artifact ? 'File reference · ' + e(artifact.id) : 'This revision has no checked file yet.'} Your notes and files stay out of the chat.</p>
 ${
   discuss && item
     ? `<details><summary>Apply a check from ${e(findModule(target).title)}</summary><p>${e(item.text)}</p>
 <button data-discuss-project>Ask about this check</button>
 <p class="ul-muted">Opens a draft with the lesson check selected. The project details stay here.</p></details>`
     : ''
 }
 <div class="ul-actions">${paths.map((id) => `<a href="#studio/tutor/${e(id)}">${e(findModule(id).title)}</a>`).join('')}</div></section>`
}
function pathPicker(ctx) {
  const role = roles.find((r) => r.id === ctx.data.role)
  const manual = 'Choose any module or book. Return here whenever a suggested sequence would help.'
  return `<p class="ul-kicker">Learning paths</p>
 <h1 class="ul-title">What would you like to do?</h1>
 <p class="ul-lead">Pick a starting point or explore on your own. Every lesson stays open. You can change paths without changing your projects.</p>
 <div class="ul-row learn-paths" aria-label="Choose a path" role="group">${[{ id: '', title: 'Explore freely' }, ...roles].map((r) => `<button type="button" data-role-path="${r.id}" aria-pressed="${r.id === ctx.data.role}">${r.title}</button>`).join('')}</div>
 <section class="ul-section"><p class="ul-kicker">${role ? 'Selected path' : 'Manual mode'}</p><h2>${role?.title || 'Choose your own direction'}</h2>
 <p>${role?.rationale || manual}</p>
 ${role?.prerequisites.length ? `<p>If you want a refresher, try ${role.prerequisites.map(link).join(' or ')}.</p>` : ''}
 ${role ? `<ol class="learn-path-list">${role.moduleIds.map((id) => `<li><strong>${link(id)}</strong><p>${role.why[id]}</p><a href="#studio/tutor/${id}" aria-label="Tutor for this lesson · ${e(findModule(id).title)}">Tutor for this lesson →</a></li>`).join('')}</ol>` : ''}
 <div class="ul-actions"><a href="#modules">All modules</a><a href="#textbooks">Textbooks</a><a href="#studio/project">Work on my project</a></div></section>
 ${suggested(ctx.project)}
 <details class="ul-section"><summary>Field guide · Move one workflow between AI tools</summary>
 <p>Illustrative project. A community library wants help spotting duplicate loans. Use fictional records and keep a person in charge of changes.</p>
 ${fieldwork.map(([heading, text, id]) => `<h3>${heading}</h3><p>${text}</p>${link(id)}`).join('')}
 <p>Now transfer the rule to equipment hire. What identifies an individual item, and which person can resolve an exception?</p></details>
 <details class="ul-section"><summary>Portable practice · Smartish 4.1</summary>
 <p>Use a fictional support queue. A new refund request has an order ID but no approval record. The draft should identify the missing authority and stop at a proposed escalation. Try removing the ID. The issue should stay open, even if the rest of the report looks complete.</p>
 <p>Save the following 370 characters as the expansion for <strong>DailySupportReview</strong> in a keyboard that supports it. Inspect the expanded text and add the approved policy and synthetic inputs before sending. Keep source IDs in the output. The instruction is portable, while tool access depends on the receiving assistant.</p>
 <pre>${e(field.phrase)}</pre><button data-get-reference="phrase">Save exact phrase</button>
 <h3>Run, recover and share a practice build</h3>
 <p>Start with a reviewed project containing a dist folder. Use one preview server and visit 127.0.0.1 on port 8080. Stop the first process before using that port again. Verify the Git backup separately and remember it excludes uncommitted files. A local model needs an approved file at the configured path. Model output still needs review.</p>
 <p>These lines are text examples. The hosting commands can transfer your files or replace a live site if you run them elsewhere. Use only after explicit authorization and a target check. No hosting or model action runs here.</p>
 ${field.commands.map(([label, line]) => '<h3>' + e(label) + '</h3><pre>' + e(line) + '</pre>').join('')}<button data-get-reference="commands">Save eight command examples as text</button></details>`
}

export function material(moduleId, sectionId = '') {
  const module = findModule(moduleId)
  if (!module) throw Error('This lesson is unavailable. Choose a current lesson.')
  const parts = passages(moduleId)
  const item = sectionId ? parts.find((p) => p.id === sectionId) : parts[0]
  if (!item) throw Error('That section changed. Reopen the current lesson.')
  const get = (...ids) => ids.map((id) => parts.find((p) => p.id === id)).find(Boolean)
  const example = get('guide-prompt', 'prompt', 'example', 'start-ask')
  const output = get('guide-result', 'worked', 'result', 'start-reply')
  // Keep the lesson's actual phrase intact and its keyboard trigger separate.
  const macro = macroLessons[moduleId === 'T03.03' ? 'WF-M04' : moduleId]?.example
  const macroPart = macro && parts.find((p) => p.text === macro.phrase)
  return {
    module,
    parts,
    item,
    example,
    output,
    explanation: passageReply(moduleId, item.ref).text,
    hint: get('independent-check', 'inspect')?.text || module.check,
    macro: macroPart
      ? { part: macroPart, trigger: macro.trigger, body: macro.trigger + '\n' + macro.phrase }
      : null,
  }
}
const lessonOptions = (moduleId, list) =>
  list
    .map(
      (m) => `<option value="${e(m.id)}" ${moduleId === m.id ? 'selected' : ''}>${e(m.title)}</option>`,
    )
    .join('')
function sectionOptions(parts, selected) {
  const seen = new Set()
  const duplicates = new Set()
  for (const p of parts) {
    if (seen.has(p.title)) duplicates.add(p.title)
    seen.add(p.title)
  }
  return parts
    .map((p, i) => {
      const excerpt = duplicates.has(p.title)
        ? ' · ' + p.text.slice(0, 48).replace(/\s+/g, ' ') + (p.text.length > 48 ? '…' : '')
        : ''
      return `<option value="${e(p.id)}" ${p.id === selected ? 'selected' : ''}>${i + 1}. ${e(p.title + excerpt)}</option>`
    })
    .join('')
}
function tutor(ctx, lesson) {
  const { module, item, parts, explanation, example, output, hint, macro } = lesson
  const linked = ctx.data.notes.filter((n) => n.moduleId === module.id)
  const project = ctx.project
  return `<p class="ul-kicker">Lesson tutor · Built-in guide</p><h1 class="ul-title">${e(module.title)}</h1>
 <div class="ul-grid"><label>Lesson<select id="learn-id">
 <optgroup label="Modules">${lessonOptions(module.id, catalogue)}</optgroup>
 <optgroup label="Textbook chapters">${lessonOptions(module.id, [...chapterModules.values()])}</optgroup></select></label>
 <label>Passage<select id="learn-section">${sectionOptions(parts, item.id)}</select></label></div>
 <section class="ul-section">
 <h2>${e(item.title)}</h2>
 <div class="learn-text">${e(explanation.slice(item.title.length).trim())}</div>
 <p class="ul-muted">From ${link(module.id)} · Passage ${parts.indexOf(item) + 1} of ${parts.length}</p>
 <details><summary>Read the source passage</summary><div class="learn-text">${e(item.text)}</div>
 <button data-save-text="item">Keep passage in a note</button></details>
 <details><summary>Give me a hint</summary><div class="learn-text">${e(hint)}</div></details>
 <details><summary>Show a worked example</summary><p class="ul-muted">An illustration from the lesson. No AI request was sent.</p>
 <h3>Request</h3><div class="learn-text">${e(example.text)}</div>
 <h3>Example result</h3><div class="learn-text">${e(output.text)}</div>
 <div class="ul-actions"><button data-save-text="example">Keep request in a note</button><button data-example>Discuss this example</button></div></details>
 ${
   macro
     ? `<details><summary>Exact macro and shortcut</summary>
 <p>The keyboard shortcut <strong>${e(macro.trigger)}</strong> expands into the ${macro.part.text.length}-character phrase below. Put only the phrase in your keyboard’s replacement field. Add your own task after expansion.</p><div class="learn-text">${e(macro.part.text)}</div>
 <button data-save-text="macro">Keep both in a note</button></details>`
     : ''
 }
 <div class="ul-actions"><button data-discuss class="ul-primary">Ask about this passage</button><button data-add-note>New note</button><a href="#studio/project">Apply in Project Studio</a></div>
 <p class="ul-muted">Opens an editable question in a new lesson chat. Change the question or topic before sending. Choose a specific passage above if the reference is unclear.</p>
 <div id="learn-note-slot"></div>
 ${linked.length ? `<a href="#studio/notes">Open Notebook · ${linked.length} linked here</a>` : ''}</section>
 ${suggested(project, true)}`
}
export function render(ctx) {
  if (ctx.tab === 'paths') return pathPicker(ctx)
  const lesson = material(ctx.data.lesson, ctx.data.section)
  return ctx.tab === 'notes' ? notebook(ctx, lesson.item) : tutor(ctx, lesson)
}
export function bind(ctx) {
  const $ = (s) => ctx.root.querySelector(s)
  if (ctx.tab === 'paths') {
    $('[data-get-reference=phrase]').onclick = () => download('daily-support-review.txt', field.phrase)
    $('[data-get-reference=commands]').onclick = () =>
      download('command-examples.txt', field.commands.map((pair) => pair.join('\n')).join('\n\n'))
    ctx.root.querySelectorAll('[data-role-path]').forEach(
      (b) =>
        (b.onclick = async () => {
          const role = b.dataset.rolePath
          if (role === ctx.data.role) return
          await ctx.save(
            { role },
            role ? 'Path changed. Your projects are unchanged.' : 'Manual mode. Choose any lesson.',
          )
          ctx.root.querySelector('[aria-pressed="true"][data-role-path]')?.focus({ preventScroll: true })
        }),
    )
    return
  }
  const lesson = material(ctx.data.lesson, ctx.data.section)
  if (ctx.tab === 'notes') return bindNotes(ctx, lesson.item)
  const change = async (patch, selector) => {
    if ($('#learn-editor')?.dataset.changed && !confirm('Discard this edit and change the reading?')) {
      $(selector).value = selector === '#learn-id' ? ctx.data.lesson : lesson.item.id
      return
    }
    await ctx.save(patch)
    $(selector)?.focus({ preventScroll: true })
  }
  $('#learn-id').onchange = (ev) => change({ lesson: ev.target.value, section: '' }, '#learn-id')
  $('#learn-section').onchange = (ev) => change({ section: ev.target.value }, '#learn-section')
  $('[data-add-note]').onclick = () => openEditor(ctx, lesson.item)
  ctx.root.querySelectorAll('[data-save-text]').forEach(
    (b) =>
      (b.onclick = () => {
        const type = b.dataset.saveText
        const item = type === 'macro' ? lesson.macro.part : lesson[type]
        openEditor(ctx, item, null, type === 'macro' ? lesson.macro.body : item.text)
      }),
  )
  const open = (item, question = 'Can you explain this passage in simple terms?') => {
    if (
      $('#learn-editor')?.dataset.changed &&
      !confirm('Leave the unsaved note and open a new lesson chat?')
    )
      return
    ctx.ask(question, item.ref.readingId, item.ref)
  }
  $('[data-discuss]').onclick = () => open(lesson.item)
  $('[data-example]').onclick = () => open(lesson.example)
  if ($('[data-discuss-project]'))
    $('[data-discuss-project]').onclick = () => open(projectLesson(ctx.project).item)
}
