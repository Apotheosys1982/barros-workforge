import { fieldConversation } from './fieldnote.local.js'
import { methodFor } from './method.js'
import {
  active as bank,
  eligible,
  roll,
  clearDisk,
  forget,
  archive,
  persistBank,
  stored,
  decode,
  install,
} from './threads.js'
import { examples } from './documents.js'
import { article, setupReader, saveFile } from './reading.js'
import { articles, books, findArticle, book } from './books.js'
import { answer, packHash } from './mentor.js'
import {
  packetCorrection,
  packetQuestion,
  packetLesson,
} from './packet-lesson.js'
import { sales } from './output.js'
import { workshop, isWorkshop, afterCourse } from './workshop.js'
import { spaces, studio, mounted, topics } from './studios.js'
import '../../workforge-owners/surface/src/tokens.css'
import '@fontsource-variable/dm-sans/index.css'
import '@fontsource/newsreader/latin-400.css'
import '@fontsource/newsreader/latin-400-italic.css'
import './style.css'
import './workspace.css'
import './desk.css'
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
const $ = (s) => document.querySelector(s),
  main = $('main'),
  modal = $('dialog')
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
function panel(title, content) {
  modal.className = title === 'WorkForge Mentor' ? 'mentor' : ''
  modal.innerHTML = `<div class="row"><h2 id="panel-title">${title}</h2><button aria-label="Close" data-act="close">${icon('x')}</button></div>${content}`
  icons()
  if (!modal.open) modal.showModal()
}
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
`,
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
      $('#available').innerHTML =
        '<p>Storage unavailable. This browser could not verify its private file store and model cache. No download is available. Use the built-in guide or retry in a supported browser profile.</p>' +
        Object.entries(profiles)
          .map(
            ([id, m]) =>
              '<h3>' +
              esc(m.id) +
              '</h3><p>' +
              esc(mb(m.size)) +
              ' · ' +
              id.toUpperCase() +
              ' · off</p>',
          )
          .join('')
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
const rail = $('#rail'),
  canvas = $('#canvas'),
  scrollBox = $('#scroll'),
  mobile = matchMedia('(max-width: 800px)')
const readStore = (k, d) => {
  try {
    return JSON.parse(localStorage.getItem('wf:desk:' + k)) ?? d
  } catch {
    return d
  }
}
const store = (k, v) => {
  try {
    if (v === null) localStorage.removeItem('wf:desk:' + k)
    else localStorage.setItem('wf:desk:' + k, JSON.stringify(v))
  } catch {
    alert('This browser blocked local storage.')
  }
}
const marks = new Set(readStore('marks', []))
const streams = new Map()
let pendingRun = null,
  pendingQuestion = ''
let persist = readStore('remember', false) === true,
  dispose = null,
  snapshot = null,
  serial = 0,
  working = false,
  context,
  scope,
  app,
  page
const warning = () => {
  if ($('#persistence'))
    $('#persistence').textContent =
      'Previous storage unavailable or changed. Save this conversation before leaving.'
}
const saveBank = () => persistBank(scope, persist).catch(warning)
const loading = new Set()
async function restoreKey(key) {
  if (!eligible(key) || loading.has(key)) return
  loading.add(key)
  if (!persist) return
  try {
    const data = stored(key)
    if (!data) return
    const before = bank(key).current
    const recovered = await decode(key, data)
    if (!persist || before !== bank(key).current || before.turns.length) return
    install(key, recovered)
    if (scope === key) {
      messages()
      if (thread().length) scrollBox.scrollTop = scrollBox.scrollHeight
    }
  } catch {
    if (scope === key) warning()
  }
}
document.documentElement.dataset.mode =
  readStore('theme', 'light') === 'dark' ? 'dark' : 'light'
const link = (id, title) =>
  `<a href="#${id}" ${id === page ? 'aria-current="page"' : ''}>${esc(title)}</a>`
function tree(filter = '') {
  const q = filter.trim().toLowerCase()
  const rows = articles.filter((a) =>
    [
      a.title,
      a.guide?.title,
      a.guide?.summary,
      a.guide?.facts.map((f) => f.terms).join(' '),
      methodFor(a)?.title,
      ...a.topics,
      a.id,
      a.plainLanguageSummary,
      a.practice.product,
      book(a.book).title,
      ...a.vocabulary,
    ]
      .join(' ')
      .toLowerCase()
      .includes(q),
  )
  const row = (a) => link(a.id, a.title)
  const group = (title, data, open) =>
    data
      ? `<details ${open ? 'open' : ''}><summary>${esc(title)}</summary>${data}</details>`
      : ''
  const body = books
    .map((b) => {
      const pages = rows.filter((a) => a.book === b.id)
      const groups = [
        ['Introduction', pages.filter((a) => !a.id.startsWith('WF'))],
        ['Techniques', pages.filter((a) => a.id.startsWith('WF'))],
      ]
      return group(
        b.title,
        groups
          .map(([title, items]) =>
            group(
              title,
              items.map(row).join(''),
              q || items.some((a) => a.id === page) || b.id === page,
            ),
          )
          .join(''),
        q || b.id === page || b.id === context.book,
      )
    })
    .join('')
  const tools = Object.entries({
    playground: 'Playground',
    academy: 'Dashboard Academy',
    workshop: 'Dashboard builder',
    ...spaces,
  })
    .filter(([, v]) => v.toLowerCase().includes(q))
    .map(([k, v]) => link(k, v))
    .join('')
  $('#tree').innerHTML =
    group(
      'Bookmarks',
      rows
        .filter((a) => marks.has(a.id))
        .map(row)
        .join(''),
      true,
    ) +
    group('Tools', tools, q || (!findArticle(page) && page !== 'home')) +
    group(
      'Operator guides',
      rows
        .filter((a) => a.guide)
        .map((a) => link(a.id, a.guide.title))
        .join(''),
      !!q || !!findArticle(page)?.guide,
    ) +
    group('Library', body, true) +
    (!body && !tools ? '<p>No matches</p>' : '')
}
function drawer(on) {
  document.body.classList.toggle('opened', on)
  canvas.inert = mobile.matches && on
  rail.inert = mobile.matches && !on
  $('#menu').setAttribute(
    'aria-expanded',
    String(mobile.matches ? on : !document.body.classList.contains('folded')),
  )
  if (on) $('#shut').focus()
}
function thread() {
  return eligible(scope) ? bank(scope).current.turns : streams.get(scope) || []
}
function messages() {
  $('#conversation').innerHTML =
    thread()
      .map(
        (
          t,
          i,
        ) => `<div class="me">${esc(t.question)}</div><section class="from"><small>WorkForge · ${t.output ? 'Local tool' : 'Source guide'} · ${link(t.id, t.id)}</small><div class="bodytext" id="reply-${i}">${esc(t.text)}</div>
 ${t.output?.rows ? sales(t.output.rows).table : ''}
 ${t.generated ? '<h3>Optional local interpretation · unverified</h3><div class="bodytext">' + esc(t.generated) + '</div>' : ''}
 ${t.modelNotice ? '<small>' + esc(t.modelNotice) + '</small>' : ''}
 <button data-copy="reply-${i}">Copy answer</button>
 ${t.output?.doc ? `<button data-text="${i}">Text</button><button data-print="${i}">HTML</button><button data-document="${i}">Document JSON</button><details><summary>Complete brief and revisions</summary><pre id="brief-${i}">${esc(t.output.prompt)}</pre><button data-copy="brief-${i}">Copy brief</button></details>` : ''}
 ${t.restored ? '<small>Restored text · locally reconstructed tools</small>' : ''}
 ${t.output ? `<button data-file="${i}">Download ${esc(t.output.name)}</button><button data-trace="${i}">Save receipt</button>` : ''}</section>`,
      )
      .join('') +
    (working
      ? '<div class="me">' +
        esc(pendingQuestion) +
        '</div><section class="from"><p role="status" class="busy"></p></section>'
      : '')
  $('#send').disabled = working
  if (!working) $('#send').ariaLabel = 'Send'
  $('#cancel').hidden = !working
}
function model() {
  $('#ai').textContent = 'Local AI · ' + state.phase
  $('#generation').hidden = state.phase !== 'Ready'
  if (state.phase === 'Off') $('#use-model').checked = false
}
window.addEventListener('intelligence', model)
function halt() {
  pendingRun?.controller.abort()
  pendingRun?.cease?.()
  pendingRun = null
  pendingQuestion = ''

  serial++
  working = false
  if (state.phase === 'Generating') stop()
}
function render() {
  halt()
  dispose?.()
  dispose = null
  snapshot = null
  modal.close()
  const r = route()
  page =
    {
      learn: 'WF-M01',
      practice: 'WF-M01',
      build: 'WF-M01',
      mentor: 'chat',
      home: 'B01-01',
      library: 'B01-01',
      studios: 'macro',
    }[r] || r
  if (book(page)) page = articles.find((a) => a.book === page).id
  if (page === 'environment') page = 'WF-M20'
  if (page === 'drafting') page = 'WF-M02'
  if (page === 'structured') page = 'WF-M12'
  app = activeApp(page)
  const active = findArticle(page)
  context =
    active ||
    findArticle(
      app?.lesson ||
        topics[page] ||
        (isWorkshop(page) || isAcademy(page) ? 'B04-01' : 'WF-M01'),
    ) ||
    articles[0]
  scope = active ? page : 'tool:' + page
  if (app) streams.delete(scope)
  rail.innerHTML = `<div class="brand">${link('home', 'WorkForge')}<button id="shut" aria-label="Close menu">${icon('x')}</button></div><a class="newchat" href="#chat">Open chat</a><a href="#environment">Set up your AI workspace</a><a href="#drafting">Drafting desk</a><a href="#structured">AI-to-AI prompts</a><input id="search" aria-label="Search the library and tools" placeholder="Search WorkForge"><div id="tree"></div>`
  $('#bar').innerHTML =
    `<button id="menu" aria-label="Toggle navigation">${icon('menu')}</button><span>BARROS &nbsp; / &nbsp; WorkForge</span>${active ? '<button id="mark" aria-label="Bookmark chapter" aria-pressed="' + marks.has(page) + '">' + icon('bookmark') + '</button>' : ''}<button aria-label="Switch theme" id="theme">${icon(mode() ? 'sun' : 'moon')}</button><button id="prefs" aria-label="Conversation storage">${icon('settings-2')}</button>`
  $('#dock').innerHTML =
    `<form id="ask"><div class="session"><span>${esc(app?.name || (page === 'chat' ? 'Free chat' : active?.guide?.title || active?.title || spaces[page] || 'Dashboard'))} · ${context.id}</span><button type="button" id="ai" data-act="ai"></button><button type="button" id="fresh">New chat</button></div><small id="persistence">${eligible(scope) ? (persist ? 'Local history on' : 'This tab only') : 'Tool session'}</small><div class="compose"><textarea rows="1" maxlength="2000" id="question" aria-label="Ask WorkForge" placeholder="Ask WorkForge" autocapitalize="sentences" spellcheck="true"></textarea><button id="send" aria-label="Send">${icon('arrow-right')}</button><button type="button" id="cancel">Stop</button></div><label id="generation"><input type="checkbox" id="use-model"> Add a local model explanation</label></form>`
  restoreKey(scope)
  tree()
  drawer(false)
  $('#search').oninput = (e) => tree(e.target.value)
  if (active?.guide) rail.scrollTop = 0
  else $('#tree [aria-current]')?.scrollIntoView({ block: 'nearest' })
  main.innerHTML = active
    ? article(active)
    : app
      ? lab(app)
      : page === 'playground'
        ? gallery()
        : isWorkshop(page)
          ? workshop(page)
          : isAcademy(page)
            ? academy(page)
            : Object.hasOwn(spaces, page)
              ? studio()
              : `<section class="chapter"><div class="kicker">WorkForge Assistant</div><h1>How can I help?</h1><p>Ask about the library or request a local file. The guide uses published examples and calculations. Type or use your keyboard’s dictation button. Try a question, talk through an idea, or ask for a draft. Use fictional data. Your device controls dictation and its network settings.</p><button data-suggest>Brainstorm ways to reduce missed appointments</button><button data-suggest>Make a dashboard for May $210, June $350 and July $160</button><button data-suggest>Validate this dependency graph {"Start":[],"Finish":["Start"]}</button><button data-suggest>Draft a work order for a fictional inventory review</button><button data-suggest>Draft an email to volunteers. The Monday pickup moved to Wednesday. No reply needed.</button><button data-example="Compare these reviews&#10;A: Run the pilot on 26 local records.&#10;B: Wait for evidence. Only 23 records have consistent IDs.">Compare two recommendations</button><p>Open a chapter to discuss its example. <a href="#drafting">See the five types of draft</a>.</p></section>`
  if (active) setupReader(active)
  if (active?.id === 'WF-M12') {
    const container = $('#machine-lesson')
    packHash(active).then((hash) => {
      if (!container?.isConnected) return
      container.innerHTML = packetLesson(esc, hash)
      if (r === 'structured' && !thread().length) container.scrollIntoView()
    })
  }
  if (app)
    dispose = launch(app, (r) => {
      snapshot = r
      if (!r) {
        streams.delete(scope)
        halt()
        messages()
      }
      if (r) $('#question').focus()
    })
  afterCourse()
  mounted()
  messages()
  model()
  icons()
  document.title =
    (main.querySelector('h1')?.innerText || 'Assistant') + ' · WorkForge'
  scrollBox.scrollTop = 0
  if (r === 'drafting') $('#drafting-desk')?.scrollIntoView()
  if (page === 'chat' && thread().length)
    scrollBox.scrollTop = scrollBox.scrollHeight
  if (page === 'chat') $('#question').focus()
  else main.focus({ preventScroll: true })
}
const mode = () => document.documentElement.dataset.mode === 'dark'
document.addEventListener('click', async (ev) => {
  const b = ev.target.closest('button,a')
  if (!b) return
  const d = b.dataset
  if (b.closest('#rail') && b.matches('a')) drawer(false)
  if (b.id === 'menu') {
    if (!mobile.matches) document.body.classList.toggle('folded')
    drawer(mobile.matches)
  }
  if (b.id === 'shut') {
    drawer(false)
    $('#menu').focus()
  }
  if (b.id === 'mark') {
    marks.has(page) ? marks.delete(page) : marks.add(page)
    store('marks', [...marks])
    b.setAttribute('aria-pressed', marks.has(page))
    tree()
  }
  if (b.id === 'theme') {
    document.documentElement.dataset.mode = mode() ? 'light' : 'dark'
    store('theme', document.documentElement.dataset.mode)
    icons()
  }
  if (b.id === 'prefs')
    panel(
      'Conversation storage',
      `<p>Chapter and free chat histories are separate. Tool sessions are temporary. Unencrypted browser storage is local to this device and address. Clearing site data removes saved history and may also remove models. Use fictional inputs. Choose New chat to keep this conversation and start another in the same place. Export before changing sites.</p>
      <label><input id="remember" type="checkbox" ${persist ? 'checked' : ''}> Save conversations and artifacts locally. Turning off clears saved copies.</label>
      ${
        eligible(scope)
          ? `<button id="archive">Export conversations</button><label>Open a prompt packet from this chapter<input id="load-packet" type="file" accept=".yaml,.yml"></label><label>Restore to this context<input type="file" id="load-chat" accept=".json"></label><p id="chat-note" role="status"></p>${bank(
              scope,
            )
              .saved.map(
                (x, i) =>
                  '<button data-history="' +
                  i +
                  '">' +
                  esc(x.turns[0]?.question.slice(0, 70)) +
                  '</button>',
              )
              .join('')}`
          : ''
      }
      <button id="erase">Clear all conversations</button>`,
    )
  if (d.packetExample !== undefined || d.packetRevision !== undefined) {
    $('#question').value =
      d.packetExample !== undefined ? packetQuestion : packetCorrection
    $('#question').dispatchEvent(new Event('input', { bubbles: true }))
    $('#question').focus()
  }
  if (d.savePacket !== undefined)
    saveFile(
      'room-' + d.savePacket + '.yaml',
      document.getElementById(d.savePacket).textContent,
    )
  if (d.history !== undefined) {
    halt()
    roll(scope, +d.history)
    saveBank()
    messages()
    modal.close()
    scrollBox.scrollTop = scrollBox.scrollHeight
  }
  if (b.id === 'archive') {
    try {
      saveFile('workforge-conversations.json', await archive(scope))
    } catch {
      $('#chat-note').textContent =
        'Unable to export. Save the individual files.'
    }
  }
  if (d.compose !== undefined) {
    const item = examples[+d.compose]
    $('#question').value = item[1]
    $('#question').focus()
  }
  for (const k of ['text', 'print', 'document'])
    if (d[k] !== undefined) {
      const o = thread()[+d[k]].output
      const name = o.name.slice(0, -3)
      if (k === 'document')
        saveFile(
          name + '.json',
          JSON.stringify({ schema: 'draft/1', ...o }, null, 2),
        )
      if (k === 'text') saveFile(name + '.txt', o.body)
      if (k === 'print')
        saveFile(
          name + '.html',
          '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Draft</title><main style="max-width:42rem;margin:6vw auto;padding:1rem;white-space:pre-wrap;font:18px/1.65 system-ui">' +
            esc(o.body) +
            '</main></html>',
        )
    }
  if (d.act === 'close') modal.close()
  if (b.id === 'erase') {
    for (const a of articles) store(a.id, null)
    streams.clear()
    forget()
    halt()
    messages()
    modal.close()
  }
  if (b.id === 'fresh') {
    halt()
    streams.delete(scope)
    if (eligible(scope)) {
      roll(scope)
      saveBank()
    }
    messages()
    $('#question').focus()
  }
  if (b.id === 'cancel') {
    if (pendingRun?.skip) {
      pendingRun.skip()
      return
    }
    if (!$('#question').value) $('#question').value = pendingQuestion
    halt()
    messages()
  }
  if (d.example !== undefined) {
    $('#question').value = b.dataset.example
    $('#question').dispatchEvent(new Event('input', { bubbles: true }))
    $('#question').focus()
  }
  if (d.suggest !== undefined) {
    $('#question').value = b.textContent
    $('#question').dispatchEvent(new Event('input', { bubbles: true }))
    $('#question').focus()
  }
  if (d.copy) {
    const el = document.getElementById(d.copy)
    if (!el) return
    try {
      await navigator.clipboard.writeText(el.textContent)
      b.textContent = 'Copied'
    } catch {
      getSelection().selectAllChildren(el)
      b.textContent = 'Selected for copying'
    }
  }
  if (d.file) {
    const o = thread()[+d.file].output
    saveFile(o.name, o.body)
  }
  if (d.trace) {
    const t = thread()[+d.trace]
    saveFile(
      'receipt.json',
      JSON.stringify(
        {
          source: t.id,
          trace: t.trace,
          modelTrace: t.modelTrace,
          runtime: t.model,
          at: t.time,
          output: t.output.name,
          authority: 'none',
          effects: [],
          status: 'prepared locally',
          content: t.output.body,
        },
        null,
        2,
      ),
    )
  }
})
document.addEventListener('change', (e) => {
  if (e.target.id === 'remember') {
    persist = e.target.checked
    store('remember', persist)
    if (!persist) {
      clearDisk()
      for (const a of articles) store(a.id, null)
    } else saveBank()
    $('#persistence').textContent = persist
      ? 'Local history on'
      : 'This tab only'
  }
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && document.body.classList.contains('opened')) {
    drawer(false)
    $('#menu').focus()
  }
  if (
    e.target.id === 'question' &&
    e.key === 'Enter' &&
    !e.shiftKey &&
    !e.isComposing &&
    !mobile.matches
  ) {
    e.preventDefault()
    if (!working) $('#ask').requestSubmit()
  }
})
document.addEventListener('input', (e) => {
  if (e.target.id === 'question') {
    e.target.style.height = 'auto'
    e.target.style.height = Math.min(120, e.target.scrollHeight) + 'px'
  }
})
document.addEventListener('submit', async (ev) => {
  if (ev.target.id !== 'ask') return
  ev.preventDefault()
  const field = $('#question'),
    q = field.value.trim()
  if (!q || working) return
  const id = ++serial,
    old = thread(),
    a = context
  const run = { controller: new AbortController() }
  pendingRun = run
  working = true
  pendingQuestion = q
  field.value = ''
  field.style.height = 'auto'
  messages()
  const motion = fieldConversation(scrollBox, field, $)
  const box = $('#conversation .busy')
  run.cease = motion.thinking(box)
  try {
    const reply = await answer(
      q,
      a.id,
      old,
      $('#use-model').checked,
      app,
      snapshot,
      app ? page : page === 'chat' ? 'chat' : a.id,
    )
    if (id !== serial) return
    reply.time = new Date().toISOString()
    reply.model = reply.generated
      ? profiles[state.profile]?.id || 'local'
      : 'model-off'
    if (
      !matchMedia('(prefers-reduced-motion: reduce)').matches &&
      !document.hidden
    ) {
      const span = document.createElement('div')
      span.className = 'bodytext'
      run.cease()
      box.replaceChildren(span)
      box.removeAttribute('role')
      $('#cancel').textContent = 'Show all'
      await motion.reveal(
        span,
        {
          text:
            reply.text +
            (reply.generated
              ? '\n\nLocal model interpretation\n' + reply.generated
              : ''),
        },
        run,
      )
      if (id !== serial) return
    }
    if (eligible(scope)) {
      bank(scope).current.turns.push(reply)
      saveBank()
    } else streams.set(scope, [...old, reply].slice(-30))
  } catch {
    if (id === serial) {
      working = false
      if (!field.value) field.value = q
      messages()
      $('#conversation').insertAdjacentHTML(
        'beforeend',
        '<p role="alert">Unable to prepare this reply. Your message is still in the composer.</p>',
      )
      return
    }
  } finally {
    run.cease?.()
    if (id === serial) {
      pendingRun = null
      pendingQuestion = ''
      $('#cancel').textContent = 'Stop'
      icons()
    }
    if (id === serial && working) {
      working = false
      messages()
      $('#conversation .me:last-of-type')?.scrollIntoView({ block: 'start' })
      $('#reply-' + (thread().length - 1))?.setAttribute('tabindex', '-1')
      if (!field.value && document.activeElement !== field)
        $('#reply-' + (thread().length - 1))?.focus({ preventScroll: true })
    }
  }
})
mobile.addEventListener('change', () => drawer(false))
window.addEventListener('hashchange', render)
function height() {
  document.body.style.height =
    (window.visualViewport?.height || innerHeight) + 'px'
}
window.visualViewport?.addEventListener('resize', height)
height()
render()

document.addEventListener('change', async (ev) => {
  if (ev.target.id === 'load-packet' || ev.target.id === 'open-packet') {
    const input = ev.target,
      f = input.files[0],
      key = scope,
      a = context,
      session = bank(key).current
    if (!f || !eligible(key) || working) return
    const warn =
      input.id === 'open-packet' ? $('#packet-status') : $('#chat-note')
    try {
      if (f.size > 180000) throw Error()
      const bytes = await f.text()
      if (!bytes) throw Error()
      const t = await answer(
        'Reopen a saved AI-to-AI prompt packet',
        a.id,
        session.turns,
        false,
        null,
        null,
        page === 'chat' ? 'chat' : a.id,
        '',
        bytes,
      )
      if (
        scope !== key ||
        session !== bank(key).current ||
        !input.isConnected ||
        working ||
        !t.output?.reopened
      )
        return
      t.time = new Date().toISOString()
      t.model = 'model-off'
      session.turns.push(t)
      saveBank()
      messages()
      modal.close()
      if (warn) warn.textContent = 'Opened a local copy in this conversation.'
      $('#conversation .me:last-of-type')?.scrollIntoView({ block: 'start' })
    } catch {
      if (warn)
        warn.textContent =
          'Could not reopen this packet. Select the original YAML from the same chapter and source revision. Nothing was imported.'
    }
    input.value = ''
    return
  }
  if (ev.target.id !== 'load-chat') return
  const f = ev.target.files[0],
    key = scope
  if (!f) return
  try {
    if (f.size > 5000000) throw Error()
    const backup = await decode(key, await f.text())
    if (key !== scope || !modal.open) return
    if (
      (thread().length || bank(key).saved.length) &&
      !confirm('Replace the conversations in this context?')
    )
      return
    halt()
    install(key, backup)
    saveBank()
    messages()
    modal.close()
    scrollBox.scrollTop = scrollBox.scrollHeight
  } catch {
    if ($('#chat-note'))
      $('#chat-note').textContent =
        'Different chapter, changed source or invalid file. Nothing replaced.'
  }
})
