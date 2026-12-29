import { article, setupReader, saveFile } from './reading.js'
import { articles, books, findArticle, book } from './books.js'
import { answer } from './mentor.js'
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
let persist = readStore('remember', false) === true,
  dispose = null,
  snapshot = null,
  serial = 0,
  working = false,
  context,
  scope,
  app,
  page
if (persist)
  for (const a of articles) {
    const r = readStore(a.id, [])
    if (Array.isArray(r))
      streams.set(
        a.id,
        r
          .filter(
            (x) =>
              typeof x?.text === 'string' &&
              typeof x?.question === 'string' &&
              findArticle(x.id),
          )
          .map(({ question, id, text, generated }) => ({
            question,
            id,
            text,
            generated,
          })),
      )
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
  return streams.get(scope) || []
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
 ${t.generated ? '<h3>Local model interpretation</h3><div class="bodytext">' + esc(t.generated) + '</div>' : ''}
 <button data-copy="reply-${i}">Copy answer</button>
 ${t.output ? `<button data-file="${i}">Download ${esc(t.output.name)}</button><button data-trace="${i}">Save receipt</button>` : ''}</section>`,
      )
      .join('') +
    (working
      ? '<p role="status" class="busy">Preparing reply <i></i><i></i><i></i></p>'
      : '')
  $('#send').disabled = working
  $('#cancel').hidden = !working
}
function model() {
  $('#ai').textContent = 'Local AI · ' + state.phase
  $('#generation').hidden = state.phase !== 'Ready'
  if (state.phase === 'Off') $('#use-model').checked = false
}
window.addEventListener('intelligence', model)
function halt() {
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
  rail.innerHTML = `<div class="brand">${link('home', 'WorkForge')}<button id="shut" aria-label="Close menu">${icon('x')}</button></div><a class="newchat" href="#chat">Open chat</a><input id="search" aria-label="Search the library and tools" placeholder="Search WorkForge"><div id="tree"></div>`
  $('#bar').innerHTML =
    `<button id="menu" aria-label="Toggle navigation">${icon('menu')}</button><span>BARROS &nbsp; / &nbsp; WorkForge</span>${active ? '<button id="mark" aria-label="Bookmark chapter" aria-pressed="' + marks.has(page) + '">' + icon('bookmark') + '</button>' : ''}<button aria-label="Switch theme" id="theme">${icon(mode() ? 'sun' : 'moon')}</button><button id="prefs" aria-label="Conversation storage">${icon('settings-2')}</button>`
  $('#dock').innerHTML =
    `<form id="ask"><div class="session"><span>${esc(app?.name || (page === 'chat' ? 'Free chat' : active?.title || spaces[page] || 'Dashboard'))} · ${context.id}</span><button type="button" id="ai" data-act="ai"></button><button type="button" id="fresh">New chat</button></div><div class="compose"><textarea rows="1" maxlength="3800" id="question" aria-label="Ask WorkForge" placeholder="Ask WorkForge"></textarea><button id="send" aria-label="Send">${icon('arrow-right')}</button><button type="button" id="cancel">Stop</button></div><label id="generation"><input type="checkbox" id="use-model"> Add a local model explanation</label></form>`
  tree()
  drawer(false)
  $('#search').oninput = (e) => tree(e.target.value)
  $('#tree [aria-current]')?.scrollIntoView({ block: 'nearest' })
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
              : `<section class="chapter"><div class="kicker">WorkForge Assistant</div><h1>How can I help?</h1><p>Ask about the library or request a local file. The guide uses published examples and calculations. No model is running unless you enable one.</p><button data-suggest>Make a dashboard for May $210, June $350 and July $160</button><button data-suggest>Validate this dependency graph {"Start":[],"Finish":["Start"]}</button><button data-suggest>Draft a work order for a fictional inventory review</button></section>`
  if (active) setupReader(active)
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
      `<p>Conversations stay separate by chapter or tool in this tab. Tool conversations end on reload. Files are never saved automatically. Use fictional examples.</p><label><input id="remember" type="checkbox" ${persist ? 'checked' : ''}> Keep chapter text on this browser after reload. Storage is unencrypted. Turning this off removes saved copies.</label><button id="erase">Clear all conversations</button>`,
    )
  if (d.act === 'close') modal.close()
  if (b.id === 'erase') {
    for (const a of articles) store(a.id, null)
    streams.clear()
    halt()
    messages()
    modal.close()
  }
  if (b.id === 'fresh') {
    halt()
    streams.delete(scope)
    if (findArticle(scope)) store(scope, null)
    messages()
    $('#question').focus()
  }
  if (b.id === 'cancel') {
    halt()
    messages()
  }
  if (d.suggest !== undefined) {
    $('#question').value = b.textContent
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
    if (!persist) for (const a of articles) store(a.id, null)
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
  working = true
  messages()
  scrollBox.scrollTop = scrollBox.scrollHeight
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
    const history = [...old, reply].slice(-30)
    streams.set(scope, history)
    if (persist && findArticle(scope))
      store(
        scope,
        history.map(({ question, id, text, generated }) => ({
          question,
          id,
          text,
          generated,
        })),
      )
    field.value = ''
    field.style.height = 'auto'
  } catch {
    if (id === serial) {
      working = false
      messages()
      $('#conversation').insertAdjacentHTML(
        'beforeend',
        '<p role="alert">Unable to prepare this reply. Your message is still in the composer.</p>',
      )
      return
    }
  } finally {
    if (id === serial && working) {
      working = false
      messages()
      $('#conversation .me:last-of-type')?.scrollIntoView({ block: 'start' })
      $('#reply-' + (thread().length - 1))?.setAttribute('tabindex', '-1')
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
