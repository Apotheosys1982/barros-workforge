import { esc as h, download } from './shared.js'
import { guidance } from './project-examples.js'
import {
  createProject,
  reviseProject,
  runChecks,
  addReview,
  currentEvidence,
  currentArtifact,
  passed,
  validateProject,
} from './project-model.js'
import { findModule } from '../module-guide.js'
import './project.css'

const status = { pass: 'Passed', fail: 'Needs correction', 'review-needed': 'Needs review' }
const labels = {
  brief: 'Two test cases',
  content: 'Draft present',
  constraints: 'Limits',
  integrity: 'File integrity',
  calculation: 'Independent total',
  fidelity: 'Exact expansion',
  quality: 'Quality',
}
const stages = { worked: 'Worked examples', partial: 'Hints', independent: 'Independent' }
const action = (id, label, primary = false) =>
  `<button type="button" data-project="${id}" ${primary ? 'class="ul-primary"' : ''}>${h(label)}</button>`
const submit = (id, label, primary = false) =>
  `<button type="submit" value="${id}" ${primary ? 'class="ul-primary"' : ''}>${h(label)}</button>`
const fields = (title, name, value = '', rows = 2, n = 2000) =>
  `<label>${title}<textarea name="${name}" maxlength="${n}" rows="${rows}" spellcheck="${!['reference', 'content'].includes(name)}">\n${h(value)}</textarea></label>`
const input = (title, name, value = '', n = 100) =>
  `<label>${title}<input name="${name}" type="text" maxlength="${n}" value="${h(value)}"></label>`
const lesson = (id) => `<a href="#studio/tutor/${h(id)}">${h(findModule(id)?.title ?? id)}</a>`
const modes = (p) => `<fieldset class="pj-modes"><legend>How much guidance?</legend>
${Object.entries(stages)
  .map(
    ([key, label]) =>
      `<label><input name="scaffoldStage" type="radio" value="${key}" ${p.scaffoldStage === key ? 'checked' : ''}><span>${label}</span></label>`,
  )
  .join('')}</fieldset>`

function help(p) {
  const guide = guidance[p.type]
  return `<div data-pj-mode="partial" ${p.scaffoldStage === 'partial' ? '' : 'hidden'}>
    <p class="ul-muted">${h(guide.tip)} Try ${lesson(guide.lesson)}.</p></div>
    <div data-pj-mode="worked" ${p.scaffoldStage === 'worked' ? '' : 'hidden'}>
      <p class="ul-muted">Fictional examples · Your draft stays separate.</p>
      ${guide.cases
        .map(
          (
            [name, source, draft, challenge],
            i,
          ) => `<details ${i ? '' : 'open'}><summary>${h(name)}</summary>
        <p class="pj-pre">${h(source)}</p><p class="pj-pre">${h(draft)}</p><p>${h(challenge)}</p>
      </details>`,
        )
        .join('')}
    </div>`
}

function createForm(transfer = false) {
  return `<form data-pj-form="${transfer ? 'transfer' : 'new'}" class="ul-section">
    ${transfer ? `<h2>Try it in another setting</h2><p>Choose a different field and new inputs. Before looking back, rebuild the technique and describe the change that would make it fail. The new project starts blank with a link to this one.</p>` : ''}
    ${fields(transfer ? 'New objective' : 'What do you want to accomplish?', 'objective', '', 3, 1000)}
    <label>What will you build?<select name="type">${Object.entries(guidance)
      .map(([id, row]) => `<option value="${id}">${h(row.name)}</option>`)
      .join('')}</select></label>
    <div class="ul-muted" data-pj-offer>${h(guidance.instruction.offer)}</div>
    <div class="ul-actions">${submit('create', transfer ? 'Start independent project' : 'Create project', true)}</div>
  </form>`
}

function edit(p, data) {
  const macro = p.type === 'macro',
    calc = p.type === 'calculation',
    task = guidance[p.type]
  const links = Array.from(new Set([...p.linkedModuleIds, task.lesson]))
    .map(lesson)
    .join(' · ')
  return `<form data-pj-form="edit">
    <section class="ul-section">
      <p class="ul-kicker">${h(task.name)} · Revision ${p.revision}</p>
      ${fields('Objective', 'objective', p.objective, 2, 1000)}
      ${fields('Constraints · one per line', 'constraints', p.constraints.join('\n'), 2, 15029)}
      <div class="ul-muted">${macro ? 'Keep limits in your brief and check them against the phrase yourself.' : calc ? 'Your constraints travel with the totals. Check that they match the real process.' : 'Include each limit word for word in your instruction. We can check its presence. You decide whether the result respects it.'}</div>
      <details><summary>Lessons and notes</summary>
        <p>${links}</p><p><a href="#studio/notes">Open notebook</a> · <a href="#studio/tutor">Ask the tutor</a></p>
        ${!p.linkedModuleIds.includes(data.lesson) ? `<label><input name="link" type="checkbox"> Link the current lesson on save · ${h(findModule(data.lesson)?.title)}</label>` : ''}
      </details>
      <div class="ul-actions">${submit('save', 'Save brief')} ${submit('ask', 'Discuss in Chat')}</div>
      <div class="ul-muted">Discuss saves this revision and opens an unsent question. Save edits before leaving.</div>
    </section>
    <section class="ul-section">
      <h2>Build your ${h(task.name.toLowerCase())}</h2>
      ${modes(p)}${help(p)}
      ${
        macro
          ? `${input('Shortcut · /word or @@word', 'trigger', p.trigger)}${fields('Reference phrase · paste the approved original', 'reference', p.reference, 3, 6000)}
        <div class="ul-actions">${action('macro-sample', 'Use lesson reference')} ${action('macro-copy', 'Copy reference into draft')}</div>`
          : ''
      }
      ${calc ? '<p>One item per line, up to 200 rows. Use a unique label, positive whole count and nonnegative unit value with up to two decimal places. Separate them with the | character.</p>' : ''}
      ${fields(calc ? 'Item | count | unit value' : macro ? 'Expansion to test' : 'Your instruction', 'content', p.content, 6, macro ? 6000 : 16000)}
      ${calc ? input('Your independent total', 'expected', p.expected) : ''}
      ${!macro && !calc ? `<div class="ul-actions">${action('compile', 'Draft from my brief')}</div><div class="ul-muted">Prepare an editable instruction from the brief and test cases on this page. Review it before sharing.</div>` : ''}
      <h3>Design a test</h3>
      ${fields('What result should you observe?', 'positive', p.steps[0])}
      ${fields('What change should make it fail?', 'negative', p.steps[1])}
      <div class="ul-actions">${submit('check', 'Save & run checks', true)} ${submit('save', 'Save revision')}</div>
      <p class="ul-muted" data-pj-dirty role="status" hidden>Unsaved changes. Previous results apply to saved work only.</p>
    </section>
  </form>`
}
function finding(row, brief) {
  if (row.criterionId === 'constraints' && row.status === 'pass') {
    if (!brief.constraints.length) return '<span class="ul-muted">None supplied</span>'
    if (brief.type === 'macro') return '<span class="ul-muted">Review manually</span>'
    return '<span class="ul-success">Wording present</span>'
  }
  const style = row.status === 'pass' ? 'ul-success' : row.status === 'fail' ? 'ul-warn' : 'ul-muted'
  return '<span class="' + style + '">' + status[row.status] + '</span>'
}
function checkList(items, brief) {
  return `<ul class="pj-checks">${items
    .map(
      (e) => `<li>
   <strong>${h(e.checkKind === 'structural' ? labels[e.criterionId] : e.checkKind === 'self' ? 'Self-review' : 'Human review')}</strong>
   ${finding(e, brief)}
   <div class="pj-pre">${h(e.rationale)}</div>
   ${e.checkKind !== 'structural' ? `<small>${h(e.reviewerLabel)} · ${h(e.timestamp)}</small>` : ''}
 </li>`,
    )
    .join('')}</ul>`
}

function results(p) {
  const a = currentArtifact(p)
  if (!a)
    return '<section class="ul-section"><h2>Checks</h2><p>No checks yet on this revision. Saving a change keeps earlier findings in the history below.</p></section>'
  const rows = currentEvidence(p),
    ok = passed(p)
  return `<section class="ul-section" id="pj-results" tabindex="-1">
   <p class="ul-kicker">Revision ${p.revision} · Local run</p>
   ${a.synthetic ? '<p class="ul-muted">Unchanged teaching example · Good for testing the copy. Try writing your own procedure to demonstrate transfer.</p>' : ''}
   <h2>${ok ? 'Structure checked' : 'Review the flagged items'}</h2>
   ${checkList(
     rows.filter((e) => e.checkKind === 'structural'),
     p,
   )}
   <details ${p.type === 'calculation' ? 'open' : ''}><summary>Inspect the saved file</summary>
     <pre>${h(a.content)}</pre><p class="ul-muted">SHA-256 · ${h(a.sha256)}</p>
   </details>
   <div class="ul-actions">${action('file', ok ? 'Download artifact' : 'Download flagged draft', true)}
   ${a.type === 'macro' && ok ? action('phrase', 'Download exact phrase') : ''}
   <a class="ul-button" href="#studio/portfolio">Open portfolio</a></div>
   <details><summary>Compare a downloaded copy</summary>
     <p>Choose the saved artifact to compare its exact bytes on this device. A match establishes file identity only.</p>
     <label>Saved file <input type="file" data-pj-file accept=".json,.txt"></label><div role="status" data-pj-match></div>
   </details>
   <h3>Quality review</h3>
   <p>Can someone use the result without extra instructions? Trace one claim to the input, test the changed case and identify any assumption that remains. A structural pass alone cannot establish skill.</p>
   ${!rows.some((e) => e.checkKind === 'human') ? '<p class="ul-muted">No human review recorded.</p>' : ''}
   ${checkList(
     rows.filter((e) => e.checkKind !== 'structural'),
     p,
   )}
   <form data-pj-form="review">
     <label>Reviewer<select name="kind"><option value="self">Self-review</option><option value="human">Another person on this device</option></select></label>
     <div data-pj-human hidden>
       <p>Let the reviewer enter their own feedback. Identity is self-declared and unverified.</p>
       ${input('Reviewer role or alias', 'reviewer', '', 80)}
       <label><input type="checkbox" name="consent"> I agree to save this feedback with this project and its local exports.</label>
     </div>
     <label>Finding<select name="finding"><option value="review-needed">Needs review</option><option value="fail">Needs correction</option>${ok ? '<option value="pass">Met the stated criteria</option>' : ''}</select></label>
     ${fields('What did you try, observe and change?', 'rationale', '', 3)}
     <div class="ul-actions">${submit('review', 'Record review')}</div>
   </form>
 </section>`
}

function history(p) {
  return `<section class="ul-section"><h2>Project history</h2>
 ${[...p.revisions]
   .reverse()
   .map((b) => {
     const a = p.artifacts.find((a) => a.version === b.revision)
     return `<details><summary>Revision ${b.revision} · ${h(b.objective.slice(0, 65))}</summary>
     <p>${h(b.updatedAt)} · ${h(stages[b.scaffoldStage])}</p>
     <p class="pj-pre">${h([b.objective, ...b.constraints, ...b.steps, b.trigger, b.expected].filter(Boolean).join('\n'))}</p>
     ${
       a
         ? checkList(
             p.evidence.filter((e) => e.artifactId === a.id),
             b,
           )
         : '<p>No recorded checks.</p>'
     }
     ${a || b.content ? `<pre>${h(a?.content ?? b.content)}</pre>` : ''}
     ${b.revision !== p.revision ? action('restore-' + b.revision, 'Open as a new revision') : ''}
   </details>`
   })
   .join('')}
 <details><summary>Transfer this skill</summary>${createForm(true)}</details>
 ${p.transferFrom ? '<p class="ul-muted">Independent transfer attempt · Origin ' + h(p.transferFrom) + '</p>' : ''}
 </section>`
}

export function render({ data, project: p }) {
  return `<div class="pj">
 <div class="ul-kicker">Applied work</div>
 <h1 class="ul-title">Project studio</h1>
 <p class="ul-lead">${p ? 'Work from your own brief. Check a revision, keep what worked and bring it to another task.' : 'Bring a problem from your own work. Turn it into something you can test, revise and take with you.'}</p>
 <p class="ul-muted">Saved in this browser. Use fictional or cleared material only.</p>
 ${
   data.projects.length
     ? `<label>Saved projects<select data-pj-picker>
 ${!p ? '<option value="">Choose a project</option>' : ''}
 ${data.projects.map((item) => `<option value="${item.id}" ${item.id === p?.id ? 'selected' : ''}>${h(item.objective.slice(0, 100))}</option>`).join('')}</select></label>`
     : ''
 }
 ${p ? `<details><summary>New project</summary>${createForm()}</details>${edit(p, data)}${results(p)}${history(p)}` : createForm()}
 </div>`
}
function editorValues(form, p, lesson) {
  const values = new FormData(form)
  return {
    objective: values.get('objective'),
    constraints: values
      .get('constraints')
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean),
    linkedModuleIds: values.has('link') ? [...p.linkedModuleIds, lesson] : p.linkedModuleIds,
    steps: [values.get('positive'), values.get('negative')],
    content: values.get('content'),
    scaffoldStage: values.get('scaffoldStage'),
    trigger: values.get('trigger') || '',
    reference: values.get('reference') || '',
    expected: values.get('expected') || '',
  }
}
function compile({ objective, constraints, steps }) {
  return [
    objective,
    constraints.length ? 'Respect these limits\n' + constraints.join('\n') : '',
    'Use only supplied, approved material. Ask for any missing input before committing to an answer.',
    steps[0] ? 'Check the result against this expectation\n' + steps[0] : '',
    steps[1] ? 'Test this change and explain any discrepancy\n' + steps[1] : '',
    'Return a draft with the source for each claim and flag open decisions for my review. Do not send or publish anything.',
  ]
    .filter(Boolean)
    .join('\n\n')
}

export function bind(ctx) {
  const { root, project: p, data } = ctx
  const el = (s) => root.querySelector(s)
  const form = el('[data-pj-form="edit"]')
  const read = () => editorValues(form, p, data.lesson)
  let busy = false
  const run = async (fn) => {
    if (busy) return
    busy = true
    try {
      await fn()
    } catch (e) {
      ctx.flash(e.message)
    } finally {
      busy = false
    }
  }
  const save = async (project, message = 'Revision saved.', redraw = true) => {
    await validateProject(project)
    const projects = data.projects.filter((item) => item.id !== project.id)
    await ctx.save({ projects: [project, ...projects], active: project.id }, message, redraw)
  }
  const dirty = () => form && JSON.stringify(read()) !== form.dataset.original
  const requireSaved = () => {
    if (dirty())
      throw Error('Save your edited revision before switching projects or using prior evidence.')
  }
  const focusResults = () => {
    const node = el('#pj-results')
    if (node) {
      node.focus({ preventScroll: true })
      node.scrollIntoView({ block: 'start' })
    }
  }
  el('[data-pj-picker]')?.addEventListener('change', (e) =>
    run(async () => {
      const id = e.target.value
      e.target.value = p?.id ?? ''
      requireSaved()
      if (id) await ctx.save({ active: id })
    }),
  )
  for (const create of root.querySelectorAll('[data-pj-form="new"],[data-pj-form="transfer"]')) {
    create.elements.type.onchange = () =>
      (create.querySelector('[data-pj-offer]').textContent = guidance[create.elements.type.value].offer)
    create.onsubmit = (e) => {
      e.preventDefault()
      run(async () => {
        requireSaved()
        const transfer = create.dataset.pjForm === 'transfer'
        const objective = create.elements.objective.value.trim()
        if (transfer && objective === p.objective.trim())
          throw Error('Choose a new task to try elsewhere.')
        const project = createProject({
          objective,
          type: create.elements.type.value,
          linkedModuleIds: transfer || !data.lesson ? [] : [data.lesson],
          selectedPathId: data.role || '',
          transferFrom: transfer ? p.id : '',
          scaffoldStage: transfer ? 'independent' : 'partial',
        })
        await save(project, 'Your project is ready to edit.')
      })
    }
  }
  if (!p) return
  form.dataset.original = JSON.stringify(read())
  const refresh = () => {
    el('[data-pj-dirty]').hidden = !dirty()
    root
      .querySelectorAll('[data-pj-mode]')
      .forEach((node) => (node.hidden = node.dataset.pjMode !== form.elements.scaffoldStage.value))
  }
  form.oninput = refresh
  form.onsubmit = (e) => {
    e.preventDefault()
    const op = e.submitter?.value
    run(async () => {
      const next = reviseProject(p, read())
      if (op === 'check') {
        const result = await runChecks(next)
        await save(
          result,
          passed(result)
            ? 'Structural checks passed. Quality needs review.'
            : 'Checks recorded. Review the flagged items.',
        )
        focusResults()
      } else if (op === 'ask') {
        const prompt =
          'Help me refine this objective. Identify a missing detail and one way to check the result.\n\n' +
          [next.objective, ...next.constraints].join('\n')
        if (prompt.length > 2000)
          throw Error(
            'Chat accepts up to 2,000 characters. Save your brief and discuss a shorter excerpt.',
          )
        await save(next, '', false)
        await ctx.ask(prompt)
      } else await save(next)
    })
  }
  const review = el('[data-pj-form="review"]')
  if (review) {
    review.elements.kind.onchange = () =>
      (el('[data-pj-human]').hidden = review.elements.kind.value !== 'human')
    review.onsubmit = (e) => {
      e.preventDefault()
      run(async () => {
        requireSaved()
        const values = new FormData(review)
        const next = addReview(p, {
          checkKind: values.get('kind'),
          status: values.get('finding'),
          rationale: values.get('rationale'),
          reviewerLabel: values.get('reviewer'),
          consent: values.has('consent'),
        })
        await save(next, 'Review recorded for this revision.')
        focusResults()
      })
    }
    el('[data-pj-file]').onchange = (e) =>
      run(async () => {
        const message = el('[data-pj-match]')
        message.textContent = ''
        requireSaved()
        const file = e.target.files?.[0]
        if (!file) return
        if (file.size > 180000) throw Error('Select a WorkForge artifact under 180 KB.')
        const bytes = new Uint8Array(await file.arrayBuffer())
        const expected = new TextEncoder().encode(currentArtifact(p).content)
        message.textContent =
          bytes.length === expected.length && bytes.every((byte, i) => byte === expected[i])
            ? 'Exact byte match for revision ' + p.revision + '.'
            : 'Mismatch. Compare with the saved file above.'
      })
  }
  for (const button of root.querySelectorAll('[data-project]')) {
    button.onclick = () =>
      run(async () => {
        const id = button.dataset.project
        const draft = form.elements.content
        if (id === 'compile' || id === 'macro-copy' || id === 'macro-sample') {
          const sample = id === 'macro-sample'
          const replace = sample
            ? form.elements.reference.value || form.elements.trigger.value
            : draft.value
          if (
            replace &&
            !confirm(
              'Replace the current ' +
                (sample ? 'reference and shortcut' : 'draft') +
                '? Save this revision first to keep it.',
            )
          )
            return
          if (sample) {
            const [, trigger, phrase] = guidance.macro.cases[0]
            form.elements.trigger.value = trigger
            form.elements.reference.value = phrase
          } else draft.value = id === 'compile' ? compile(read()) : form.elements.reference.value
          refresh()
          ;(sample ? form.elements.reference : draft).focus()
          return
        }
        requireSaved()
        if (id.startsWith('restore-')) {
          const source = p.revisions[Number(id.slice(8)) - 1]
          const restored = reviseProject(p, source)
          await save(
            restored,
            restored === p
              ? 'This draft already matches.'
              : 'Earlier work restored. Run checks on this new revision.',
          )
        } else if (id === 'file' || id === 'phrase') {
          await validateProject(p)
          const a = currentArtifact(p)
          const json = id === 'file' && p.type !== 'instruction' && passed(p)
          const filename =
            'workforge-' +
            p.type +
            '-v' +
            p.revision +
            (id === 'phrase' ? '-phrase' : passed(p) ? '' : '-flagged') +
            (json ? '.json' : '.txt')
          download(
            filename,
            id === 'phrase' ? p.content : a.content,
            json ? 'application/json' : 'text/plain',
          )
        }
      })
  }
}
