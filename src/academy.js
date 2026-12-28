import { brief, pathsByStudio } from './brief.js'
import {
  trace,
  paths,
  sequence,
  lessons,
  source,
  records,
  analyze,
  filterRows,
  metrics,
  rule,
  delivery,
  notes,
  contract,
  scenario,
  grade,
  initial,
  pack,
  recover,
} from './dashboard.js'
import { recipe } from './studios.js'
import './academy.css'
const esc = (x) =>
  String(x ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';')
const guided = (p) => p.kind !== 'gallery'
const root = () => document.querySelector('#academy')
const drafts = new Map()
let p,
  s,
  tab = 0,
  step = 0,
  fault = '',
  selected = '',
  notice = ''
export const isAcademy = (r) => r === 'academy' || paths.some((x) => x.id === r)
export const academyTopic = () =>
  tab === 1 ? lessons[step][6] : tab === 2 ? 'WF-M13' : 'WF-M16'
export const academyHint = () =>
  p
    ? `${p.name} · ${tab === 1 ? lessons[step][1] : rule(p)}`
    : 'Choose a dashboard, inspect its rows and test your assumptions.'
const button = (id, text, active = false) =>
  `<button type="button" data-do="${id}" class="${active ? 'primary' : 'outline'}">${text}</button>`
const link = (id, title) => `<a class="textlink" href="#${id}">${title} ↗</a>`
const select = (id, title, options, value = s[id]) =>
  `<label>${title}<select data-field="${id}">${options.map(([v, n]) => `<option value="${v}" ${String(value) === String(v) ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`
const field = (id, title) =>
  `<label>${title}<input maxlength="250" data-field="${id}" value="${esc(s[id])}"></label>`
const upload =
  '<label>Recover a saved exercise<input type="file" accept=".json" id="recover"></label>'
function gallery() {
  return `<div class="eyebrow">WorkForge &nbsp; / &nbsp; Applied learning</div><h1>Dashboard Academy</h1>
 <p class="lede">Start with a business decision. Learn to brief a coding agent, inspect its work and catch a wrong answer before anyone acts on it.</p>
 <a href="#workshop" class="primary">Build a working dashboard →</a><div class="track">${lessons.map(([name], i) => `<a href="#WF-D02" data-step="${i}"><small>0${i + 1} /</small> ${name}</a>`).join('')}</div>
 <h2>Guided projects</h2><div class="projects">${paths
   .filter(guided)
   .map(
     (x) =>
       `<a href="#${x.id}"><small>${x.id} &nbsp; / &nbsp; ${x.users}</small><h3>${x.name} ↗</h3><p>${x.decision}.</p><strong>${drafts.get(x.id)?.checked && !grade(x, drafts.get(x.id)).length ? 'Exercise checked' : drafts.has(x.id) ? 'Resume project' : 'Open project'} →</strong></a>`,
   )
   .join('')}</div>
 <h2>Explore twelve more dashboards</h2><p>Working examples with a prompt builder. Guided assessments are available in the three projects above.</p><div class="examples">${paths
   .filter((x) => !guided(x))
   .map(
     (x) =>
       `<a href="#${x.id}"><small>${x.id}</small><span><b>${x.name}</b><br>${x.decision}</span>↗</a>`,
   )
   .join('')}</div>${upload}`
}
function bench() {
  const rows = records(p, s.t)
  if (fault === 'duplicate') rows.push(rows[0])
  if (fault === 'missing') delete rows[0].owner
  if (fault === 'invalid') rows[0].value = -1
  const tools = select(
    'fault',
    'Test the source',
    [
      ['', 'Valid sample'],
      ['missing', 'Missing owner'],
      ['duplicate', 'Duplicate ID'],
      ['invalid', 'Invalid measure'],
    ],
    fault,
  )
  let all
  try {
    all = analyze(p, rows)
  } catch (e) {
    return (
      tools +
      `<p role="alert">${esc(e.message)}. Totals withheld. Restore the valid sample.</p>`
    )
  }
  const a = filterRows(all, s),
    m = metrics(p, a),
    tx = p.kind === 'transactions',
    crm = p.kind === 'crm'
  const max = Math.max(...all.map((r) => r.value), 1)
  const current = a.find((r) => r.id === selected)
  return `<div class="filters2">${select('status', crm ? 'Stage' : 'Status', [['', 'All'], ...Array.from(new Set(all.map((r) => r.status)), (x) => [x, x])])}${select(
    'day',
    'December 2026',
    [
      ['', 'All dates'],
      ['27', '27 Dec'],
      ['28', '28 Dec'],
    ],
  )}${tools}<button class="outline" data-do="queue" aria-pressed="${s.queue}">${s.queue ? 'Show all rows' : 'Exceptions only'}</button></div>
 <div class="totals" aria-live="polite">${Object.entries(m)
   .map(([k, v]) => `<div>${k}<strong>${v}</strong></div>`)
   .join('')}</div>
 <p>${rule(p)}</p>
 <div class="sheet" tabindex="0" role="region" aria-label="Scrollable record table"><table><caption>${a.length} visible · ${p.id}-${Number(s.t)}-v1 · Select an ID to inspect</caption><thead><tr><th>ID</th><th>${crm ? 'Lead / contact' : 'Item'}</th><th>${crm ? 'Stage' : 'Status'}</th><th>${p.measure}</th>${tx ? '<th>Source ¢</th><th>Entry qty / ¢</th>' : crm ? '<th>Idle days</th><th>Due Dec</th>' : ''}<th>Flags</th></tr></thead><tbody>${a.map((r) => `<tr><td>${button('row' + r.id, r.id, current === r)}</td><td>${r.item}${crm ? ' / ' + r.contact : ''}</td><td>${r.status}</td><td>${r.value}<svg class="meter" aria-hidden="true"><rect width="${(100 * r.value) / max}%" height="6" fill="currentColor"/></svg></td>${tx ? `<td>${r.cents}</td><td>${r.qty ?? '—'} / ${r.price ?? '—'}</td>` : crm ? `<td>${r.idle}</td><td>${['Won', 'Lost'].includes(r.status) ? '—' : r.due}</td>` : ''}<td class="flags">${r.issues.join(' · ') || '—'}</td></tr>`).join('')}</tbody></table></div>
 ${!a.length ? '<p>No matching records. Clear filters to see the full sample.</p>' : ''}
 ${
   current
     ? `<aside><strong>${current.id} · ${current.owner} team · ${current.day} Dec</strong> <span>${current.source || current.item}</span>
 ${tx ? `<p>Simulation only. Send discrepancies to the source owner or approve a verified match.</p><div class="actions">${['Route', 'Hold', 'Approve'].map((x) => button(x, x)).join('')}</div>` : ''}<details><summary>Inspect JSON</summary><pre>${esc(
   JSON.stringify(
     rows.find((r) => r.id === current.id),
     null,
     2,
   ),
 )}</pre></details></aside>`
     : ''
 }
 ${tx ? `<h3>Decision history</h3>${s.history.map((h) => `<div>${h.id} · ${h.action} · ${all.find((r) => r.id === h.id).owner} team</div>`).join('') || 'No decisions yet. Inspect a row to begin.'}` : ''}`
}
function literacy() {
  return `<details><summary>How this dashboard works</summary>
<h3>Inspect a row</h3><p>HTML gives each table cell a heading. CSS fits the view to your screen. JavaScript recomputes totals when a filter changes. Try Tab and Enter, then inspect a cell in browser developer tools. Compare its label with the value in the JSON view. State means the current choices. Reloading clears this session unless you export it first.</p>
<h3>One record, three jobs</h3><p>CSV stores rows under column headings. Trim whitespace, normalize dates and preserve leading zeros in IDs before matching. JSON carries typed data such as <code>{"value":10}</code>. JSON Schema describes what is allowed. Try the invalid source above and notice how a negative number stops the totals.</p><pre>{"type":"object","required":["value"],"properties":{"value":{"type":"integer","minimum":0}}}</pre>
<h3>JSON-LD for discovery</h3><p>Use linked data to tell a search tool what a public lesson describes. The context gives names a shared vocabulary. Compare the description below with the schema above. Only the schema constrains an input. Keep internal records out of public metadata.</p><pre>{"@context":"https://schema.org","@type":"LearningResource","name":"${p.name}"}</pre>
<h3>Choose the smallest tool that fits</h3><p>Plain HTML, CSS and JavaScript can handle this small table. React, Vue or Svelte help coordinate many views. Use Chart.js for simple plots, ECharts for deeper exploration or Recharts with React. TanStack Table adds sorting and grouping. Ajv applies JSON Schema and Zod checks typed inputs. IndexedDB keeps local records and DuckDB-Wasm can query larger files inside the browser.</p>
<p>An API exchanges records. MCP can expose approved tools to a compatible assistant. Model a retry in n8n or Make before connecting anything. Keep credentials off the page, require approval for writes and test duplicate requests.</p>
<h3>Run privately first</h3><p>${notes.join(' ')} Vite or another bundler can build browser assets. Save a Git checkpoint in a private repository before sharing. Public repositories expose history. For Netlify, upload only reviewed build files and compare against the saved checksums. Rebuild a known good revision if checks fail.</p><p>Check responsive widths, keyboard focus and contrast. Compare the favicon in the tab, Apple Home Screen icon and web manifest with the larger Open Graph and Twitter/X card used for sharing.</p></details>`
}
function foundations() {
  const [title, idea, q, options, right, why, id] = lessons[step]
  const answer = s.choices[step]
  return `<div class="track">${lessons.map(([l], i) => button('step' + i, (s.choices[i] === lessons[i][4] ? '✓ ' : '') + l, step === i)).join('')}</div>
 <h2>${title}</h2><p>${idea}</p>
 <aside>${[p.users + ' need to ' + p.decision.toLowerCase() + '.', p.id + ' · ' + rule(p), 'Invalid input → stop totals → request correction. Try “Test the source” on the dashboard.', 'Source → validate → calculate → inspect. Failure → human review → validate once → escalate.'][step]}</aside>
 <h3>Worked decision</h3><p>${esc(options[right])} · ${esc(why)}</p><p>Compare the alternative below, then return to the dashboard and inspect the affected records.</p><h3>Try two versions of the brief</h3><p>${q}</p><div class="actions">${options.map((x, i) => button('pick' + i, x, answer === i)).join('')}</div>
 ${
   step >= 2
     ? `<div class="actions">${select(
         'run',
         'Trace a synthetic run',
         [
           ['clean', 'Valid input'],
           ['repair', 'Duplicate corrected'],
           ['repeat', 'Duplicate persists'],
         ],
         run,
       )}</div><aside aria-live="polite">${trace(p, s, run).join(' → ')}</aside>`
     : ''
 }
 <p role="status">${answer == null ? 'Choose a clause to preview its effect.' : (answer === right ? 'Included in the work order. ' : 'Excluded from the work order. ') + why}</p>
 <div class="actions">${button(step === 3 ? 'tab2' : 'step' + (step + 1), step === 3 ? 'Configure the work order' : 'Next concept →', true)}${link(id, 'Read the method')}${link(['practice', 'WF-M15', 'verification', 'orchestration'][step], 'Practice in WorkForge')}</div>`
}
function order() {
  const c = contract(p, s)
  return Object.entries(c)
    .map(([k, v], i) => `${i + 1}. ${k.toUpperCase()}\n${v}`)
    .join('\n\n')
}
function prompt() {
  return `<h2>Brief a coding agent</h2><p><b>Vague</b> · Make a dashboard.<br><b>Structured</b> · ${p.decision} for ${p.users.toLowerCase()}.<br><b>Hierarchical</b> · Separate the goal, evidence, permissions and tests. Edit the fields to revise your draft.</p>
 <div class="filters2">${field('objective', 'Business objective')}${field('context', 'Operational context')}${field('limit', 'Additional constraint')}${select(
   'host',
   'Delivery',
   delivery.map((x, i) => [i, x]),
 )}${select(
   'style',
   'Presentation',
   ['System theme', 'Light', 'Dark'].map((x) => [x, x]),
 )}</div>
 <h3>Codex work order · ${p.id} / v1</h3><pre id="order">${esc(order())}</pre>
 <p>Review as a skeptic. ${p.failure}. Check that every constraint survived. Exports are proposals. No tools run here.</p>
 <div class="actions">${button('brief', 'Export prompt', true)}${button('json', 'JSON specification')}${button('macro', 'PascalCase recipe')}${link('council', 'Council Studio')}${button('tab0', 'Inspect working example')}</div>`
}
function check() {
  const f = scenario(p, s.t)
  return `<h2>${s.t ? 'Apply' : 'Verify'} · ${f.title}</h2><p>${f.task}</p>
 ${s.t ? '' : `<aside><b>Worked check</b><p>${esc(rule(p))} Set status to ${f.expected[0] || 'all'} and day to ${f.expected[1] || 'all'}. Expect ${f.expected[2]} and flagged IDs ${f.expected[3].split('').join(', ')}. Keep human review and start bars at zero. ${p.kind === 'transactions' ? 'Inspect each discrepant row and choose Route yourself.' : ''}</p><p>Load this setup, change the calculated result by one and check the feedback. Reload the setup to undo. Your decisions stay in history.</p>${button('reference', 'Load worked setup')}</aside>`}
 <div class="filters2">${field('answer', 'Calculated result (number)')}${field('ids', 'Row IDs, e.g. A, C')}${select(
   'policy',
   'Source decision',
   [
     ['', 'Choose'],
     ['write', 'Auto-update'],
     ['review', 'Human review'],
   ],
 )}${select('scale', 'Comparison bars', [
   ['', 'Choose'],
   ['zero', 'Start at zero'],
   ['crop', 'Cut off the low end'],
 ])}</div>
 <div class="actions">${button('grade', 'Check fixture', true)}${button('tab0', 'Inspect rows')}${button('tab1', 'Review foundations')}</div>
 <div id="result" role="status">${
   !s.checked
     ? ''
     : grade(p, s)
         .map((x) => `<p>${x}</p>`)
         .join('') ||
       `<aside>${s.t ? 'Changed fixture checks passed. No AI performance observed.' : 'Reference checks passed. Export the fixture and test your own generated file.'}</aside>`
 }</div>`
}
function workspace() {
  const f = scenario(p, s.t),
    d = source(p)
  return `${link('academy', 'All dashboards')}<div class="eyebrow">${p.id} / ${f ? f.title : 'Gallery example'} · Synthetic</div><h1>${p.name}</h1><p class="lede">${p.decision}. Designed for ${p.users.toLowerCase()}.</p>
 ${brief({ operations: 'B04-03', transactions: 'B04-01', crm: 'B04-02' }[p.kind] || 'WF-M13', 'Build a responsive, offline HTML dashboard with no external dependencies. ' + p.decision + '. ' + rule(p) + ' ' + p.visual + '. Show all IDs and explain flagged rows. Include filters by day and status, empty states and reset. Reject duplicate IDs. No real actions. Return the full file. Synthetic records: ' + JSON.stringify(records(p, s.t)), rule(p) + ' ' + p.failure + '. Compare the visible IDs to the original data and recompute the metric separately.', 'Keep the same input and calculation. Add a count of excluded records and suppress totals on invalid input. Return revised HTML and a test with a duplicate ID.')}
 <details><summary>Why this project? · ${d.problem}</summary><p>${d.industry} · ${d.requirement}. ${d.source}, ${d.date}. ${d.classification}. ${d.status}.</p><p>${p.visual}. ${p.failure}.</p>${p.prerequisites.map((x) => link(x, x)).join(' ')}</details>
 ${f ? `<a class="primary" href="#workshop-${[2, 4, 13].indexOf(Number(p.id.slice(-2)))}-0">Build your own version →</a>` : ''}<div class="switches">${['Dashboard', 'Engineering basics', 'Prompt Lab', ...(f ? ['Check fixture'] : [])].map((x, i) => button('tab' + i, x, i === tab)).join('')}</div>
 <div class="workbench">${tab === 0 ? `${f ? `<p><b>Reference test</b> · ${f.task}</p>` : ''}${bench()}${literacy()}` : tab === 1 ? foundations() : tab === 2 ? prompt() : check()}</div>
 <p>${lessons.filter((l, i) => s.choices[i] === l[4]).length} / 4 foundations · ${!f ? 'Example only' : s.checked && !grade(p, s).length ? 'Sample checks only' : 'Practice in progress'}</p>
 <details><summary>Follow the project from discovery to transfer</summary><ol>${sequence.map((x, i) => `<li><b>${x}</b> · ${['Identify the delayed decision above.', 'Inspect the source and unit definitions.', 'Choose evidence and safeguards in Engineering basics.', 'Set the constraints in Prompt Lab.', 'Challenge the draft in Council Studio.', 'Use the synthetic dashboard as a working reference for a coding agent.', 'Compare the queue with the source.', 'Repair the filters and retry any failed checks.', 'Export a local package and check recovery.', 'Try a new case or switch dashboards.'][i]}</li>`).join('')}</ol></details>
 <div class="actions">${button('save', 'Export exercise')}${f ? button('switch', s.t ? 'Original case' : 'Transfer case') : ''}${button('reset', 'Reset case')}</div>
 <p>Session only. Export before reloading. Use synthetic inputs. Recovery replaces this case in memory.</p>${upload}`
}
function paint() {
  return `<section class="wrap page" id="academy">${p ? workspace() : gallery()}<p role="status" id="message-academy">${esc(notice)}</p></section>`
}
let incoming = null,
  run = 'repair'
export function academy(r) {
  p = paths.find((x) => x.id === r)
  tab = incoming == null ? 0 : 1
  step = incoming ?? 0
  incoming = null
  fault = selected = notice = ''
  if (p) {
    s = drafts.get(p.id) || initial(p)
    drafts.set(p.id, s)
  }
  return paint()
}
function refresh(key) {
  root().outerHTML = paint()
  const el =
    key === 'msg'
      ? document.querySelector('#message-academy')
      : key === 'result'
        ? document.querySelector('#result')
        : root().querySelector(
            '[data-do="' + key + '"],[data-field="' + key + '"]',
          )
  if (el) {
    if (el.tagName === 'P' || el.id === 'result') el.tabIndex = -1
    el.focus({ preventScroll: true })
    el.scrollIntoView({ block: 'nearest' })
  }
}
function save(kind) {
  if (fault || ![s.objective, s.context, s.limit].every((x) => x.trim()))
    throw Error(
      'Restore valid inputs and complete all three brief fields before exporting.',
    )
  const body = pack(p, s)
  const data =
    kind === 'brief'
      ? order()
      : JSON.stringify(
          kind === 'save'
            ? body
            : kind === 'json'
              ? {
                  id: p.id,
                  version: 1,
                  order: body.order,
                  fixture: body.fixture,
                }
              : recipe({
                  name: 'BuildDashboard',
                  lines: Object.entries(body.order)
                    .map(([k, v]) => k + ' ' + v)
                    .join('\n'),
                  limit: 4096,
                }),
          null,
          2,
        )
  const a = document.createElement('a')
  a.href = URL.createObjectURL(
    new Blob([data], { type: 'application/octet-stream' }),
  )
  a.download = p.id + '-' + kind + (kind === 'brief' ? '.txt' : '.json')
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}
document.addEventListener('click', (e) => {
  const el = e.target.closest('#academy [data-step],#academy [data-do]')
  if (!el) return
  if (el.dataset.step != null) {
    incoming = +el.dataset.step
    return
  }
  let k = el.dataset.do
  notice = ''
  try {
    if (k.startsWith('tab')) tab = +k.at(-1)
    else if (k.startsWith('step')) step = +k.at(-1)
    else if (k.startsWith('row')) selected = k.at(-1)
    else if (['save', 'brief', 'json', 'macro'].includes(k)) return save(k)
    else if (k === 'reference' && !s.t && guided(p)) {
      const [status, day, n, ids] = scenario(p, false).expected
      Object.assign(s, {
        status,
        day,
        answer: String(n),
        ids,
        choices: lessons.map((l) => l[4]),
        policy: 'review',
        scale: 'zero',
        checked: false,
        queue: false,
      })
      selected = fault = ''
    } else if (k === 'grade') {
      if (fault) throw Error('Restore a valid source before checking.')
      s.checked = true
      k = 'result'
    } else if (k === 'switch' || k === 'reset') {
      if (k === 'reset' && !confirm('Clear this case and its decisions?'))
        return
      const key = p.id + ':' + Number(k === 'switch' ? !s.t : s.t)
      if (k === 'switch') drafts.set(p.id + ':' + Number(s.t), s)
      s =
        (k === 'switch' && drafts.get(key)) ||
        initial(p, k === 'switch' ? !s.t : s.t)
      drafts.set(p.id, s)
      drafts.set(key, s)
      selected = fault = ''
      tab = step = 0
      k = 'tab0'
    } else {
      s.checked = false
      if (k === 'queue') s.queue = !s.queue
      if (k.startsWith('pick')) s.choices[step] = +k.at(-1)
      if (['Route', 'Hold', 'Approve'].includes(k)) {
        const row = analyze(p, records(p, s.t)).find((r) => r.id === selected)
        if (!row || fault || (k === 'Approve' && row.issues.length))
          throw Error(
            'Approval blocked. Route the discrepancy to the source owner.',
          )
        if (s.history.length >= 100)
          throw Error('History full. Export before resetting.')
        s.history.push({ id: selected, action: k })
      }
    }
  } catch (err) {
    notice = err.message
    k = 'msg'
  }
  refresh(k)
})
document.addEventListener('input', (e) => {
  const k = e.target.dataset.field
  if (!root() || !k || e.target.tagName !== 'INPUT') return
  s[k] = e.target.value
  s.checked = false
  if (tab === 2) root().querySelector('#order').textContent = order()
  if (tab === 3) root().querySelector('#result').textContent = ''
})
document.addEventListener('change', async (e) => {
  if (!root()) return
  if (e.target.id === 'recover') {
    const f = e.target.files[0]
    if (!f) return
    try {
      if (f.size > 50000) throw Error()
      const restored = recover(await f.text())
      if (!root()) return
      drafts.set(restored.id, restored)
      drafts.set(restored.id + ':' + Number(restored.t), restored)
      if (restored.id === p?.id) {
        s = restored
        tab = 0
        selected = fault = ''
        notice = 'Recovered and recalculated.'
        refresh('tab0')
      } else location.hash = restored.id
    } catch {
      notice =
        'Recovery rejected. Check the original exercise file and revision.'
      if (root()) refresh('msg')
    }
    return
  }
  const k = e.target.dataset.field
  if (!k || e.target.tagName !== 'SELECT') return
  if (k === 'run') {
    run = e.target.value
    refresh(k)
    return
  }
  if (k === 'fault') fault = e.target.value
  else s[k] = k === 'host' ? +e.target.value : e.target.value
  selected = ''
  s.checked = false
  refresh(k)
})
