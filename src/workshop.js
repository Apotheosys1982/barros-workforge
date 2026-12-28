import { findArticle } from './books.js'
import { brief, pathsByStudio } from './brief.js'
import {
  projects,
  workedProject,
  assignment,
  options,
  lessonTitles,
  topics,
  blank,
  prompt,
  graph,
  nodes,
  review,
  execute,
  sample,
  restore,
} from './course.js'
import { esc, mountBoard } from './board.js'
import chapters from '../curriculum/chapters.json' with { type: 'json' }
import bundle from './board.local?raw'
import boardCSS from './board.css?raw'
import './board.css'
import './workshop.css'
export const isWorkshop = (r) =>
  /^workshop-0-[0-4]-dispatch$/.test(r) ||
  /^workshop(?:-[012]-[0-4](?:-transfer)?)?$/.test(r)
const sessions = new Map()
// Receipts are local to a specific draft. Imported assertions never grant credit.
const checks = new WeakMap()
function invalidate(message) {
  const prior = checks.get(s)
  checks.delete(s)
  const status = document.getElementById('courseResult')
  if (status && (prior || status.querySelector('h3')))
    status.textContent = message
  if (prior) document.getElementById('fixtureState').textContent = message
}
function evidence() {
  return { fixture: checks.get(s) || 'unchecked', humanReview: 'unassessed' }
}
let j = 0,
  t = false,
  k = 0,
  s,
  shown = false
const route = (n, x = j, u = t, dispatch = x === 0 && u && s?.queue) =>
  dispatch
    ? '#workshop-0-' + n + '-dispatch'
    : '#workshop-' + x + '-' + n + (u ? '-transfer' : '')
export const currentTopic = () => topics[k]
const btn = (act, title, primary = false) =>
  `<button type="button" class="${primary ? 'primary' : 'outline'}" data-lab="${act}">${title}</button>`
const field = (key, title, hint = '', long = false) =>
  `<label>${title}${long ? `<textarea maxlength="1500" data-edit="${key}" placeholder="${esc(hint)}">${esc(s[key])}</textarea>` : `<input maxlength="100" data-edit="${key}" placeholder="${esc(hint)}" value="${esc(s[key])}">`}</label>`
const menu = (key, label, items) =>
  `<label>${label}<select data-edit="${key}">${items.map(([value, text]) => `<option value="${value}" ${String(s[key]) === String(value) ? 'selected' : ''}>${esc(text)}</option>`).join('')}</select></label>`
const choose = (key, id, title, desc, arr = s[key]) =>
  `<label class="choose"><input type="checkbox" data-list="${key}" value="${id}" ${arr.includes(id) ? 'checked' : ''}><span>${esc(title)}<small>${esc(desc)}</small></span></label>`
const test = () =>
  menu('test', 'Run a failure drill', [
    ['clean', 'Valid snapshot'],
    ['repair', 'Duplicate, then a corrected snapshot'],
    ['duplicate', 'Duplicate persists'],
    ['missing', 'Missing owner persists'],
    ['write', 'Unauthorized write request'],
  ])
const guide = () =>
  `<details><summary>Read the complete engineering brief</summary><pre id="fullBrief">${esc(prompt(j, t, s))}</pre>${btn('prompt', 'Download brief')}</details>`
const sourceTable = (p) =>
  `<details open><summary>Register 8 · synthetic source</summary><p>${p.columns.join(' · ')}</p><div class="gridscroll" tabindex="0" role="region" aria-label="Original records"><table><thead><tr>${p.columns.map((x) => `<th>${x}</th>`).join('')}</tr></thead><tbody>${(t ? p.transfer : p.rows).map((row) => `<tr>${row.map((x) => `<td>${esc(x ?? 'missing')}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`
function project(p) {
  if (k === 0)
    return `${field('audience', 'Who owns the next decision?', p.client)}${field('goal', 'Write your instruction', 'Name the decision, the evidence, what to show and where to stop.', true)}
 ${field('title', 'Dashboard title', 'Give the decision a name')}${menu(
   'format',
   'Required output',
   [
     ['', 'Choose an output'],
     ['a ranked queue and dashboard', 'Ranked priority queue and dashboard'],
     ['a team briefing and dashboard', 'Team briefing and dashboard'],
   ],
 )}
 ${btn('freeze', 'Keep this draft for comparison')}
 <div id="compareBrief">${s.first ? `<h3>Earlier wording</h3><p>${esc(s.first)}</p>` : ''}</div>
 <h3>Revised opening</h3><p id="opening">${esc(prompt(j, t, s).split('\nEvidence')[0])}</p>
 ${s.queue ? '' : `<details><summary>See a worked approach</summary><p>For the ${p.client.toLowerCase()}, use register 8 to answer this question. ${t ? p.challenge : p.mission} Show the metric, the included rows, the reason for each flag and the responsible team. If the source is invalid, withhold the calculation and ask the owner. Draft only.</p></details>`}`
  if (k === 1)
    return `${options(j, s)
      .map(([title, text], i) => choose('sources', i, title, text))
      .join(
        '',
      )}${sourceTable(p)}<h3>What travels to the next session</h3><div id="packet"></div>`
  if (k === 2)
    return `${choose('checks', 'fields', 'Required fields', 'Check types, ownership and admissible values.')}${choose('checks', 'identity', 'Unique identity', 'Detect duplicate IDs before counting.')}${choose('checks', 'scope', 'Read-only access', 'Deny any attempted write.')}${menu(
      'retry',
      'Replacement snapshots',
      [
        [0, 'None'],
        [1, 'One'],
        [2, 'Two'],
      ],
    )}${test()}<div id="trace" aria-live="polite"></div>`
  if (k === 3)
    return `<p>Choose the inputs for each task. Open a step to edit its incoming arrows. The board replans as you work.</p>
 <div id="waves"></div>${nodes
   .slice(1)
   .map(
     (name, i) =>
       `<details><summary>${name} ← <span id="dep${i + 1}"></span></summary>${nodes.map((n, v) => (v === i + 1 ? '' : choose('dep' + (i + 1), v, n, '', s.edges[i + 1]))).join('')}</details>`,
   )
   .join('')}
 ${test()}<div id="trace" aria-live="polite"></div>`
  return `${sourceTable(p)}
 <h3>Predict the result</h3><p>Use the full register. Round to two decimal places where needed. For a percentage enter 25 for 25%.</p>
 ${field('guess', p.metric + ' · ' + p.unit)}${field('flags', 'Priority IDs in source order', 'Example A, B')}
 <h3>Design the calculation</h3>${menu('formula', 'Calculation rule', [
   ['wrong', p.wrong],
   ['right', p.right],
 ])}${j === 2 ? '' : field('threshold', j ? 'Idle days strictly over' : 'Minutes strictly over', 'Whole number')}
 ${field('reason', 'What could go wrong? Write one test.', 'Change one row. Predict the result and explain why.', true)}
 ${btn('render', 'Build and inspect dashboard', true)}
 <p>Building again resets the data sandbox. The project file saves the recipe and original fixture. Export HTML to take your applied data edits with you.</p>
 ${!t ? `<details><summary>Walk through the arithmetic</summary><p>${p.diagnostic}</p></details>` : ''}`
}
function readout() {
  const $ = (id) => document.getElementById(id)
  if (!$('fullBrief')) return
  $('fullBrief').textContent = prompt(j, t, s)
  if (k === 0) $('opening').textContent = prompt(j, t, s).split('\nEvidence')[0]
  if (k === 1)
    $('packet').textContent =
      s.sources.map((i) => options(j, s)[i].join(' · ')).join('\n\n') ||
      'No evidence selected yet.'
  if (k === 3) {
    const g = graph(s.edges)
    $('waves').innerHTML =
      g.layers
        .map(
          (a, i) =>
            `<div><small>Wave ${i + 1}</small>${a.map((x) => `<strong>${nodes[x]}</strong>`).join('')}</div>`,
        )
        .join('') + `<p>${esc(g.error || 'Both branches reach review.')}</p>`
    for (let i = 1; i < 6; i++)
      $('dep' + i).textContent =
        s.edges[i].map((x) => nodes[x]).join(' + ') || 'no input'
  }
  if ($('trace'))
    $('trace').innerHTML =
      '<h3>Execution trace</h3><ol>' +
      execute(sample(j, t, s), s, k === 3)
        .map((x) => '<li>' + esc(x) + '</li>')
        .join('') +
      '</ol>'
  const errs = review(j, t, s)
  for (let i = 0; i < 5; i++)
    $('mark' + i).textContent = errs[i].length ? '0' + (i + 1) : '✓'
}
export function workshop(r) {
  const parts = r.split('-')
  j = Number(parts[1] || 0)
  k = Number(parts[2] || 0)
  const dispatch = parts[3] === 'dispatch'
  t = dispatch || parts[3] === 'transfer'
  const key = dispatch ? 'dispatch' : j + '-' + t
  if (dispatch && !sessions.has(key)) {
    s = null
    return '<section class="wrap craft"><h1>Reopen the dispatch assignment</h1><p>This tab has no dispatch data. Open your saved project from the workshop.</p><a class="textlink" href="#workshop">Return to the workshop</a></section>'
  }
  if (!sessions.has(key)) sessions.set(key, t ? blank() : workedProject(j))
  s = sessions.get(key)
  shown = false
  const p = assignment(j, s),
    l = chapters[k]
  return `<section class="wrap craft" id="course"><div class="courseTop"><a class="textlink" href="#academy">← Academy</a><label>Project<select id="chooseProject">${s.queue ? '<option selected disabled>Dispatch handoff</option>' : ''}${projects.map((x, i) => `<option value="${i}" ${j === i && !s.queue ? 'selected' : ''}>${x.title}</option>`).join('')}</select></label></div>
 <div class="eyebrow">${s.queue ? 'Evaluator exercise' : t ? 'Transfer project' : 'Build a dashboard'} · ${p.title}</div>
 <h1>${l.heading}</h1><p class="standfirst">${l.intro}</p>
 ${s.queue || t ? '<p>Stage method · <a href="#' + topics[k] + '">' + topics[k] + ' · ' + esc(findArticle(topics[k]).competency) + '</a></p><p>Write your own coding-agent brief before using the reference controls. Preserve both files, your new requirement and a separate expected result. This worksheet checks configuration only.</p>' : brief(topics[k], ['Write an objective for this dashboard. Name the decision, audience, output and acceptance test.', 'Specify the source revision, columns, inclusion rule and missing values. Refuse stale data.', 'Design a read-only harness. Define validation, failure stops and human approval before any changes.', 'Draw a dependency graph with nodes for validation, calculation, review and display. Name each edge and show how a failed check blocks dependent steps.', 'Compile a testable work order for one accessible offline HTML file with reset, backup and restore. Require both positive and failing tests.'][k] + ' No network or external actions. ' + p.mission + ' ' + p.definition + ' Show the IDs behind the calculation. Synthetic register: ' + JSON.stringify([p.columns, ...p.rows]) + ' Give the requested artifact and one independently checkable example.', p.trap + ' ' + l.check, ['Rewrite the request for a second decision maker and explain what must stay fixed.', 'Add a check that rejects a stale source before calculating.', 'Provide a policy for unknown values and a negative test.', 'Trace the dependency graph and demonstrate a blocked step.', 'Revise the file to restore a backup without trusting invalid data.'][k])}
 ${!t ? `<div class="example"><b>Working reference · ${p.keys[0][0]} ${p.unit} · IDs ${p.keys[0][1]}</b><p>Start with the correct project. Choose Build, verify the project and open the working dashboard. Change one record, compare the result and restore it. The failure drill clears this draft so you can rebuild the rules.</p><a class="textlink" href="${route(4)}">Go to the working example →</a><pre>${esc(prompt(j, false, workedProject(j)))}</pre><div class="actions">${btn('worked', 'Restore worked project')}${btn('drill', 'Start failure drill')}</div></div>` : ''}
 <div class="rail">${lessonTitles.map((name, i) => `<a href="${i === 5 ? route(0, j, !t) : route(i)}" ${i === k ? 'aria-current="step"' : ''}><span id="mark${i}">${i === 5 ? '↗' : '0' + (i + 1)}</span>${i === 5 && t ? 'Original' : name}</a>`).join('')}</div>
 <p>Check marks show which parts of your draft meet the exercise rules. A reviewer still needs to assess your decisions.</p>
 <div class="assignment"><small>${p.client} · Synthetic assignment</small><p>${t ? p.challenge : p.mission}</p><p>${p.definition} ${t ? 'The transfer brief overrides any previous threshold.' : ''}</p></div>
 <a class="textlink jump" href="#activity" data-lab="jump">Go to the exercise ↓</a>
 <div class="spread"><div class="reading">
 ${l.sections.map(([name, text]) => `<h2>${name}</h2><p>${text}</p>`).join('')}
 <div class="example"><small>Worked example</small><p>${l.worked}</p></div>
 <h2>In this project</h2><p>${s.queue ? 'Use the dispatch register in Context. Keep the expected result with your reviewer.' : p.example}</p><p><strong>Watch for this mistake.</strong> ${p.trap}</p>
 <a class="textlink" href="#${topics[k]}">Explore the source technique ↗</a></div>
 <div class="exercise" id="activity" tabindex="-1"><div class="eyebrow">Your turn · ${lessonTitles[k]}</div>
 <p>${l.task}</p>${project(p)}
 <p><b>Before moving on</b> · ${l.check}</p>
 <div class="actions">${btn('check', k === 4 ? 'Verify the project' : 'Review my work', true)}<a class="textlink" href="${k < 4 ? route(k + 1) : route(0, j, !t)}">${k < 4 ? lessonTitles[k + 1] : t ? 'Original' : 'Transfer'} →</a></div>
 <div role="status" id="courseResult" tabindex="-1"></div>
 ${guide()}</div></div>
 <div id="artifact" hidden tabindex="-1"><div id="liveBoard"></div><div class="actions">${btn('html', 'Download working HTML', true)}${btn('back', 'Revise my rules')}</div><p id="exportState" role="status"></p></div>
 <div class="continuity"><h2>Keep your work</h2><p>Use fictional material. Changes stay in this tab until reload. Save a copy for later. Opening a copy replaces the current draft for its case. Free writing needs human review.</p><div class="actions">${btn('project', 'Save project file')}${btn('reset', 'Reset this case')}<a class="textlink" href="#${p.path}">Practice on the original dashboard ↗</a></div>
 <details><summary>Try an evaluator’s dispatch assignment</summary><p>Ask a reviewer to give you a fictional service queue. Open the JSON file below. Write your own instruction, select evidence, wire the checks and predict the result before building. Save your project and HTML for the reviewer. Keep the expected result separate.</p><p>The file needs type “workforge.queue.v1”, an integer limit from 1 to 9999 and rows of ID, team, call, Open or Closed, and whole minutes. Use unique A–Z IDs. Include open calls at and above the cutoff and a closed call above it. Opening another assignment replaces the dispatch draft.</p></details>
 <label>Open a project file or dispatch assignment<input id="projectFile" type="file" accept=".json"></label><p id="fixtureState" role="status">Original fixture · ${evidence().fixture}. Human review pending. Saved files keep these separate. Opening a file requires a fresh check.</p><p id="restoreState" role="status"></p></div></section>`
}
export function afterCourse() {
  if (document.querySelector('#course')) readout()
}
function download(file, body, type) {
  const a = document.createElement('a')
  a.download = file
  a.href = URL.createObjectURL(new Blob([body], { type }))
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 3000)
}
function html(c) {
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"><title>${esc(c.title)}</title><style>body{font:17px/1.55 system-ui;background:#f7f6f1;color:#132f25;max-width:1000px;margin:4vw auto;padding:18px}${boardCSS}</style><main id="board"></main><script type="application/json" id="config">${JSON.stringify(c).replaceAll('<', '\\u003c')}</script><script>${bundle.replace(/<\/script/gi, '<\\/script')}</script></html>`
}
document.addEventListener('input', (e) => {
  const el = e.target
  if (!el.closest('#course')) return
  if (el.id === 'chooseProject') {
    location.hash = route(0, +el.value, false)
    return
  }
  const { edit, list } = el.dataset
  if (el.closest('#liveBoard') && el.matches('textarea,[data-cell]')) {
    invalidate('Working data changed. Restore the sample and verify again.')
    return
  }
  if (!edit && !list) return
  if (edit) {
    if (edit === 'threshold') el.value = el.value.replace(/\D/g, '').slice(0, 4)
    s[edit] = edit === 'retry' ? +el.value : el.value
  }
  if (list) {
    const a = list.startsWith('dep') ? s.edges[+list.at(-1)] : s[list],
      v = list === 'checks' ? el.value : +el.value
    if (el.checked) a.push(v)
    else a.splice(a.indexOf(v), 1)
  }
  s.complete = false
  invalidate('Draft changed. Rebuild and verify again.')
  document.getElementById('exportState').textContent = ''
  document.getElementById('liveBoard').replaceChildren()
  document.getElementById('artifact').hidden = true
  shown = false
  readout()
})
document.addEventListener('change', async (e) => {
  if (e.target.id !== 'projectFile' || !e.target.files.length) return
  const f = e.target.files[0],
    status = document.getElementById('restoreState')
  try {
    if (f.size > 50000) throw Error()
    const obj = restore(await f.text())
    if (!status.isConnected) return
    sessions.set(obj.s.queue ? 'dispatch' : obj.j + '-' + obj.t, obj.s)
    const hash = route(0, obj.j, obj.t, !!obj.s.queue)
    if (location.hash === hash)
      window.dispatchEvent(new HashChangeEvent('hashchange'))
    else location.hash = hash
    const announce = () => {
      const target = document.getElementById('restoreState')
      if (!target || s !== obj.s) return
      target.textContent = obj.s.queue
        ? 'Dispatch assignment loaded. Verify your work before handing it off.'
        : 'Draft restored. Build and verify again. The project uses original records. Data edits travel in the standalone HTML.'
      const resume = document.createElement('button')
      resume.type = 'button'
      resume.className = 'outline'
      resume.dataset.lab = 'jump'
      resume.textContent = 'Continue to your instruction'
      resume.setAttribute('aria-describedby', 'restoreState')
      target.after(resume)
      resume.focus()
    }
    if (s === obj.s) announce()
    else window.addEventListener('hashchange', announce, { once: true })
  } catch {
    status.textContent =
      'Could not open this project. Check its format, size and revision.'
  }
})
let getRows
document.addEventListener('click', (e) => {
  if (
    e.target.closest(
      '#liveBoard [data-board="apply"],#liveBoard [data-board="restore"],#liveBoard [data-board="rowedit"]',
    )
  )
    invalidate('Working data changed. Verify the original fixture again.')
  const action = e.target.closest('[data-lab]')?.dataset.lab
  if (!action) return
  e.preventDefault()
  const $ = (id) => document.getElementById(id),
    p = assignment(j, s)
  const move = (id) => {
    $(id).focus({ preventScroll: true })
    $(id).scrollIntoView({ block: 'start' })
  }
  if (action === 'jump' || action === 'back') return move('activity')
  if (action === 'reset' && confirm('Discard this case in this tab?')) {
    if (s.queue) sessions.set('dispatch', { ...blank(), queue: s.queue })
    else sessions.delete(j + '-' + t)
    window.dispatchEvent(new HashChangeEvent('hashchange'))
  }
  if (action === 'drill' || action === 'worked') {
    sessions.set(j + '-' + t, action === 'drill' ? blank() : workedProject(j))
    window.dispatchEvent(new HashChangeEvent('hashchange'))
    return
  }
  if (action === 'freeze') {
    invalidate('Draft changed. Verify again.')
    s.first = s.goal
    $('compareBrief').textContent = s.first
      ? 'Earlier wording · ' + s.first
      : 'Write a draft first.'
  }
  if (action === 'prompt')
    download(p.path + '-work-order.txt', prompt(j, t, s), 'text/plain')
  if (action === 'project')
    download(
      p.path + '-project.json',
      JSON.stringify(
        { revision: s.queue ? 2 : 1, j, t, s, verification: evidence() },
        null,
        2,
      ),
      'application/json',
    )
  if (action === 'render') {
    if (s.queue && (!s.guess.trim() || !s.flags.trim())) {
      $('courseResult').textContent =
        'Predict the mean and priority IDs before building.'
      return move('courseResult')
    }
    invalidate('Rebuilt. Inspect the result and verify again.')
    $('artifact').hidden = false
    shown = true
    $('exportState').textContent = ''
    getRows = mountBoard($('liveBoard'), sample(j, t, s))
    move('artifact')
  }
  if (action === 'html' && shown) {
    const rows = getRows()
    if (!rows) {
      $('exportState').textContent =
        'Apply valid records or restore the sample before export.'
      return
    }
    download(p.path + '.html', html({ ...sample(j, t, s), rows }), 'text/html')
    $('exportState').textContent =
      'HTML exported with the applied data. Current filters and simulated decisions are temporary.'
  }
  if (action === 'check') {
    const errs = review(j, t, s),
      issues = k === 4 ? errs.flat() : errs[k]
    if (k === 4 && !shown)
      issues.push('Build the dashboard and inspect the output.')
    if (
      k === 4 &&
      shown &&
      JSON.stringify(getRows()) !== JSON.stringify(sample(j, t, s).rows)
    )
      issues.push(
        'Restore the original register for verification. Export edited data separately.',
      )
    if (k === 4) {
      checks.set(s, issues.length ? 'retry' : 'passed')
      $('fixtureState').textContent =
        'Original fixture · ' +
        evidence().fixture +
        '. Human review pending. A saved check is historical. Verify again after opening.'
    }
    $('courseResult').innerHTML = issues.length
      ? '<h3>Revise and retry</h3><ul>' +
        issues.map((x) => '<li>' + esc(x) + '</li>').join('') +
        '</ul>'
      : `<h3>${k === 4 ? 'Fixture and configuration checks passed' : 'Structure check passed'}</h3><p>${chapters[k].check} A person still needs to assess your wording and reasoning.</p>`
    move('courseResult')
  }
})
