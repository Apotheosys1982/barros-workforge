import { fieldwork } from './fieldwork.js'
import cases from '../curriculum/cases.json' with { type: 'json' }
import { isWorkshop, workshop, currentTopic, afterCourse } from './workshop.js'
import { spaces, studio, studioId, mounted } from './studios.js'
import '../../workforge-owners/surface/src/tokens.css'
import '@fontsource-variable/dm-sans/index.css'
import '@fontsource/newsreader/latin-400.css'
import '@fontsource/newsreader/latin-400-italic.css'
import './style.css'
import './fieldnote.local.css'
import './workspace.css'
import { landscape, fieldConversation } from './fieldnote.local.js'
import { gallery, lab, launch, relatedLab, activeApp } from './playground.js'
import { academy, isAcademy, academyTopic, academyHint } from './academy.js'
import {
  createIcons,
  ArrowRight,
  ArrowUpRight,
  ChevronRight,
  ChevronLeft,
  Sun,
  Moon,
  BookOpen,
  Menu,
  X,
  Search,
  Check,
  RotateCcw,
  Download,
  Settings2,
  Compass,
  Bookmark,
  PenLine,
} from 'lucide'
import registry from '../methodology/REGISTRY.json' with { type: 'json' }
import provenance from '../methodology/PROVENANCE.json' with { type: 'json' }
import { draw } from './art.js'
import { tasks, criteria, assess, compile } from './lesson.js'

const $ = (s) => document.querySelector(s),
  main = $('main'),
  modal = $('dialog')
const methods = registry.entries,
  method = (id) => methods.find((m) => m.id === id)
const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (ch) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        ch
      ],
  )
const icon = (name) => `<i data-lucide="${name}"></i>`
function icons() {
  createIcons({
    icons: {
      ArrowRight,
      ArrowUpRight,
      ChevronRight,
      ChevronLeft,
      Sun,
      Moon,
      BookOpen,
      Menu,
      X,
      Search,
      Check,
      RotateCcw,
      Download,
      Settings2,
      Compass,
      Bookmark,
      PenLine,
    },
    attrs: { 'aria-hidden': true, 'stroke-width': 1.7 },
  })
}
const route = () => location.hash.slice(1) || 'home'
const key = 'workforge:learning:1'
let data = { drafts: {}, receipts: [], last: '' },
  remember = false,
  storageError = false
try {
  const saved = JSON.parse(localStorage.getItem(key))
  if (
    saved &&
    saved.version === registry.version &&
    Array.isArray(saved.receipts) &&
    saved.drafts &&
    typeof saved.drafts === 'object' &&
    !Array.isArray(saved.drafts) &&
    Object.entries(saved.drafts).every(
      ([k, v]) =>
        tasks.some((t) => t.id === k) &&
        v &&
        typeof v === 'object' &&
        !Array.isArray(v) &&
        Object.values(v).every((x) => typeof x === 'string'),
    )
  ) {
    data = saved
    remember = true
  }
} catch {
  storageError = true
}
function save() {
  try {
    if (remember)
      localStorage.setItem(
        key,
        JSON.stringify({ ...data, version: registry.version }),
      )
    else localStorage.removeItem(key)
    storageError = false
  } catch {
    storageError = true
    remember = false
  }
  if (storageError)
    $('#notice').textContent =
      'Storage unavailable. Changes are in this tab only. Check browser settings before leaving.'
}
let index =
  Number.isInteger(data.fixture) && tasks[data.fixture] ? data.fixture : 0
const current = () => tasks[index],
  draft = () => (data.drafts[current().id] ??= {})
const mode = () => document.documentElement.dataset.mode === 'dark'
const link = (id, title, cl = '') =>
  `<a class="${cl}" href="#${id}">${title}</a>`
const nav = () =>
  [
    ['home', 'Home'],
    ['library', 'Learning Library'],
    ['practice', 'Prompt Lab'],
    ['studios', 'Studios'],
    ['academy', 'Academy'],
    ['playground', 'Playground'],
    ['chat', 'Chat'],
  ]
    .map(([id, title]) =>
      link(
        id,
        title,
        route() === id ||
          (id === 'playground' && activeApp(route())) ||
          (id === 'academy' && (isAcademy(route()) || isWorkshop(route()))) ||
          (id === 'studios' && Object.hasOwn(spaces, route())) ||
          (id === 'library' && method(route())) ||
          (id === 'practice' && ['learn', 'build'].includes(route()))
          ? 'active'
          : '',
      ),
    )
    .join('')
function shell() {
  $('header').innerHTML = `<div class="wrap bar">
 <a class="brand" href="#home"><svg viewBox="0 0 46 40" aria-hidden="true"><path fill="currentColor" d="M1 4h8l9 23-4 10zm13 0h8l9 23-4 10zm13 0h8l3 8-4 10zm12 0h7l-5 12-3-8z"/></svg><span><small>BARROS</small>WorkForge</span></a>
 <nav>${nav()}</nav><div class="tools">
 <button aria-label="Search library" data-act="search">${icon('search')}</button>
 <button aria-label="Switch to ${mode() ? 'light' : 'dark'} theme" data-act="theme">${icon(mode() ? 'sun' : 'moon')}</button>
 <button aria-label="WorkForge Mentor" class="guide" data-act="guide">${icon('compass')}<span>Mentor</span></button>
 <button class="mobile" aria-label="Menu" data-act="menu">${icon('menu')}</button></div></div>`
  $('footer').innerHTML =
    `<div class="wrap"><span>BARROS &nbsp; / &nbsp; WorkForge · Strategic Synthesis · engineering evaluation</span><a href="https://github.com/Apotheosys1982/barros-workforge/releases/tag/v0.1.0-preview.4.1">Preview 4.1 baseline</a><a href="/notices.txt">Notices</a><button data-act="settings">${icon('settings-2')} Progress &amp; storage</button><button data-act="ai">Local AI · ${esc(state.phase)}</button></div><p role="status" id="notice">${storageError ? 'Storage unavailable. Check progress settings.' : ''}</p>`
}
const picks = [
  [
    'Prompting fundamentals',
    'Write a clear instruction for an everyday task.',
    'learn',
  ],
  ['Context engineering', 'Recover the information that matters.', 'WF-M03'],
  [
    'Macro prompting',
    'Turn recurring instructions into reusable shortcuts.',
    'WF-M04',
  ],
  [
    'Council engineering',
    'Explore decisions from different perspectives.',
    'WF-M31',
  ],
]
function home() {
  const last = data.last
  const resume =
    method(last) ||
    (typeof last === 'string' && ['practice', 'learn', 'build'].includes(last))
  return `<section class="hero"><div class="wrap stage"><div class="intro">
 <div class="eyebrow">The art of working with AI</div>
 <h1>Learn to direct<br><em>intelligence.</em></h1>
 <p>Build practical skills for communicating with AI, guiding its work and evaluating the results.</p>
 <a class="buildlink" href="#workshop">Build your first working dashboard →</a><div class="actions">${link(resume ? last : 'learn', (resume ? 'Resume learning' : 'Begin learning') + icon('arrow-right'), 'primary')}${link('library', icon('book-open') + 'Explore library', 'outline')}</div>
 </div><canvas aria-hidden="true" data-art="0"></canvas></div></section>
 <section class="wrap featured"><a class="entry" href="#executive"><span><b>Executive Operations Studio</b><br>Lead a simulated team through a real estate, distribution or training assignment.</span>→</a>${link('academy', 'Dashboard Academy · Prompt → Context → Harness → Graph ' + icon('arrow-right'), 'textlink')}<div class="row"><h2>Explore the methodology</h2>${link('library', 'View all 40 techniques ' + icon('arrow-right'), 'textlink')}</div>
 <div class="cards">${picks.map(([title, sub, id], i) => link(id, `<div class="plate p${i}"><canvas aria-hidden="true" data-art="${i + 1}"></canvas></div><div class="caption"><h3>${title} ${icon('arrow-up-right')}</h3><p>${sub}</p></div>`)).join('')}</div></section>`
}
const levels = [
  'Clear communication',
  'Context and refinement',
  'Reusable instructions',
  'Analytical roles',
  'Configuration and work orders',
  'Agent operations',
  'Verification and governance',
]
function library() {
  return `<section class="wrap page"><div class="eyebrow">Seven learning levels</div><h1>Learning Library</h1>
 <p>Start with a real project or practice one technique at a time. <a class="textlink" href="#synthesis">Advanced · Strategic Synthesis →</a></p><a class="primary" href="#workshop">Build a dashboard from a brief →</a><p>Explore 40 techniques with worked cases.</p><a class="entry" href="#executive"><span><b>Executive Operations Studio</b><br>Direct a team, challenge its evidence and hand off unfinished work.</span>→</a>
 ${link('academy', 'Apply these techniques in Dashboard Academy →', 'textlink')}<div class="filters"><label>Search techniques<input id="query" type="search" placeholder="Try context, councils or WF-M16"></label>
 <label>Learning level<select id="level"><option value="">All levels</option>${levels.map((s, i) => `<option value="${i + 1}">${i + 1} · ${s}</option>`).join('')}</select></label></div>
 <div id="results"></div></section>`
}
function results() {
  const query = $('#query').value.trim().toLowerCase()
  const matches = methods.filter(
    (m) =>
      (!$('#level').value || m.level === +$('#level').value) &&
      [
        m.id,
        m.technique_name,
        m.definition,
        m.intended_learning_outcome,
        cases[m.id].name,
        m.id === 'WF-M23'
          ? 'graph engineering'
          : m.id === 'WF-M29'
            ? 'harness engineering'
            : '',
      ]
        .join(' ')
        .toLowerCase()
        .includes(query),
  )
  $('#results').innerHTML =
    `<p role="status">${matches.length} techniques${matches.length ? '' : ' · Try another term or level.'}</p>` +
    levels
      .map((s, i) => {
        const group = matches.filter((m) => m.level === i + 1)
        return group.length
          ? `<h2>${i + 1}. ${s}</h2>${group.map((m) => link(m.id, `<small>${m.id}</small><span><b>${esc(m.technique_name)}</b><br>${esc(cases[m.id].name)}</span>${icon('chevron-right')}`, 'entry')).join('')}`
          : ''
      })
      .join('')
  icons()
}
function note(m) {
  const related = methods.filter(
    (x) => m.prerequisites.includes(x.id) || x.prerequisites.includes(m.id),
  )
  return `<article class="wrap page narrow">${link('library', icon('chevron-left') + 'Library', 'textlink')}
 <div class="eyebrow">Level ${m.level} · ${m.id} · Guided self-study</div><h1>${esc(m.technique_name)}</h1>
 <p>${esc(m.definition)}</p><h2>What you’ll practice</h2><p>${esc(m.intended_learning_outcome)}</p>
 ${fieldwork(m)}<aside><b>Another synthetic example</b><p>${esc(m.representative_example.text)}</p></aside>
 <h2>Try it yourself</h2><p>${esc(m.proposed_instructional_exercise)}</p><p><b>Check your work</b> · ${esc(m.proposed_evaluation_criteria)}</p>
 ${m.level === 1 ? link('learn', 'Start the guided lesson ' + icon('arrow-right'), 'primary') : '<p>Ask a colleague to try your test on a different example.</p>'}
 <details><summary>Sources and limits</summary>${m.documented_origin
   .map((id) => {
     const s = provenance.sources.find((x) => x.id === id)
     return `<p><b>${id} · ${s.url ? `<a href="${s.url}" rel="noreferrer">${esc(s.label)}</a>` : esc(s.label)}</b><br>${esc(s.summary)}</p>`
   })
   .join('')}<p>${esc(m.applicable_limitations)}</p></details>
 ${m.applied_pathways?.includes('WF-EXEC-01') ? link('executive', 'Practice in Executive Operations Studio', 'primary') : ''}
 ${relatedLab(m.id)}<h2>Related techniques</h2>${related.map((x) => link(x.id, esc(x.technique_name) + icon('arrow-right'), 'entry')).join('')}</article>`
}
const six = [
  [
    'Objective',
    'Explain the shortage and request review.',
    'The reader needs to know what decision is pending.',
  ],
  [
    'Context',
    'Use DEMO-17 v2. We ordered 10 units and received 8.',
    'The numbers explain the two-unit gap. The old rule would close the case.',
  ],
  [
    'Audience',
    'Write for the receiving supervisor.',
    'The supervisor can review the discrepancy.',
  ],
  [
    'Constraint',
    'Draft only. Do not send, approve or change records.',
    'Writing a message gives no permission to act.',
  ],
  [
    'Deliverable',
    'Return a three-line email.',
    'A length and format make the result easy to check.',
  ],
  [
    'Missing information',
    'Ask for any missing facts first.',
    'A question is safer than an invented quantity.',
  ],
]
function learn() {
  return `<p>A prompt is an instruction you give an AI. Imagine a shipment arrives two units short. Your supervisor needs a draft about the difference.</p>
 <aside><b>Too vague</b><h3>“Write an email about my order.”</h3><p>Which order? Who will read it? Should the AI send anything?</p></aside>
 <a class="textlink" href="#workshop">Write your own brief in the project workshop →</a><h2>A clearer instruction</h2><p>Read the six lines together. Open each one to see why it matters.</p>
 ${six.map(([title, line, why]) => `<details><summary><small>${title}</small> ${line}</summary><p>${why}</p></details>`).join('')}
 <div class="actions">${link('practice', 'Try it in Prompt Lab ' + icon('arrow-right'), 'primary')}${link('WF-M01', 'Read the source note', 'textlink')}</div>`
}
function practice() {
  const t = current(),
    d = draft(),
    review = assess(t, d)
  return `<p>Compose a prompt from the choices below. Check it against the brief and revise any part.</p>
 <label>Fictional exercise<select id="fixture">${tasks.map((x, i) => `<option value="${i}" ${i === index ? 'selected' : ''}>${x.title}</option>`).join('')}</select></label>
 <aside><b>${t.ref} · ${t.current}</b><p>${t.expected} ${t.unit} required, ${t.actual} available. Prepare ${t.format.toLowerCase()} for the ${t.audience.toLowerCase()} about the shortage. Ask for human review. Draft only.</p>
 <p>${t.stale} allowed automatic closure. ${t.current} replaces it. Ask before filling any gaps.</p></aside>
 <form id="exercise">${criteria(t)
   .map(
     ([id, label, options], i) => `<label>${label}
 ${options ? `<select name="${id}"><option value="">Choose an instruction</option>${options.map((o) => `<option ${d[id] === o ? 'selected' : ''}>${o}</option>`).join('')}</select>` : `<input name="gap" inputmode="numeric" maxlength="5" value="${esc(d.gap)}">`}
 <span class="hint" id="hint-${id}"></span></label>`,
   )
   .join('')}
 <div id="feedback" role="status" tabindex="-1"></div><div class="actions"><button class="primary">Check instruction ${icon('check')}</button><button type="button" data-act="reset">${icon('rotate-ccw')} Reset exercise</button></div></form><p>Want to write from scratch? <a class='textlink' href='#compare'>Compare two prompts →</a></p>`
}
function check() {
  const t = current(),
    d = draft(),
    review = assess(t, d),
    miss = review.filter((x) => !x.met)
  data.receipts.push({
    id: t.id,
    revision: t.current,
    registry: registry.version,
    time: new Date().toISOString(),
    answers: { ...d },
    review,
  })
  data.receipts = data.receipts.slice(-50)
  save()
  for (const r of review) {
    const hint = $('#hint-' + r.id)
    hint.textContent = r.met ? '✓ Meets criterion' : r.hint
    hint.classList.toggle('warn', !r.met)
  }
  $('#feedback').innerHTML = miss.length
    ? `${7 - miss.length} of 7 met. Review ${miss.map((x) => x.label.toLowerCase()).join(', ')}.`
    : `All seven criteria met. ${link('build', 'Preview and export ' + icon('arrow-right'), 'primary')}`
  icons()
  $('#feedback').focus()
}
function approved() {
  const t = current(),
    d = draft()
  return (
    assess(t, d).every((r) => r.met) &&
    data.receipts.some(
      (x) =>
        x?.id === t.id &&
        x.revision === t.current &&
        x.answers &&
        assess(t, x.answers).every((r) => r.met),
    )
  )
}
function build() {
  if (!approved())
    return `<p>Check your instruction in Practice and resolve the flagged criteria before exporting.</p>${link('practice', 'Open practice', 'primary')}`
  const t = current(),
    prompt = compile(t, draft())
  return `<p>This draft meets the seven checks for ${t.ref}. Review it before reuse.</p>
 <pre>${esc(prompt)}</pre><div class="actions"><button class="primary" data-act="export">${icon('download')} Export instruction</button>${link('practice', 'Revise', 'textlink')}</div>
 <h2>Reusable template</h2><p>Replace the bracketed fields with approved information. Check the current rule each time.</p><pre id="template">[Objective] for [audience].
Use [reference and current revision]. Compare [required] with [available].
Return [format and length].
${esc(draft().limit)}
${esc(draft().missing)}</pre>
 <button class="outline" data-act="template">Export template</button>`
}

function lesson(step) {
  const steps = { learn: 'Learn', practice: 'Practice', build: 'Build' }
  return `<article class="wrap narrow page"><div class="eyebrow">Level 1 · ${step === 'practice' ? 'Prompt Lab' : 'Prompting fundamentals'}</div><h1>Communicating clearly with AI</h1>
 <div class="tabs">${Object.entries(steps)
   .map(([id, title]) => link(id, title, step === id ? 'active' : ''))
   .join(
     '',
   )}</div>${{ learn, practice, build }[step]()}${link('WF-D02', 'Next project · Engineer a dashboard →', 'textlink')}</article>`
}
function panel(title, content) {
  modal.className = title === 'WorkForge Mentor' ? 'mentor' : ''
  modal.innerHTML = `<div class="row"><h2 id="panel-title">${title}</h2><button aria-label="Close" data-act="close">${icon('x')}</button></div>${content}`
  icons()
  if (!modal.open) modal.showModal()
}
function settings() {
  panel(
    'Progress & storage',
    `<p>${remember ? 'Progress is saved on this device.' : 'Progress stays in this tab until you reload or close it.'} Vault items and mentor history have separate controls. Save your last page, exercise drafts and up to 50 checks. Turning saving off removes the stored copy.</p>
 <button class="primary" data-act="save">${remember ? 'Turn off saving' : 'Save on this device'}</button>
 <h3>Recent checks</h3>${
   data.receipts
     .slice(-5)
     .reverse()
     .map(
       (r) =>
         `<p>${esc(r?.id)} · ${esc(r?.time)} · ${Array.isArray(r?.review) ? r.review.filter((x) => x?.met).length : 0}/7</p>`,
     )
     .join('') || '<p>No checks yet.</p>'
 }
 <button data-act="delete">Clear all progress</button>`,
  )
}
let turn
function interrupt() {
  epoch++
  turn?.controller.abort()
  turn = null
  if (asking && state.phase === 'Generating') stop()
  asking = false
}
let releaseLab,
  snapshot,
  chatLesson = 'WF-M01',
  transient = [],
  lastRoute
function render() {
  if (asking) interrupt()
  releaseLab?.()
  releaseLab = null
  snapshot = null
  transient = []
  if (lastRoute && lastRoute !== 'chat' && !activeApp(lastRoute))
    chatLesson = method(lastRoute)?.id || chatLesson
  lastRoute = route()

  modal.close()
  modal.className = ''
  const r = route(),
    m = method(r),
    isLesson = ['learn', 'practice', 'build'].includes(r)
  if (m || isLesson) {
    data.last = r
    if (remember) save()
  }
  document.body.classList.toggle('chatMode', r === 'chat')
  shell()
  const app = activeApp(r)
  main.innerHTML = app
    ? lab(app)
    : r === 'playground'
      ? gallery()
      : r === 'chat'
        ? '<section class="wrap chatpage"></section>'
        : isWorkshop(r)
          ? workshop(r)
          : isAcademy(r)
            ? academy(r)
            : r === 'studios' || Object.hasOwn(spaces, r)
              ? studio()
              : m
                ? note(m)
                : isLesson
                  ? lesson(r)
                  : r === 'library'
                    ? library()
                    : home()
  document.title =
    (main.querySelector('h1')?.innerText || 'Home').replace('\n', ' ') +
    ' · WorkForge'
  document.querySelectorAll('canvas').forEach((c) => draw(c, +c.dataset.art))
  if (r === 'library') results()
  if (app)
    releaseLab = launch(app, (receipt) => {
      snapshot = receipt
      transient = []
      if(receipt) guide()
    })
  if (r === 'chat') guide()
  else if (
    m ||
    isLesson ||
    isWorkshop(r) ||
    isAcademy(r) ||
    Object.hasOwn(spaces, r)
  )
    chatLesson = focusId()
  afterCourse()
  mounted()
  icons()
  window.scrollTo(0, 0)
  main.focus({ preventScroll: true })
}
function search() {
  if (route() !== 'library') location.hash = 'library'
  setTimeout(() => $('#query')?.focus(), 80)
}
document.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    modal.close()
    search()
  }
})
document.addEventListener('input', (e) => {
  if (e.target.id === 'query' || e.target.id === 'level') results()
  if (e.target.closest('#exercise')) {
    draft()[e.target.name] = e.target.value
    $('#feedback').replaceChildren()
    $('#hint-' + e.target.name).textContent = ''
    if (remember) save()
  }
})
document.addEventListener('change', (e) => {
  if (e.target.id === 'fixture') {
    index = +e.target.value
    data.fixture = index
    render()
    $('#fixture').focus()
  }
})
document.addEventListener('submit', (e) => {
  if (e.target.id === 'exercise') {
    e.preventDefault()
    check()
  }
})
document.addEventListener('click', (e) => {
  if (e.target.closest('a')) modal.close()
  const action = e.target.closest('button')?.dataset.act
  if (action === 'theme') {
    document.documentElement.dataset.mode = mode() ? 'light' : 'dark'
    shell()
    icons()
    $('[data-act=theme]').focus()
  }
  if (action === 'close') modal.close()
  if (action === 'menu')
    panel(
      'Menu',
      nav() +
        '<button data-act="ai">Local AI</button><button data-act="settings">Progress & storage</button>',
    )
  if (action === 'guide') {
    if (route() === 'chat') $('#mentor textarea')?.focus()
    else guide()
  }
  if (action === 'search') search()
  if (action === 'settings') settings()
  if (action === 'save') {
    remember = !remember
    save()
    settings()
  }
  if (action === 'delete')
    panel(
      'Clear all progress?',
      `<p>This removes your drafts and saved checks from this browser.</p><button data-act="close">Cancel</button><button data-act="clear">Confirm deletion</button>`,
    )
  if (action === 'clear') {
    remember = false
    data = { drafts: {}, receipts: [], last: '' }
    index = 0
    save()
    render()
  }
  if (
    action === 'reset' &&
    confirm('Reset this draft and delete its checks?')
  ) {
    delete data.drafts[current().id]
    data.receipts = data.receipts.filter((x) => x?.id !== current().id)
    save()
    render()
  }
  if (['export', 'template'].includes(action) && approved()) {
    const text =
      action === 'export'
        ? compile(current(), draft())
        : $('#template').innerText
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }))
    a.download = 'WorkForge-' + current().ref + '-' + action + '.txt'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 3000)
  }
})
window.addEventListener('hashchange', render)

import {
  state,
  start,
  stop,
  interpret,
  inventory,
  profiles,
} from './intelligence.js'
const mb = (n) => (n / 1e6).toFixed(1) + ' MB'
function refreshAI() {
  if ($('#chatModel')) {
    $('#chatModel').textContent =
      state.phase === 'Off'
        ? 'Study guide'
        : state.phase === 'Ready'
          ? 'Local AI ready'
          : state.phase
    $('#localOption').hidden = state.phase !== 'Ready'
  }
  const status = $('#model-status')
  if (route() === 'compare' && $('#launch-live'))
    $('#launch-live').hidden = !['Ready', 'Generating'].includes(state.phase)
  if (status) {
    status.textContent = state.phase
    status.dataset.metrics = JSON.stringify(state.events.slice(-3))
  }
  const footer = $('footer [data-act=ai]')
  if (footer) footer.textContent = 'Local AI · ' + state.phase
  if ($('#try-model')) $('#try-model').disabled = state.phase !== 'Ready'
  if ($('#model-controls'))
    $('#model-controls').disabled =
      /Checking|Acquiring|Verifying|Loading|Initializing|Generating|Ready/.test(
        state.phase,
      )
}
window.addEventListener('intelligence', refreshAI)
async function intelligence() {
  panel(
    'Local AI',
    `<p>Optional on-device generation. The built-in guide stays available. Downloads contact the model host without sending lesson text. Close other heavy apps first.</p>
 <p role="status" id="model-status"></p><p>Only one profile can be stored here. Unload before removal or switching. A cached start checks the full model without downloading.</p><button data-act="stop">Cancel / unload</button>
 <fieldset id="model-controls"><legend>One model at a time</legend><div id="available">Checking browser storage…</div></fieldset>
 <form id="ask-model"><label>Test a local prompt<input name="message" maxlength="350" required></label><button class="primary" id="try-model">Generate locally</button><p id="interpretation" role="status"></p></form>`,
  )
  refreshAI()
  try {
    const info = await inventory()
    if (!$('#available')) return
    $('#available').innerHTML =
      `<p>Browser quota remaining · ${mb(info.free)}. Allow another 135 MB plus working memory. Device support does not guarantee sufficient RAM.</p>` +
      Object.entries(profiles)
        .map(
          ([
            id,
            m,
          ]) => `<h3>${id === 'cpu' ? 'CPU · WASM' : 'GPU · WebGPU'}</h3><p>${m.id} · ${mb(m.size)} plus runtime files · ${mb(info[id])} present by size or manifest, unverified.</p>
 ${!info.eligible[id] ? '<p>Unsupported on this browser.</p>' : `<button class="primary" data-profile="${id}" data-model="${info[id] === m.size ? 'cache' : 'download'}">${info[id] === m.size ? 'Verify & start cached model' : 'Allow download · ' + mb(m.size)}</button>`}
 ${info[id] ? `<button data-profile="${id}" data-model="remove">Remove files</button>` : ''}`,
        )
        .join('')
  } catch {
    if ($('#available'))
      $('#available').textContent = 'Storage unavailable. Use the guide.'
  }
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('button')
  if (!b) return
  if (b.dataset.act === 'ai') intelligence()
  if (b.dataset.act === 'stop') {
    stop()
    intelligence()
  }
  if (b.dataset.model) {
    if (
      b.dataset.model === 'remove' &&
      !confirm('Delete this model from WorkForge?')
    )
      return
    start(b.dataset.profile, b.dataset.model)
  }
})
document.addEventListener('submit', async (e) => {
  if (e.target.id !== 'ask-model') return
  e.preventDefault()
  const el = $('#interpretation')
  el.textContent = 'Generating…'
  const result = await interpret(
    e.target.elements.message.value,
    (method(route()) || methods[0]).definition,
  )
  el.textContent = result.answer
    ? 'Generated interpretation · ' + result.answer
    : 'No supported answer. Try a shorter question or the guide.'
  el.dataset.trace = JSON.stringify(result.trace)
})
refreshAI()

import { answer } from './mentor.js'
const chatKey = 'workforge:mentor:' + registry.version
const archiveKey = chatKey + ':archive'
let archived = [],
  chats = {},
  keepChat = false,
  epoch = 0,
  asking = false,
  pendingText = ''
try {
  const raw = JSON.parse(localStorage.getItem(chatKey))
  if (
    raw &&
    Object.entries(raw).every(
      ([id, list]) =>
        method(id) &&
        Array.isArray(list) &&
        list.length <= 24 &&
        list.every(
          (x) =>
            method(x.id) &&
            typeof x.question === 'string' &&
            typeof x.text === 'string',
        ),
    )
  ) {
    chats = raw
    keepChat = true
    const older = JSON.parse(localStorage.getItem(archiveKey) || '[]')
    if (Array.isArray(older))
      archived = older
        .filter(
          (o) =>
            o &&
            method(o.id) &&
            Array.isArray(o.list) &&
            o.list.length > 0 &&
            o.list.length <= 24 &&
            o.list.every(
              (x) =>
                x &&
                method(x.id) &&
                typeof x.question === 'string' &&
                typeof x.text === 'string',
            ),
        )
        .slice(0, 20)
  }
} catch {}
function persistChat() {
  try {
    if (keepChat) {
      localStorage.setItem(chatKey, JSON.stringify(chats))
      localStorage.setItem(archiveKey, JSON.stringify(archived))
    } else {
      localStorage.removeItem(chatKey)
      localStorage.removeItem(archiveKey)
    }
  } catch {
    keepChat = false
    alert('Conversation storage unavailable. Check browser storage settings.')
  }
}
function clearChat() {
  interrupt()
  chats = {}
  archived = []
  keepChat = false
  persistChat()
}
const focusId = () =>
  route() === 'chat'
    ? chatLesson
    : activeApp(route())?.lesson ||
      (isWorkshop(route())
        ? currentTopic()
        : isAcademy(route())
          ? academyTopic()
          : Object.hasOwn(spaces, route())
            ? studioId()
            : method(route())?.id ||
              (['practice', 'build'].includes(route()) ? 'WF-M02' : 'WF-M01'))
function guide() {
  const id = focusId(),
    m = method(id),
    app = activeApp(route()),
    full = route() === 'chat',
    thread = app ? transient : chats[id] || []
  const body = full
    ? ''
    : `${app ? `<h3>${app.name} · ${app.goal}</h3><p>${snapshot ? 'Shared exercise result · ' + snapshot.signal + ' · ' + (snapshot.ok ? 'correct answer' : 'revise answer') : 'Guide only · no record access'}</p>` : ''}${isAcademy(route()) ? `<p>${esc(academyHint())}</p>` : ''}<small>Current lesson · ${m.id}</small><h3>${esc(m.technique_name)}</h3>
 <p>${esc(m.definition)}</p>${link(id, 'Open lesson and sources ' + icon('arrow-right'), 'textlink')}
 <div role="log">${thread
   .map(
     (t) => `<p><b>You</b> · ${esc(t.question)}</p>
 <aside><small>Instructional guide · ${t.id}</small><p>${esc(t.text)}</p>${link(t.id, 'Source note ' + icon('arrow-right'), 'textlink')}</aside>
 ${t.generated ? `<div class="generated"><b>Local interpretation · unverified</b><p>${esc(t.generated)}</p></div>` : ''}`,
   )
   .join('')}</div>
 <div class="actions suggest">${(app ? ['Practice checklist', 'Explain my result', 'Draft work order', 'Sources'] : ['Show an example', 'Worked case', 'Change one assumption', 'Suggest an exercise', 'Sources', 'Return to lesson', 'Draft work order']).map((q) => `<button data-suggest="${q}">${q}</button>`).join('')}</div>
 <form id="mentor"><label>Ask about this technique<textarea name="question" required maxlength="350" placeholder="What should I pay attention to?"></textarea></label>
 ${state.phase === 'Ready' ? '<label><input type="checkbox" name="model">Also generate a local explanation</label>' : '<small>Model off · Guided answers from the library</small>'}
 <div class="actions"><button class="primary" ${asking ? 'disabled' : ''}>${asking ? 'Working…' : 'Ask Mentor'}</button><button type="button" data-act="ai">Local AI</button>
 ${asking ? '<button type="button" data-chat="cancel">Cancel</button>' : ''}</div></form>
 ${
   app
     ? 'Session only · close the guide to clear shared context.'
     : `<label><input type="checkbox" id="keep" ${keepChat ? 'checked' : ''}>Remember conversations on this device</label>
 <button data-chat="reset">Reset this lesson</button><button data-chat="delete">Delete all chats</button>`
 }`
  if (full) {
    const room = $('.chatpage')
    const live = thread.length || asking
    room.className = 'chatpage conversation' + (live ? ' live' : '')
    room.innerHTML = `
 <div class="chatbar">
 <button id="chooseTopic" title="Change lesson">${icon('book-open')}<span>${esc(m.technique_name)}</span>${icon('chevron-right')}</button>
 <button id="chatPrefs" aria-label="Chat settings">${icon('settings-2')}</button>
 <button data-chat="new" aria-label="New chat">${icon('pen-line')} New chat</button></div>
 <div class="thread">
 ${live ? '' : `<div id="intro"><canvas aria-hidden="true"></canvas><h1>What would you like to learn?</h1><p>Ask about AI, work through a problem or refine an instruction.</p></div>`}
 <div id="history" role="log" aria-live="polite" aria-label="Conversation" tabindex="0" ${live ? '' : 'hidden'}>${thread.map((t) => `<article class="user">${esc(t.question)}</article><article><small>WorkForge Mentor</small>${esc(t.text)}${t.generated ? `<section class="generated"><small>On-device interpretation · unverified</small>${esc(t.generated)}</section>` : ''}<br>${link(t.id, 'Source · ' + t.id + ' ↗', 'textlink')}</article>`).join('')}${asking ? `<article class="user">${esc(pendingText)}</article><article><small>WorkForge Mentor</small><span id="streamText"></span></article>` : ''}</div>
 <form id="mentor">
 <textarea aria-label="Message WorkForge Mentor" name="question" placeholder="Message WorkForge Mentor…" maxlength="350" rows="2" required ${asking ? 'disabled' : ''}></textarea>
 <div class="tools"><button type="button" id="setup" data-act="ai">${icon('compass')}<span id="chatModel"></span></button>
 <label id="localOption" hidden><input type="checkbox" name="model"> Use local AI</label>
 <button id="send" type="submit" aria-label="${asking ? 'Stop response' : 'Send message'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${asking ? 'M6 6H18V18H6Z' : 'M12 21V3m-8 8 8-8 8 8'}" fill="none" stroke="currentColor"/></svg></button></div></form>
 <div id="suggest">${(live
   ? [
       ['Sources', 'Sources'],
       ['Change one assumption', 'Change one assumption'],
       ['Draft work order', 'Draft work order'],
     ]
   : [
       ['Show an example', 'Show an example'],
       ['Suggest an exercise', 'Practice a skill'],
       ['Draft work order', 'Draft a work order'],
     ]
 )
   .map(
     ([q, title], i) =>
       `<button data-suggest="${q}">${icon(['book-open', 'compass', 'pen-line'][i])}${title}</button>`,
   )
   .join('')}</div>
 </div><button id="privacyNote">${keepChat ? 'Chat history saved on this device' : 'Session only · Chat history off'}</button>`
    if (asking) {
      for (const el of room.querySelectorAll(
        '#setup,#chatPrefs,#privacyNote,#chooseTopic',
      ))
        el.disabled = true
    }
    if (!live) landscape($('#intro canvas'))
    icons()
    $('#chooseTopic').onclick = () => {
      panel(
        'Lesson context',
        `<label>Each lesson has its own thread<select id="chatLesson">${methods.map((x) => `<option value="${x.id}" ${x.id === id ? 'selected' : ''}>${x.id} · ${esc(x.technique_name)}</option>`).join('')}</select></label><p>${esc(m.definition)}</p>${link(id, 'Read this lesson →', 'textlink')}${relatedLab(id)}`,
      )
      $('#chatLesson').onchange = (e) => {
        if (asking) interrupt()
        chatLesson = e.target.value
        modal.close()
        guide()
        $('#mentor textarea').focus()
      }
    }
    $('#chatPrefs').onclick = $('#privacyNote').onclick = () =>
      panel(
        'Chat settings',
        `<label class="inlineCheck"><input type="checkbox" id="keep" ${keepChat ? 'checked' : ''}> Remember conversations on this device</label><p>Each lesson keeps 24 exchanges. New chat archives the previous thread. The latest 20 archived threads are available here. This storage is separate from progress and is not encrypted. Playground observations stay out of saved history.</p>${archived.length ? '<h3>Previous chats</h3>' : ''}${archived.map((x, i) => `<button class="entry" data-restore-chat="${i}">${x.id} · ${esc(x.list[0].question.slice(0, 65))}</button>`).join('')}<button data-chat="delete">Delete all chats</button>`,
      )
    refreshAI()
    const log = $('#history')
    log.scrollTop = log.scrollHeight
    return
  }
  panel(
    'WorkForge Mentor',
    body +
      (app
        ? ''
        : '<p><a class="textlink" href="#chat">Open full Chat →</a></p>'),
  )
  if (thread.length) $('#mentor').scrollIntoView({ block: 'end' })
}
document.addEventListener('change', (e) => {
  if (e.target.id === 'keep') {
    keepChat = e.target.checked
    persistChat()
    if ($('#privacyNote'))
      $('#privacyNote').textContent = keepChat
        ? 'Chat history saved on this device'
        : 'Session only · Chat history off'
  }
})
document.addEventListener('click', (e) => {
  const b = e.target.closest('button')
  if (b?.dataset.suggest && !asking) {
    $('#mentor textarea').value = b.dataset.suggest
    $('#mentor').requestSubmit()
  }
  if (b?.dataset.restoreChat !== undefined) {
    const [entry] = archived.splice(Number(b.dataset.restoreChat), 1)
    if (!entry) return
    interrupt()
    if (chats[entry.id]?.length)
      archived.unshift({ id: entry.id, list: chats[entry.id] })
    chatLesson = entry.id
    chats[entry.id] = entry.list
    persistChat()
    modal.close()
    guide()
    return
  }
  if (!b?.dataset.chat) return
  if (route() === 'chat' && modal.open) modal.close()
  if (b.dataset.chat === 'cancel') {
    interrupt()
  }
  if (b.dataset.chat === 'new' && chats[focusId()]?.length) {
    archived.unshift({ id: focusId(), list: chats[focusId()] })
    archived.length = Math.min(20, archived.length)
  }
  if (['reset', 'new'].includes(b.dataset.chat)) {
    interrupt()
    delete chats[focusId()]
    persistChat()
  }
  if (
    b.dataset.chat === 'delete' &&
    confirm('Delete all mentor history on this device?')
  )
    clearChat()
  guide()
})
document.addEventListener('submit', async (e) => {
  if (e.target.id !== 'mentor') return
  e.preventDefault()
  if (asking && route() === 'chat') {
    if (turn?.skip) turn.skip()
    else {
      interrupt()
      guide()
    }
    return
  }
  const form = e.target,
    q = form.question.value.trim(),
    id = focusId(),
    seq = epoch
  if (!q || asking) return
  const model = !!form.elements.model?.checked
  pendingText = q
  asking = true
  const run = (turn = { controller: new AbortController() })
  guide()
  const stream = $('#streamText')
  const renderer =
    stream && fieldConversation($('#history'), $('#mentor textarea'), $)
  const clear = renderer?.thinking(stream)
  run.controller.signal.addEventListener('abort', () => clear?.(), {
    once: true,
  })
  try {
    const app = activeApp(route())
    const response = await answer(
      q,
      id,
      app ? transient : chats[id] || [],
      model,
      app,
      snapshot,
    )
    clear?.()
    if (renderer && epoch === seq) {
      const text =
        response.text +
        (response.generated
          ? '\n\nOn-device interpretation · unverified\n' + response.generated
          : '')
      await renderer.reveal(stream, { text }, run)
    }
    if (epoch === seq) {
      if (app) transient = [...transient, response].slice(-12)
      else {
        chats[id] = [...(chats[id] || []), response].slice(-24)
        persistChat()
      }
    }
  } finally {
    clear?.()
    if (turn !== run) return
    turn = null
    asking = false
    if ((modal.open || route() === 'chat') && $('#mentor')) {
      guide()
      $('#mentor textarea').focus({ preventScroll: true })
    }
  }
})

render()

modal.addEventListener('close', () => {
  if (!modal.open && activeApp(route())) {
    snapshot = null
    transient = []
    if (asking) interrupt()
  }
})
document.addEventListener('keydown', (e) => {
  if (
    e.target.matches('#mentor textarea') &&
    e.key === 'Enter' &&
    !e.shiftKey &&
    !e.isComposing
  ) {
    e.preventDefault()
    e.target.form.requestSubmit()
  }
})

// Mobile browsers can resize the visual viewport independently of the layout.
function fitConversation() {
  if (route() !== 'chat') return
  const view = window.visualViewport
  if (!view || view.scale !== 1) return
  document.body.style.setProperty('--chatHeight', view.height + 'px')
  document.body.classList.toggle('compactChat', view.height < 530)
}
window.visualViewport?.addEventListener('resize', fitConversation)
window.addEventListener('hashchange', fitConversation)
fitConversation()
document.addEventListener('input', (e) => {
  if (!e.target.matches('.conversation textarea')) return
  const box = e.target
  box.style.height = 'auto'
  box.style.height =
    Math.min(
      box.scrollHeight,
      Math.max(
        64,
        Math.min(175, (window.visualViewport?.height || innerHeight) * 0.27),
      ),
    ) + 'px'
})
