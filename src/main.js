import releaseInfo from '../brand/releases.json' with { type: 'json' }
import {searchChapters} from './textbook-data.js'
import {setupLibrary} from './volumes.js'
import { patterns } from './prompt-patterns.js'
import { comparisonDraft } from './work-recovery.js'
import {
  tray,
  directory,
  moduleList,
  section,
  modules,
  moduleRow,
  historyRows,
  rememberFold,
} from './chat-tray.js'
import { chatTitle, discard, threadIndex, savedKeys } from './threads.js'
import { approvedText, modelLabel } from './reply-authority.js'
import { fitDraft, followViewport } from './viewport.js'
import { studioMeasurements } from './keyboard-check.js'
import { pages, navigation } from './studio-home.js'
let resume = '',
  positions = new Map()
import { welcome, workPanel, methodPage } from './workspace-view.js'
import { outputs } from './workspace-actions.js'
import { portableThread } from './portable-thread.js'
import { readRequest } from './request-editor.js'
import { continueReading } from './journey.js'
import { landscape } from './fieldnote.local.js'
import { fieldConversation, clearReplyMotion } from './reply-motion.js'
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
  transcriptOnly,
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
import './motion/motion-tokens.css'
import './motion/view-transition-library.css'
import './motion/shared-element-library.css'
import './style.css'
import './workspace.css'
import './desk.css'
import './journey.css'
import './fieldnote.local.css'
import './conversation-surface.css'
import './work-environment.css'
import './studio-shell.css'
import './studio-composer.css'
import './studio-motion.css'
import './module.css'
import './textbooks.css'
import { readingRoom } from './reading-room.js'
import { resolvePassage } from './passage.js'
import { moduleContext, findModule } from './module-guide.js'
import { bindChatChrome, setChrome } from './studio-motion.js'
import './chat-chrome.css'
import {mount as learningWorkspace} from './uplift/index.js'
import './uplift/studio.css'
import './uplift/learn.css'
import './uplift/project.css'
import './uplift/team.css'
import { gallery, lab, launch, relatedLab, activeApp } from './playground.js'
import { academy, isAcademy, academyTopic, academyHint } from './academy.js'
import {
  createIcons,
  ArrowRight,
  MessageCircle,
  ArrowUp,
  History,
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
  PanelLeft,
  SquarePen,
  Workflow,
  Ellipsis,
  BookmarkCheck,
} from 'lucide'
const $ = (s) => document.querySelector(s),
  main = $('#content'),
  modal = $('#studio-panel')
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
      MessageCircle,
      ArrowUp,
      History,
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
      PanelLeft,
      SquarePen,
      Workflow,
      Ellipsis,
      BookmarkCheck,
    },
    attrs: { 'aria-hidden': true, 'stroke-width': 1.7 },
  })
}
const route = () => location.hash.slice(1) || 'home'
const onLanding = () => document.body.classList.contains('landing-open')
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
    const detail = $('#cache-state')
    if (detail)
      detail.textContent = state.sessionOnly
        ? 'Storage limit reached. The CPU model is using temporary storage for this session only. Unloading releases it. A partial file may remain.'
        : 'Only one profile can be stored here. Unload before removal or switching. A cached start checks the full model without downloading.'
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
    `<p>Starting a model enables local answers in this tab. Turn off Use local AI in the composer to return to the built-in guide. The Coordinator selects relevant context and checks replies before display. It can reject drafts and still miss errors. Downloads contact the model host without sending lesson text. Close other heavy apps first.</p>
 <p role="status" id="model-status"></p><p id="cache-state" role="status"></p><button data-act="stop">Cancel / unload</button>
 <fieldset id="model-controls"><legend>One model at a time</legend><div id="available">Checking browser storage…</div></fieldset>
`,
  )
  refreshAI()
  await refreshInventory()
}
let inventoryTicket = 0
async function refreshInventory() {
  if (!$('#available') || !modal.open) return
  const ticket = ++inventoryTicket
  try {
    const info = await inventory()
    if (ticket !== inventoryTicket) return
    if (!$('#available')) return
    $('#available').innerHTML =
      `<p>Estimated space · ${info.estimated ? mb(info.free) : 'unknown'}. A browser can refuse writes earlier. If it does, the CPU download can continue for this session using temporary storage. Allow space for the model, 135 MB of runtime files and extra working memory.</p>` +
      Object.entries(profiles)
        .map(
          ([
            id,
            m,
          ]) => `<h3>${id === 'cpu' ? 'CPU · WASM' : 'GPU · WebGPU'}</h3><p>${m.id} · ${mb(m.size)} plus runtime files · ${info.inspectable?.[id] ? mb(info[id]) + ' present by size or manifest, unverified.' : 'Cache status unavailable.'}</p>
 ${!info.eligible[id] ? '<p>Unsupported on this browser.</p>' : `<button class="primary" data-profile="${id}" data-model="${info[id] === m.size ? 'cache' : 'download'}">${info[id] === m.size ? 'Verify & start cached model' : 'Allow download · ' + mb(m.size)}</button>`}
 ${info[id] ? `<button data-profile="${id}" data-model="remove">Remove files</button>` : ''}`,
        )
        .join('')
  } catch {
    if (ticket === inventoryTicket && $('#available'))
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
  mobile = matchMedia(
    '(max-width: 800px), (max-width: 960px) and (max-height: 500px)',
  )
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
  if ($('#persistence')) $('#persistence').dataset.warning = 'yes'
  if ($('#persistence'))
    $('#persistence').textContent =
      'Previous storage unavailable or changed. Save this conversation before leaving.'
}
const blocked = new Set()
const saveBank = (key = scope) =>
  blocked.has(key) ? warning() : persistBank(key, persist).catch(warning)
let draftTimer
let unavailableHistory = false,
  useLocal = false
const canChat = () => eligible(scope)
function updateHistory() {
  const q = $('#search').value.trim().toLowerCase()
  $('#chat-list').innerHTML = historyRows(scope, q, icon)
  $('#storage-link span').textContent = persist
    ? 'History on this device'
    : 'This tab only'
  const current = canChat() ? bank(scope).current : null
  const saved = $('#save-thread')
  saved.hidden = !current?.turns.length
  saved.setAttribute('aria-pressed', String(!!current?.pinned))
  saved.ariaLabel = saved.title = current?.pinned ? 'Unsave chat' : 'Save chat'
  saved.innerHTML = icon(current?.pinned ? 'bookmark-check' : 'bookmark')
  const heading = $('#chat-title')
  heading.textContent =
    page === 'chat'
      ? route() === 'method'
        ? 'Guide'
        : route() === 'coordinator'
          ? 'Executive Coordinator'
          : current?.turns.length
            ? chatTitle(current)
            : 'WorkForge'
      : findModule(page)?.title ||
        (page === 'modules' ? 'Learning modules' : 'WorkForge')
  heading.title = heading.textContent
  icons()
}
function editThread(key, chat, action) {
  if (action === 'pin') chat.pinned = !chat.pinned
  if (action === 'rename')
    chat.title = $('#edit-title').value.trim().slice(0, 90)
  if (action === 'remove') {
    if (!confirm('Delete this conversation and its draft?')) return
    const here = scope === key && bank(key).current === chat
    if (here) halt()
    discard(key, chat.id)
    if (here) {
      fillDraft('')
      history.replaceState({ wfThread: bank(key).current.id }, '')
      if (room) {
        saveBank()
        return render({ replaced: true })
      }
      messages()
    }
  }
  if (action === 'export') {
    saveFile(
      'workforge-chat.txt',
      portableThread(chat.turns, findArticle(key)?.title || 'Chat') +
        (chat.draft ? '\n\nUnsent draft\n' + chat.draft : ''),
    )
    return
  }
  modal.close()
  saveBank(key)
  updateHistory()
}
function optionsFor(key, chat) {
  panel(
    'Chat options',
    `<label>Chat name<input maxlength="90" id="edit-title" value="${esc(chatTitle(chat))}"></label><button data-chat-edit="rename">Rename</button>
  <p>${persist ? 'Saved on this device.' : 'Chats stay in this tab until reload. Enable local history to keep them.'}</p>
  <button data-chat-edit="pin">${chat.pinned ? 'Remove from saved' : 'Save chat'}</button>
  <button data-chat-edit="export">Export text</button>
  <button data-chat-edit="remove">Delete chat</button>`,
  )
  for (const button of modal.querySelectorAll('[data-chat-edit]'))
    button.onclick = () => editThread(key, chat, button.dataset.chatEdit)
}
function switchChat(key, id, open = false) {
  if (!eligible(key)) return
  const target = findModule(key) ? 'module/' + key : key.slice(5)
  history.pushState(
    {
      wfThread: id || null,
      newChat: !id,
      readerOverlay: !!findModule(key) && !!(open || id),
    },
    '',
    '#' + target,
  )
  render()
}
// Use a local UUID in the history entry. Never put transcripts or private
// conversation identifiers into shareable lesson links.
function selectSession(launch) {
  if (!canChat()) return
  const ref = history.state?.wfThread
  const b = bank(scope)
  const index = ref && b.saved.findIndex((c) => c.id === ref)
  const resume = ref && ref === b.current.id
  const change = !resume && (ref || launch || history.state?.newChat)
  if (change) {
    roll(scope, Number.isInteger(index) && index >= 0 ? index : undefined)
    saveBank()
  }
  history.replaceState(
    {
      wfThread: b.current.id,
      readerOverlay: !!history.state?.readerOverlay,
      readerStack: !!history.state?.readerStack,
    },
    '',
  )
}
async function restoreSessions() {
  if (!persist) return
  try {
    await Promise.all(
      savedKeys().map(async (key) => {
        const data = stored(key)
        if (!data) return
        try {
          install(key, await decode(key, data, true))
        } catch {
          unavailableHistory = true
          blocked.add(key)
        }
      }),
    )
  } catch {
    unavailableHistory = true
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
      a.dialogue.goal,
      a.dialogue.stage,
      a.dialogue.why,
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
  const row = (a) => moduleRow(a)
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
  const matching = searchChapters(q)
  const bookmarks = rows.concat(matching)
    .filter((a) => marks.has(a.id))
    .map(row)
    .join('')
  const groups = modules(q, rows, page)
  $('#tree').innerHTML =
    (bookmarks ? section('marks', 'Bookmarks', bookmarks, true, !!q) : '') +
    (q && matching.length ? section('chapters', 'Textbook chapters', matching.map(row).join(''), true, true) : '') +
    groups +
    (body ? section('all', 'All readings', body, false, !!q) : '') +
    (tools ? section('tools', 'Tools', tools, false, !!q) : '')
  updateHistory()
  if (q && !$('#tree').firstChild && !$('#chat-list').firstChild)
    $('#tree').innerHTML = '<p>No matches</p>'
}
rail.addEventListener(
  'toggle',
  (e) => {
    if (!$('#search')?.value) rememberFold(e.target)
  },
  true,
)
// A few alternating trackpad pixels or a finger resting on the screen
// should not repeatedly reverse both bars. Count travel in one direction.
let chromeTravel = 0
let lastGesture = 0
function expandChrome() {
  chromeTravel = 0
  setChrome(canvas, false)
}
function scrollChrome(delta) {
  if (!delta || room?.isOpen() || freeControls) return
  const now = performance.now()
  if (now - lastGesture > 180 || Math.sign(delta) !== Math.sign(chromeTravel))
    chromeTravel = 0
  lastGesture = now
  chromeTravel += delta
  if (Math.abs(chromeTravel) < 18) return
  chromeTravel = 0
  if (delta < 0) return expandChrome()
  if (
    scrollBox.scrollTop <= 36 ||
    scrollBox.scrollHeight - scrollBox.clientHeight <= 110
  )
    return
  setChrome(canvas, true)
}
let startY
scrollBox.addEventListener(
  'wheel',
  (e) => {
    if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return
    const unit =
      e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? scrollBox.clientHeight : 1
    scrollChrome(e.deltaY * unit)
  },
  { passive: true },
)
scrollBox.addEventListener(
  'touchstart',
  (e) => {
    chromeTravel = 0
    startY = e.touches.length === 1 ? e.touches[0].clientY : undefined
  },
  { passive: true },
)
scrollBox.addEventListener(
  'touchmove',
  (e) => {
    if (startY === undefined || e.touches.length !== 1) return
    const next = e.touches[0].clientY
    scrollChrome(startY - next)
    startY = next
  },
  { passive: true },
)
scrollBox.addEventListener(
  'scroll',
  () => {
    if (!freeControls && scrollBox.scrollTop < 3) expandChrome()
  },
  { passive: true },
)
// Keep Send and Stop stationary between pointerdown and activation.
$('#dock').addEventListener('focusin', (event) => {
  if (!room && event.target.id === 'question') expandChrome()
})
$('#dock').addEventListener('click', (event) => {
  if (!room && event.target.id === 'question') expandChrome()
})
$('#tray-shade').addEventListener('click', () => drawer(false))
function drawer(on) {
  const overlay = mobile.matches && on
  const visible = mobile.matches
    ? on
    : !document.body.classList.contains('folded')
  const leaving = !visible && rail.contains(document.activeElement)
  document.body.classList.toggle('opened', overlay)
  canvas.inert = overlay
  $('.skip').inert = overlay
  rail.inert = !visible
  $('#menu').setAttribute('aria-expanded', String(visible))
  if (overlay) $('#shut').focus({ preventScroll: true })
  else if (leaving) $('#menu').focus({ preventScroll: true })
}
function thread() {
  return eligible(scope) ? bank(scope).current.turns : streams.get(scope) || []
}
// The side-by-side reading context and its focused view use the same thread.
// A separate free chat never inherits a chapter's unpublished draft.

let freeControls
let room = null
const transcript = () => room?.scroll || scrollBox
function recoverQuestion(value, source) {
  if (!value || !canChat()) return
  const current = bank(scope).current
  if ($('#question').value && $('#question').value !== value) {
    // Keep both the next draft and the interrupted question without splicing
    // their instructions or their passage references together.
    bank(scope).saved.unshift({
      id: crypto.randomUUID(),
      created: new Date().toISOString(),
      turns: [],
      draft: value,
      ...(source ? { draftPassage: source } : {}),
    })
    saveBank()
  } else {
    room?.select(source, 'Draft')
    fillDraft(value)
  }
}
function rememberDraft() {
  const field = $('#question')
  if (!field || !scope || !eligible(scope)) return
  const value = field.value || (working ? pendingQuestion : '')
  const c = bank(scope).current
  if (working && pendingQuestion)
    recoverQuestion(pendingQuestion, pendingRun?.passage)
  if (!value && !c.draft) return
  if (value) c.draft = value
  else delete c.draft
  saveBank()
}
function fillDraft(value) {
  const field = $('#question')
  field.value = value
  field.dispatchEvent(new Event('input', { bubbles: true }))
}
function insertExample(value, trigger, focus = true) {
  if (!value) return
  const field = $('#question')
  if (field.value && field.value !== value) {
    if (
      !confirm(
        'Keep your existing draft and append this example? Cancel leaves the draft untouched.',
      )
    )
      return
    value = field.value + '\n\n' + value
  }
  if (value.length > field.maxLength) {
    alert('This text exceeds the composer limit. Copy the example separately.')
    return
  }
  room?.open({ trigger, preload: true })
  fillDraft(value)
  if (focus) field.focus({ preventScroll: true })
}
let showTools = false
const wideWork = matchMedia('(min-width:1220px)')
function positionWorkspace() {
  const target = $('#work-record')
  if (!target) return
  const beside =
    wideWork.matches && (main.hidden || page === 'chat') && route() !== 'method'
  target.hidden = !target.firstElementChild || (!beside && !showTools)
  $('#work-jump')?.setAttribute('aria-expanded', String(!target.hidden))
  const parent = beside ? canvas : transcript()
  if (target.parentElement !== parent) parent.append(target)
  const summary = target.querySelector('details')
  if (summary && beside) summary.open = true
}
wideWork.addEventListener('change', positionWorkspace)
function handoffView(turn, i, latest) {
  if (!turn.handoff) return ''
  const template = turn.blankTemplate
  const separate = template && template !== turn.handoff
  const kind =
    turn.activeRequest?.blank || template === turn.handoff
      ? 'Blank template'
      : 'Draft request'
  return `<div class="handoff">
    <small>${latest ? kind : kind + ' · Earlier version'}</small>
    <pre class="request-copy" id="portable-${i}">${esc(turn.handoff)}</pre>
    <button data-copy="portable-${i}">Copy request</button><button data-request="${i}">Save request</button>
    <button data-adapt="${i}">Edit request</button>
    ${
      separate
        ? `<details><summary data-template-toggle="${i}">Blank template for another task</summary>
    <pre class="request-copy" id="template-${i}">${esc(template)}</pre>
    <button data-copy="template-${i}">Copy template</button><button data-save-template="${i}">Save template</button><button data-edit-template="${i}">Edit template</button></details>`
        : ''
    }
    <small>Reopen a saved text file in History and storage. Nothing is sent here.</small>
  </div>`
}
function editHandoff(text, kind, target) {
  const template = kind === 'template'
  const imported = kind === 'file'
  const title = imported
    ? 'Review a saved request'
    : template
      ? 'Adapt this template'
      : 'Edit your request'
  const note = imported
    ? 'This file is unverified. Check its instructions and remove sensitive information. Nothing has been sent or run.'
    : 'Fill any gaps and check the details before sharing. Edits here leave the original intact. Nothing is sent.'
  const key = target || (canChat() ? scope : 'tool:chat')
  const current = bank(key).current
  const limit = $('#question').maxLength
  panel(
    title,
    `<p id="request-note">${note}</p>
    <label for="thread-transfer">Your working copy</label>
    <textarea id="thread-transfer" aria-describedby="request-note draft-limit" spellcheck="false"></textarea>
    <div class="request-actions">
      <button id="copy-transfer">Copy text</button><button id="save-transfer">Save text</button>
      <button id="use-transfer" class="primary">Open in new chat as draft</button>
    </div>
    <small id="draft-limit" role="status"></small>`,
  )
  const area = $('#thread-transfer')
  const open = $('#use-transfer')
  area.value = text
  $('#save-transfer').dataset.name = template
    ? 'workforge-template.txt'
    : 'workforge-request.txt'
  function refresh() {
    const empty = !area.value.trim()
    $('#copy-transfer').textContent = 'Copy text'
    $('#copy-transfer').disabled = $('#save-transfer').disabled = empty
    open.disabled = empty || area.value.length > limit || working
    $('#draft-limit').textContent = working
      ? 'Wait for the current reply before opening another chat.'
      : area.value.length > limit
        ? `Shorten to ${limit} characters to open in chat. Copy and save keep the full text.`
        : persist
          ? 'New chat drafts save to history on this device.'
          : 'New chat drafts stay in this tab.'
  }
  area.oninput = refresh
  refresh()
  open.onclick = () => {
    if (
      key !== (target || (canChat() ? scope : 'tool:chat')) ||
      current !== bank(key).current ||
      working ||
      open.disabled
    )
      return
    const draft = area.value
    modal.close()
    switchChat(key, undefined, true)
    fillDraft(draft)
    $('#question').focus({ preventScroll: true })
  }
  modal.scrollTop = 0
  if (imported)
    modal.querySelector('[data-act="close"]').focus({ preventScroll: true })
  else area.focus({ preventScroll: true })
}
function messages() {
  updateHistory()
  if (modal.open && $('#use-transfer')) $('#thread-transfer').oninput()
  const empty = !thread().length && !working
  if ($('#intro')) $('#intro').hidden = !empty
  const record =
    !working && !empty && eligible(scope) ? workPanel(thread()) : ''
  canvas.classList.toggle('has-turns', !!thread().length)
  canvas.classList.toggle('has-project', !!record)
  $('#work-record').innerHTML = record
  $('#work-record').hidden = !record
  if ($('#work-jump')) $('#work-jump').hidden = !record
  positionWorkspace()

  if ($('#begin-here')) $('#begin-here').hidden = !empty
  $('#conversation').classList.toggle('occupied', !empty)
  $('#conversation').innerHTML =
    thread()
      .map(
        (
          t,
          i,
        ) => `<div class="me">${esc(t.question)}</div><section class="from">${t.archivedText ? '<small>Saved local AI reply · Transcript only</small><div class="bodytext">' + esc(t.archivedText) + '</div><small>Reconstructed guide</small>' : ''}<small>WorkForge · ${esc(t.mode || (t.exampleNote ? 'Worked example' : t.output ? 'Local tool' : 'Source guide'))}${t.trace?.authority?.social || t.trace?.authority?.scope === 'open' || t.releaseAnswer ? '' : t.mode === 'Workspace guide' ? ' · ' + link('method', 'Guide') : page === 'chat' && t.id === 'WF-M01' && t.mode !== 'Chapter guide' ? '' : ' · ' + link(t.id, t.id)}${t.trace?.authority?.replace ? ' · ' + esc(modelLabel(t)) : ''}</small><div class="bodytext" id="reply-${i}">${esc(approvedText(t))}</div>
 ${
   t.macroDraft
     ? `<span hidden id="draft-body-${i}">${esc(t.macroDraft.phrase)}</span><span hidden id="draft-trigger-${i}">${esc(t.macroDraft.trigger)}</span><button data-copy="draft-body-${i}">Copy phrase</button><button data-copy="draft-trigger-${i}">Copy shortcut</button><button data-save-macro="${i}">Download phrase</button>`
     : ''
 }
 ${handoffView(t, i, i === thread().length - 1)}
 ${t.lessonAnchor ? (document.querySelector('[data-reader]')?.dataset.reader === t.id ? `<button data-back="essay-${esc(t.lessonAnchor)}">See the full example</button>` : link(t.id, 'Open the lesson')) : ''}
 ${t.passage ? '<small class="passage-credit">Reading · ' + esc(resolvePassage(t.id, t.passage)?.title || 'Previous version') + '</small>' : ''}
 ${t.output?.calculation ? '<p class="byline">' + esc(t.output.calculation) + '</p>' : ''}
 ${t.exampleNote ? '<p class="byline">' + esc(t.exampleNote) + '</p>' : ''}
 ${t.output?.rows ? sales(t.output.rows).table : ''}
 ${modelLabel(t) && !t.trace.authority.replace ? '<h3>' + esc(modelLabel(t)) + '</h3><div class="bodytext">' + esc(t.generated) + '</div>' : ''}
 ${t.modelNotice ? '<small>' + esc(t.modelNotice) + '</small>' : ''}
 ${t.output?.sessionKind || t.output?.draftCopy ? '<button data-edit-work="' + i + '">Edit draft</button>' : ''}
 ${t.trace?.semantic?.practicePrompt ? `<span hidden id="practice-${i}">${esc(t.trace.semantic.practicePrompt)}</span><button data-copy="practice-${i}">Copy prompt</button>` : ''}
 ${t.trace?.semantic?.discovery && !t.trace.semantic.discovery.demo && i === thread().length - 1 ? '<button data-starter="Show me an example.">Try an example</button>' : ''}
 ${t.trace?.authority?.social ? '' : `<button data-copy="reply-${i}">Copy answer</button>`}
 ${eligible(scope) && !t.handoff && !t.trace?.authority?.social && !['private', 'restricted'].includes(t.trace?.authority?.mode) && t.learningState?.kind !== 'clarify' ? '<button data-transfer="' + i + '">Continue in another AI</button>' : ''}
 ${t.output?.doc ? `<button data-text="${i}">Text</button><button data-print="${i}">HTML</button><button data-document="${i}">Document JSON</button><details><summary>Complete brief and revisions</summary><pre id="brief-${i}">${esc(t.output.prompt)}</pre><button data-copy="brief-${i}">Copy brief</button></details>` : ''}
 ${t.restored ? '<small>Restored text · locally reconstructed tools</small>' : ''}
 ${t.output ? `<button data-file="${i}">Download ${esc(t.output.name)}</button><button data-trace="${i}">Save receipt</button>` : ''}${i === thread().length - 1 ? continueReading(page, t) : ''}</section>`,
      )
      .join('') +
    (working
      ? '<div class="me arriving">' +
        esc(pendingQuestion) +
        '</div><section class="from"><p role="status" class="busy"></p></section>'
      : '')
  $('#send').hidden = working
  $('#send').disabled = working
  if (!working) $('#send').ariaLabel = 'Send'
  $('#cancel').hidden = !working
  room?.status()
}
function model() {
  if (!$('#ai')) return
  if (state.phase === 'Ready') $('#use-model').checked = useLocal
  $('#ai').textContent = 'Local AI · ' + state.phase
  $('#generation').hidden = state.phase !== 'Ready'
  if (!['Ready', 'Generating'].includes(state.phase))
    $('#use-model').checked = useLocal = false
  if (
    !/Checking|Acquiring|Verifying|Loading|Initializing|Generating|Ready/.test(
      state.phase,
    )
  )
    refreshInventory()
  if ($('#guide-state'))
    $('#guide-state').textContent = $('#use-model').checked
      ? 'Guide + local generation'
      : 'Built-in guide'
}
window.addEventListener('intelligence', () => {
  if (
    state.phase === 'Ready' &&
    state.events.at(-1)?.id === profiles[state.profile]?.id
  )
    useLocal = true
  model()
})
function halt() {
  showTools = false
  clearTimeout(draftTimer)
  expandChrome()
  clearReplyMotion(transcript())
  pendingRun?.controller.abort()
  pendingRun?.cease?.()
  pendingRun = null
  pendingQuestion = ''

  serial++
  working = false
  if (state.phase === 'Generating') stop()
}
const checkKeyboard = new URLSearchParams(location.search).get('guide-check') === '1'
  ? studioMeasurements() : null
let releaseViewport, stopCheck
function enterStudioViewport() {
  if (releaseViewport) return
  releaseViewport = followViewport()
  stopCheck = checkKeyboard?.()
}
function leaveStudioViewport() {
  stopCheck?.()
  stopCheck = null
  releaseViewport?.()
  releaseViewport = null
}
let renderedRoute
function render({ replaced = false } = {}) {
  renderedRoute = route()
  if (findArticle(page)) {
    resume = page
    positions.set(page, scrollBox.scrollTop)
  }
  // A replaced bank already owns its draft. Never persist the previous field over it.
  if (!replaced) rememberDraft()
  halt()
  freeControls?.abort()
  freeControls = null
  room?.dispose()
  room = null
  $('#work-record')?.remove()
  canvas.classList.remove('has-project', 'field-manual')
  dispose?.()
  dispose = null
  snapshot = null
  modal.close()
  if (onLanding()) {
    leaveStudioViewport()
    if ($('#menu')) drawer(false)
    page = scope = null
    return
  }
  enterStudioViewport()
  const r = route()
  const moduleLaunch = r.startsWith('module/') && findModule(r.slice(7))
  page =
    moduleLaunch?.readingId ||
    {
      learn: 'WF-M01',
      practice: 'WF-M01',
      build: 'WF-M01',
      mentor: 'chat',
      coordinator: 'chat',
      method: 'chat',
      library: 'textbooks',
      studios: 'macro',
    }[r] ||
    r
  if (book(page)) page = articles.find((a) => a.book === page).id
  if (r.startsWith('module/') && !moduleLaunch) page = 'modules'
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
  scope = active
    ? page
    : 'tool:' +
      (page === 'chat' && ['coordinator', 'method'].includes(r) ? r : page)
  selectSession(!!moduleLaunch)
  canvas.classList.toggle('free-chat', page === 'chat')
  canvas.classList.toggle('reading-mode', !!active)
  $('#dock').classList.toggle('conversation', page === 'chat')
  const label =
    app?.name ||
    (page === 'chat'
      ? 'Free chat'
      : findModule(active?.id)?.title ||
        active?.guide?.title ||
        active?.title ||
        spaces[page] ||
        'WorkForge')
  if (app) streams.delete(scope)
  canvas.classList.toggle('field-manual', r === 'method')
  $('#conversation').insertAdjacentHTML(
    'afterend',
    '<div id="work-record" tabindex="-1" hidden></div>',
  )
  rail.innerHTML = tray(r, icon)
  $('#bar').innerHTML =
    `<button id="menu" aria-controls="rail" aria-label="Toggle navigation">${icon('panel-left')}</button><span id="chat-title">WorkForge</span><button id="save-thread" hidden aria-label="Save chat"></button>${active ? '<button id="mark" aria-label="Bookmark chapter" aria-pressed="' + marks.has(page) + '">' + icon('bookmark') + '</button>' : ''}<button id="work-jump" hidden aria-label="Open current work and coordinator" title="Current work">${icon('compass')}<span>My work</span></button><button aria-label="Switch theme" id="theme">${icon(mode() ? 'sun' : 'moon')}</button><button id="prefs" aria-label="Conversation history and storage" title="Conversation history and storage">${icon('history')}</button>`
  $('#dock').innerHTML =
    `<form id="ask"><div class="compose"><textarea rows="2" class="single-line" maxlength="2000" id="question" aria-label="Ask WorkForge" placeholder="${active ? 'Ask about this chapter…' : page === 'chat' ? (r === 'method' ? 'Ask about this guide…' : 'Share an idea or problem…') : 'Ask WorkForge…'}" autocapitalize="sentences" spellcheck="true"></textarea><button id="send" aria-label="Send">${icon('arrow-up')}</button><button type="button" id="cancel">Stop</button></div>
    <div class="session"><span title="${esc(label)}">${page === 'chat' ? 'Workspace' : esc(context.id)}<span class="mode-detail"> · <span id="guide-state">Built-in guide</span></span></span><label id="generation" hidden title="Use local AI for Coordinator-reviewed answers in this session"><input type="checkbox" id="use-model" aria-label="Local draft · Use local AI for Coordinator-reviewed answers in this session">Use local AI</label><small id="persistence" role="status">${eligible(scope) ? (persist ? 'Local history on' : 'This tab only') : 'Tool session'}</small><button type="button" id="ai" data-act="ai"></button><button type="button" id="fresh">New chat</button></div></form>`
  if (canChat() && bank(scope).current.draft)
    fillDraft(bank(scope).current.draft)
  $('#use-model').onchange = () => {
    useLocal = $('#use-model').checked
    model()
  }
  if (unavailableHistory) warning()
  tree()
  drawer(false)
  $('#search').oninput = (e) => tree(e.target.value)
  const learning = r === 'studio' || r.startsWith('studio/')
  const publication = learning || page === 'modules' || Object.hasOwn(pages, page)
  canvas.classList.toggle('publication', publication)
  main.innerHTML = learning
    ? '<section class="uplift" aria-label="Project Studio"></section>'
    : publication
    ? page === 'modules'
      ? directory()
      : pages[page](resume)
    : active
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
                : r === 'method'
                  ? methodPage()
                  : welcome(icon, r === 'coordinator')
  if (learning) learningWorkspace(main.querySelector('.uplift'), r, (text, lessonId, ref) => {
    if(!text || text.length > 2000) return alert('Shorten the draft to at most 2,000 characters first.')
    switchChat(lessonId && findModule(lessonId) ? lessonId : 'tool:chat', undefined, true)
    if (ref) room?.select(ref, 'Selected')
    fillDraft(text)
  })
  if (r.startsWith('module/') && !moduleLaunch)
    $('#module-directory h1').insertAdjacentHTML(
      'afterend',
      '<p role="status">That module link is unavailable. Choose a subject below.</p>',
    )
  if (page === 'chat') {
    freeControls = new AbortController()
    bindChatChrome(canvas, scrollBox, freeControls.signal)
  }
  if (page === 'textbooks') setupLibrary()
  if (page === 'modules')
    $('#module-search').oninput = (e) => {
      $('#directory-list').innerHTML = moduleList(e.target.value)
    }
  if ($('#horizon')) landscape($('#horizon'))
  if (active) {
    setupReader(active)
    if (findModule(active.id)) main.querySelector('h1')?.insertAdjacentHTML('afterend',
      `<nav class="ul-lesson" aria-label="Apply this lesson"><a href="#studio/tutor/${active.id}">Lesson tutor</a><a href="#studio/notes/${active.id}">Notebook</a><a href="#studio/project/${active.id}">Project Studio ↗</a></nav>`)
    room = readingRoom({
      article: main.querySelector('article[data-reader]'),
      subject: findModule(active.id) || active,
      session: bank(scope).current,
      icon,
      icons,
      busy: () => working,
      showSettings: panel,
      onStop: () => $('#cancel').click(),
      onHide: () => {
        pendingRun?.finishReveal?.()
        if (!working) rememberDraft()
      },
    })
    if (canChat() && bank(scope).current.draft) room.status()
  }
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
      if (r) $('#question').focus({ preventScroll: true })
    })
  afterCourse()
  mounted()
  messages()
  model()
  icons()
  document.title =
    (main.querySelector('h1')?.innerText || 'Assistant') + ' · WorkForge'
  scrollBox.scrollTop = positions.get(page) || 0
  if (r === 'drafting') $('#drafting-desk')?.scrollIntoView()
  if (page === 'chat' && r !== 'method' && thread().length)
    scrollBox.scrollTop = scrollBox.scrollHeight
  if (page === 'chat' && r !== 'method' && !mobile.matches)
    $('#question').focus({ preventScroll: true })
  else main.focus({ preventScroll: true })
  if (room && history.state?.readerOverlay) room.open({ push: false })
}
const mode = () => document.documentElement.dataset.mode === 'dark'
document.addEventListener('click', async (ev) => {
  const b = ev.target.closest('button,a')
  if (!b || b.closest('.uplift')) return
  const d = b.dataset
  if (b.id === 'storage-link') drawer(false)
  if (b.id === 'new-thread') return switchChat('tool:chat', undefined, true)
  if (b.id === 'save-thread' && canChat())
    return editThread(scope, bank(scope).current, 'pin')
  if (onLanding()) return
  if (d.discuss && !ev.metaKey && !ev.ctrlKey && !ev.shiftKey && !ev.altKey) {
    ev.preventDefault()
    return switchChat(d.discuss)
  }
  if (b.classList.contains('skip')) {
    ev.preventDefault()
    ;(main.hidden ? $('#question') : main).focus()
    return
  }
  const item = b.closest('.chat-item')
  if (item) {
    const { key, id } = item.dataset
    const chat = threadIndex().find(
      (x) => x.key === key && x.chat.id === id,
    )?.chat
    if (chat)
      return d.options !== undefined
        ? optionsFor(key, chat)
        : switchChat(key, id, true)
  }
  if (b.closest('#rail') && b.matches('a')) drawer(false)
  if (b.id === 'menu') {
    document.body.classList.add('tray-motion')
    if (!mobile.matches) document.body.classList.toggle('folded')
    drawer(mobile.matches)
  }
  if (d.open && ['theme', 'ai', 'prefs'].includes(d.open))
    $('#' + d.open).click()
  if (d.styleChat || d.customize) {
    const style = patterns.find((p) => p.key === (d.styleChat || d.customize))
    if (!style) return
    if (d.customize) return editHandoff(style.template, 'template', style.id)
    switchChat(style.id, undefined, true)
    fillDraft(
      'Prepare a prompt for another AI using the ' + style.title + ' style. ',
    )
    $('#question').focus({ preventScroll: true })
    return
  }
  if (d.shelfExport) saveFile(d.shelfExport, d.shelfContent)
  if (d.saveMethod) {
    const node = document.getElementById(d.saveMethod)
    if (node?.closest('.practice-guide'))
      saveFile(d.saveMethod + '.txt', node.innerText)
  }
  if (b.id === 'work-jump') {
    const pane = $('#work-record')
    showTools = pane.hidden
    positionWorkspace()
    if (pane.hidden) return
    pane.scrollIntoView({ block: 'nearest' })
    pane.querySelector('summary')?.focus({ preventScroll: true })
  }
  if (d.produce && !working && eligible(scope) && b.closest('#work-record')) {
    const output = outputs.find((o) => o[0] === d.produce)
    if (!output) return
    // Preserve a partially dictated thought while the local coordinator runs.
    const draft = $('#question').value
    fillDraft(output[4])
    $('#ask').requestSubmit()
    if (draft) fillDraft(draft)
  }
  if (room?.isOpen() && b.getAttribute('href') === '#' + scope) {
    ev.preventDefault()
    room.dismiss()
    return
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
      'History and storage',
      `<p>Chapter and free chat histories are separate. Tool sessions are temporary. Unencrypted browser storage is local to this device and address. Clearing site data removes saved history and may also remove models. Use fictional inputs. Choose New chat to keep this conversation and start another in the same place. Export before changing sites.</p>
      <label><input id="remember" type="checkbox" ${persist ? 'checked' : ''}> Save conversations, drafts and artifacts locally. Turning off clears saved copies.</label>
      ${
        eligible(scope)
          ? `<button id="archive">Export conversations</button>${blocked.has(scope) ? '<button id="original-chat">Download earlier archive</button>' : ''}<label>Review a saved request or template<input id="load-request" type="file" accept=".txt,text/plain"></label><label>Read a saved transcript without restoring it<input id="read-backup" type="file" accept=".json"></label>${scope === 'tool:coordinator' ? '<label>Open an undecided comparison work order as a new draft<input id="load-comparison" type="file" accept=".txt"></label>' : ''}<label>Open a prompt packet from this chapter<input id="load-packet" type="file" accept=".yaml,.yml"></label><label>Restore to this context<input type="file" id="load-chat" accept=".json"></label><p id="chat-note" role="status"></p>${bank(
              scope,
            )
              .saved.map(
                (x, i) =>
                  '<button data-history="' +
                  i +
                  '">' +
                  esc(chatTitle(x)) +
                  '</button>',
              )
              .join('')}`
          : ''
      }
      <button id="erase">Clear all conversations</button>`,
    )
  if (d.packetExample !== undefined || d.packetRevision !== undefined) {
    insertExample(
      d.packetExample !== undefined ? packetQuestion : packetCorrection,
      b,
    )
  }
  if (d.savePacket !== undefined)
    saveFile(
      'room-' + d.savePacket + '.yaml',
      document.getElementById(d.savePacket).textContent,
    )
  if (d.history !== undefined) {
    return switchChat(scope, bank(scope).saved[+d.history]?.id)
  }
  if (b.id === 'original-chat' && blocked.has(scope) && stored(scope))
    saveFile('workforge-earlier-conversations.json', stored(scope))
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
    insertExample(item[1], b)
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
    halt()
    for (const a of articles) store(a.id, null)
    streams.clear()
    fillDraft('')
    blocked.clear()
    unavailableHistory = false
    forget()
    if (room) {
      history.replaceState({}, '')
      return render({ replaced: true })
    }
    halt()
    messages()
    modal.close()
  }
  if (b.id === 'fresh') {
    if (canChat()) return switchChat(scope, undefined, true)
    halt()
    fillDraft('')
    streams.delete(scope)
    messages()
    $('#question').focus({ preventScroll: true })
  }
  if (b.id === 'cancel') {
    const interrupted = pendingRun?.partial
    if (canChat()) recoverQuestion(pendingQuestion, pendingRun?.passage)
    else if (!$('#question').value) fillDraft(pendingQuestion)
    halt()
    messages()
    interrupted?.()
  }
  if (d.back !== undefined) {
    room?.dismiss({ instant: true })
    const here = document.getElementById(d.back)
    if (here) {
      here.tabIndex = -1
      here.focus({ preventScroll: true })
      here.scrollIntoView()
    }
  }
  if (d.starter && !working && page === 'chat') {
    insertExample(d.starter, b, !mobile.matches)
    return
  }
  if (d.example !== undefined) insertExample(b.dataset.example, b)
  if (d.suggest !== undefined) insertExample(b.textContent, b)
  if (d.transfer !== undefined && eligible(scope)) {
    const excerpt = thread().slice(0, Number(d.transfer) + 1)
    const text = portableThread(
      excerpt,
      findModule(scope)?.title ||
        (route() === 'coordinator'
          ? 'Executive Coordinator'
          : page === 'chat'
            ? 'Free chat'
            : context.title),
    )
    panel(
      'Take this conversation with you',
      `<p>Review this thread up to the selected reply. Remove sensitive details or irrelevant turns, then paste the text into your chosen assistant. Files stay separate. Nothing is sent from here.</p>
    <label for="thread-transfer">Editable instructions and transcript</label>
    <textarea id="thread-transfer" spellcheck="true"></textarea>
    <button id="copy-transfer">Copy text</button> <button id="save-transfer">Save text</button>`,
    )
    $('#thread-transfer').value = text
  }
  if (b.id === 'copy-transfer') {
    const area = $('#thread-transfer')
    try {
      await navigator.clipboard.writeText(area.value)
      b.textContent = 'Copied'
    } catch {
      area.select()
      b.textContent = 'Selected for copying'
    }
  }
  if (b.id === 'save-transfer')
    saveFile(
      b.dataset.name || 'continue-in-another-assistant.txt',
      $('#thread-transfer').value,
    )
  if (d.copy) {
    const el = document.getElementById(d.copy)
    if (!el) return
    try {
      await navigator.clipboard.writeText(el.textContent)
      b.textContent = 'Copied'
    } catch {
      if (el.hidden) el.hidden = false
      getSelection().selectAllChildren(el)
      b.textContent = 'Selected for copying'
    }
  }
  if (d.saveMacro !== undefined) {
    const macro = thread()[Number(d.saveMacro)]?.macroDraft
    if (macro) saveFile('reusable-macro.txt', macro.phrase)
  }
  if (d.request !== undefined) {
    const request = thread()[Number(d.request)]?.handoff
    if (request) saveFile('workforge-request.txt', request)
    return
  }
  if (d.saveTemplate !== undefined) {
    const template = thread()[Number(d.saveTemplate)]?.blankTemplate
    if (template) saveFile('workforge-template.txt', template)
    return
  }
  if (d.adapt !== undefined || d.editTemplate !== undefined) {
    const turn = thread()[Number(d.adapt ?? d.editTemplate)]
    const template = d.editTemplate !== undefined
    const request = template ? turn?.blankTemplate : turn?.handoff
    if (request) editHandoff(request, template ? 'template' : 'request')
    return
  }
  if (d.editWork !== undefined) {
    const o = thread()[Number(d.editWork)]?.output
    if (!o?.sessionKind && !o?.draftCopy) return
    panel(
      'Edit your draft',
      '<p>Only this copy changes. The original stays in the conversation. Review the contents before using them elsewhere.</p><label for="thread-transfer">Your working copy</label><textarea id="thread-transfer"></textarea><button id="copy-transfer">Copy text</button><button id="save-transfer">Save edited file</button>',
    )
    $('#thread-transfer').value = o.body
    $('#save-transfer').dataset.name = o.name.replace(/\.txt$/, '-edited.txt')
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
          candidate: releaseInfo.candidate,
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
      blocked.clear()
      unavailableHistory = false
      for (const a of articles) store(a.id, null)
    } else {
      for (const key of new Set(threadIndex().map((x) => x.key))) saveBank(key)
    }
    updateHistory()
    $('#persistence').textContent = persist
      ? 'Local history on'
      : 'This tab only'
  }
})
document.addEventListener('keydown', (e) => {
  if (onLanding()) return
  if (
    !modal.open &&
    room?.isOpen() &&
    (e.metaKey || e.ctrlKey) &&
    !e.isComposing
  ) {
    if (e.key.toLowerCase() === 'k') {
      e.preventDefault()
      room.dismiss({ instant: true })
      drawer(mobile.matches)
      document.body.class.remove('folded')
      drawer(mobile.matches)
      $('#search').focus()
      return
    }
    if (e.shiftKey && e.key.toLowerCase() === 'o') {
      e.preventDefault()
      $('#fresh').click()
      return
    }
  }
  if (!modal.open && (e.metaKey || e.ctrlKey) && !e.isComposing) {
    if (e.key.toLowerCase() === 'k') {
      e.preventDefault()
      document.body.classList.add('tray-motion')
      document.body.classList.remove('folded')
      drawer(mobile.matches)
      $('#search').focus()
    }
    if (e.shiftKey && e.key.toLowerCase() === 'o') {
      e.preventDefault()
      $('#new-thread').click()
    }
  }
  if (e.target.closest('#scroll')) {
    if (['PageDown', 'ArrowDown', 'End'].includes(e.key)) scrollChrome(20)
    if (['PageUp', 'ArrowUp', 'Home'].includes(e.key)) expandChrome()
  }

  if (
    !modal.open &&
    e.key === 'Escape' &&
    document.body.classList.contains('opened')
  ) {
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
// Move only the transcript. Scrolling ancestors on send can pan the
// keyboard viewport again and take the input out of view.
function showLatestQuestion() {
  const scrollBox = transcript()
  const message = $('#conversation .me:last-of-type')
  if (message)
    scrollBox.scrollTop +=
      message.getBoundingClientRect().top -
      scrollBox.getBoundingClientRect().top
}

// A pointer tap on Send should leave the keyboard and caret in the field.
// Native button activation and keyboard navigation still use form submission.
document.addEventListener('pointerdown', (e) => {
  if (e.target.closest('#send') && document.activeElement === $('#question'))
    e.preventDefault()
})
document.addEventListener('input', (e) => {
  if (e.target.id === 'question') {
    fitDraft(e.target)
    if (!canChat()) return
    const key = scope,
      c = bank(key).current
    if (e.target.value) c.draft = e.target.value
    else delete c.draft
    room?.rememberSource()
    room?.status()
    clearTimeout(draftTimer)
    draftTimer = setTimeout(() => {
      saveBank(key)
      updateHistory()
    }, 350)
  }
})
document.addEventListener('submit', async (ev) => {
  if (ev.target.id !== 'ask') return
  ev.preventDefault()
  const field = $('#question'),
    q = field.value.trim()
  if (!q || working || (room && !room.isOpen())) return
  const id = ++serial,
    old = thread(),
    a = context
  const scrollBox = transcript()
  const owner = canChat() ? bank(scope).current : null
  const run = {
    controller: new AbortController(),
    passage: room?.consume(),
    scope,
    owner,
  }
  const current = () =>
    id === serial &&
    run.scope === scope &&
    (!owner || bank(scope).current === owner)

  pendingRun = run
  working = true
  pendingQuestion = q
  clearTimeout(draftTimer)
  if (owner) {
    delete owner.draft
    room?.rememberSource()
  }
  field.value = ''
  field.style.height = 'auto'
  messages()
  const motion = fieldConversation(scrollBox, field, $, () => state.phase)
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
      app
        ? page
        : page === 'chat'
          ? route() === 'method'
            ? 'method'
            : 'chat'
          : a.id,
      '',
      null,
      {
        id,
        threadId: owner?.id || scope,
        passage: run.passage,
        signal: run.controller.signal,
        module: moduleContext(scope),
        onPhase(label) {
          if (pendingRun !== run || run.controller.signal.aborted) return
          const phase = box.querySelector('.reply-phase')
          if (phase) phase.firstChild.data = label
        },
      },
    )
    if (!current()) return
    reply.time = new Date().toISOString()
    reply.model = reply.generated
      ? profiles[state.profile]?.id || 'local'
      : 'model-off'
    if (
      !matchMedia('(prefers-reduced-motion: reduce)').matches &&
      !document.hidden &&
      (!room || room.isOpen())
    ) {
      const span = document.createElement('div')
      span.className = 'bodytext'
      run.cease()
      box.replaceChildren(span)
      box.removeAttribute('role')
      run.social = reply.trace.authority.social
      await motion.reveal(
        span,
        {
          text:
            approvedText(reply) +
            (modelLabel(reply) && !reply.trace.authority.replace
              ? '\n\n' + modelLabel(reply) + '\n' + reply.generated
              : ''),
        },
        run,
      )
      if (!current()) return
    }
    if (owner) {
      owner.turns.push(reply)
      saveBank()
    } else streams.set(scope, [...old, reply].slice(-30))
  } catch {
    if (id === serial) {
      working = false
      if (owner) recoverQuestion(q, run.passage)
      else if (!field.value) fillDraft(q)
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
      motion.beforeCommit()
      messages()
      motion.afterCommit()
      room?.completed()
      if (
        scrollBox.dataset.following === 'true' &&
        matchMedia('(prefers-reduced-motion: reduce)').matches
      ) {
        const reply = $('#reply-' + (thread().length - 1))
        const top = scrollBox.getBoundingClientRect().top
        if (reply && reply.getBoundingClientRect().top < top)
          scrollBox.scrollTop += reply.getBoundingClientRect().top - top - 38
      }
    }
  }
})
mobile.addEventListener('change', () => {
  document.body.classList.remove('tray-motion')
  drawer(false)
})
restoreSessions().then(() => {
  window.addEventListener('hashchange', render)
  // Same-module Back and Forward traversal does not fire hashchange.
  window.addEventListener('popstate', () => {
    if (
      !onLanding() &&
      renderedRoute === route() &&
      canChat() &&
      history.state?.wfThread &&
      history.state.wfThread !== bank(scope).current.id
    )
      render()
    else if (!onLanding() && renderedRoute === route() && room) {
      if (modal.open && room.isOpen() && !history.state?.readerOverlay) {
        // Back consumed the room entry while a nested panel had focus.
        // Restore just that entry, leaving the underlying chat mounted.
        modal.close()
        history.pushState(
          {
            wfThread: bank(scope).current.id,
            readerOverlay: true,
            readerStack: true,
          },
          '',
        )
        return
      }
      if (modal.open) modal.close()
      room.presentHistory()
    }
  })
  render()
})
window.addEventListener('pageshow', event => {
  if (event.persisted && !onLanding()) enterStudioViewport()
})
window.addEventListener('pagehide', () => {
  leaveStudioViewport()
  if (persist && canChat()) saveBank()
})

document.addEventListener('change', async (ev) => {
  if (ev.target.id === 'load-request') {
    const input = ev.target
    const file = input.files[0]
    if (!file || !canChat()) return
    input.value = ''
    const key = scope
    const current = bank(key).current
    const visible = () =>
      key === scope &&
      bank(key).current === current &&
      input.isConnected &&
      modal.open
    input.disabled = true
    try {
      const text = await readRequest(file)
      if (visible()) editHandoff(text, 'file')
    } catch (err) {
      if (visible()) $('#chat-note').textContent = err.message
    } finally {
      input.disabled = false
    }
    return
  }
  if (ev.target.id === 'read-backup' || ev.target.id === 'load-comparison') {
    const input = ev.target,
      file = input.files[0],
      key = scope
    if (!file || !eligible(key) || working) return
    try {
      if (file.size > 5000000) throw Error()
      const raw = await file.text()
      if (key !== scope || !input.isConnected || !modal.open || working) return
      if (input.id === 'read-backup') {
        const text = await transcriptOnly(key, raw)
        if (key !== scope || !input.isConnected || !modal.open || working)
          return
        panel(
          'Earlier transcript',
          '<p>Historical text only. This archive may contain incorrect answers. Nothing has been restored, approved or sent.</p><pre class="request-copy">' +
            esc(text) +
            '</pre>',
        )
      } else if (key === 'tool:coordinator') {
        const draft = comparisonDraft(raw)
        modal.close()
        switchChat(key)
        fillDraft(draft)
        $('#question').focus()
      }
    } catch {
      if ($('#chat-note'))
        $('#chat-note').textContent =
          input.id === 'read-backup'
            ? 'Invalid or damaged conversation archive for this context.'
            : 'Use an unmodified comparison work order with no decision or pending change. You can also review the text manually. Nothing imported.'
    }
    input.value = ''
    return
  }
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
        { threadId: session.id, module: moduleContext(key) },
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
      room?.open()
      showLatestQuestion()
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
      (thread().length || bank(key).saved.length || bank(key).current.draft) &&
      !confirm('Replace the conversations in this context?')
    )
      return
    halt()
    install(key, backup)
    blocked.delete(key)
    history.replaceState({ wfThread: backup.current.id }, '')
    if (room) {
      saveBank()
      return render({ replaced: true })
    }
    fillDraft(backup.current.draft || '')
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
