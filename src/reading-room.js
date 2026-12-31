import { passages, resolvePassage } from './passage.js'
import { esc } from './board.js'
import { fitDraft } from './viewport.js'
import { composerMotion } from './reader-motion.js'
import { bindChatChrome } from './studio-motion.js'
import './reading-room.css'

// Nothing here submits a question. Only the existing form owns execution.
const byId = (id) => document.getElementById(id)
const normalize = (s) => s?.trim().replace(/\s+/gu, ' ')
const savedScroll = new WeakMap()
function visibleAnchor(root) {
  const edge = root.getBoundingClientRect().top
  const node = [...root.querySelectorAll('h2,h3,p,pre,figure,li')].find(
    (el) => {
      const b = el.getBoundingClientRect()
      return b.height && b.bottom > edge + 8
    },
  )
  return {
    node,
    offset: node ? node.getBoundingClientRect().top - edge : 0,
    top: root.scrollTop,
    width: root.clientWidth,
  }
}
function restoreAnchor(root, anchor) {
  if (!anchor) return
  if (root.clientWidth === anchor.width || !anchor.node?.isConnected)
    root.scrollTop = anchor.top
  else
    root.scrollTop +=
      anchor.node.getBoundingClientRect().top -
      root.getBoundingClientRect().top -
      anchor.offset
}

// Match only author-controlled blocks registered by the instructional source.
// A DOM selection identifies a block. Its contents never become a model input.
function sourceIndex(article, id) {
  const options = passages(id)
  const exact = new Map(options.map((o) => [normalize(o.text), o]))
  const sources = new Map()
  let heading = article.querySelector('h1').textContent
  for (const node of article.querySelectorAll(
    'h2,h3,p,pre,.reply,.response,[data-essay]',
  )) {
    if (node.matches('h2,h3')) {
      heading = node.textContent.trim()
      continue
    }
    if (node.closest('form,nav,textarea,[contenteditable],.portable,[hidden]'))
      continue
    const ref = exact.get(normalize(node.textContent))
    if (!ref) continue
    sources.set(node, {
      ...ref,
      label: heading,
      original: normalize(node.textContent),
    })
    node.dataset.sourceId = ref.id
  }
  return sources
}
function pickSource(root, sources) {
  const { top, bottom } = root.getBoundingClientRect()
  const selection = getSelection()
  let pick,
    score = 0
  const target = top + (bottom - top) * 0.4
  for (const [node, item] of sources) {
    const r = node.getBoundingClientRect()
    const height = Math.min(bottom, r.bottom) - Math.max(top, r.top)
    if (height <= 0 || normalize(node.textContent) !== item.original) continue
    if (
      selection &&
      !selection.isCollapsed &&
      node.contains(selection.anchorNode) &&
      node.contains(selection.focusNode)
    )
      return { item, selected: true }
    const weight =
      height /
      (Math.min(140, r.height) + 1) /
      (1 +
        Math.abs(
          (Math.min(bottom, r.bottom) + Math.max(top, r.top)) / 2 - target,
        ) /
          125)
    if (weight > score) {
      pick = item
      score = weight
    }
  }
  return { item: pick }
}

export function readingRoom({
  article,
  subject,
  session,
  icon,
  icons,
  onStop,
  busy,
  onHide,
  showSettings,
}) {
  const controller = new AbortController(),
    { signal } = controller
  const canvas = byId('canvas'),
    reader = byId('scroll'),
    dock = byId('dock'),
    log = byId('conversation')
  const bar = byId('bar'),
    field = byId('question')
  const sources = sourceIndex(article, subject.id)
  const name = subject.title
  const strip = document.createElement('div')
  strip.id = 'reader-strip'
  strip.innerHTML =
    '<div class="reader-actions"><button id="reader-launch" type="button" aria-haspopup="dialog" aria-controls="reader-chat" aria-expanded="false">' +
    icon('message-circle') +
    '<span></span><i>' +
    icon('arrow-up-right') +
    '</i></button><button id="reader-stop" type="button" hidden>Stop</button></div><span class="reply-announcement" role="status" id="reader-status"></span>'
  const dialog = document.createElement('dialog')
  dialog.id = 'reader-chat'
  dialog.setAttribute('aria-labelledby', 'reader-title')
  dialog.innerHTML = `<div id="reader-bar" role="group" aria-label="Conversation controls"><button type="button" id="reader-close" aria-label="Return to reading" title="Return to reading">${icon('chevron-left')}</button><div id="thread-title"><h1 id="reader-title">${esc(name)}</h1></div></div>
 <div id="chat-scroll" tabindex="0" role="region" aria-label="Module conversation"><section id="begin-here"><div class="reader-mark">${icon('message-circle')}</div><h2>Ask about this lesson</h2><p class="module-purpose">${esc(subject.objective)}</p><aside id="passage-preview" hidden><strong></strong><p></p></aside>
 <p class="passage-tip">Tap the passage title below to change what you’re asking about. Clear it with × to discuss the whole lesson.</p></section></div>
 <div id="reader-context"><button type="button" id="reader-source" aria-label="Review or change the reading passage">${icon('book-open')}<span></span>${icon('chevron-right')}</button><button type="button" id="reader-unlink" title="Clear passage" aria-label="Clear passage">${icon('x')}</button></div>`
  canvas.append(strip, dialog)
  const launch = byId('reader-launch'),
    close = byId('reader-close'),
    scroll = byId('chat-scroll'),
    head = byId('reader-bar')
  const choice = byId('reader-source'),
    unlink = byId('reader-unlink')
  const work = byId('work-record')
  scroll.append(log, work)
  dialog.append(dock)
  const showControls = bindChatChrome(dialog, scroll, signal)
  dock.classList.add('conversation')
  const buttons = ['save-thread', 'work-jump', 'prefs'].map((id) => {
    const el = byId(id),
      marker = document.createComment(id)
    el.before(marker)
    return { el, marker }
  })
  const state = savedScroll.get(session) || { top: 0, follow: true }
  savedScroll.set(session, state)
  let ref = null,
    refMode = '',
    anchor,
    closing = false,
    ready = false,
    capture,
    focusTarget,
    backPending = false
  const isOpen = () => dialog.open && !closing
  function status() {
    const line = busy()
      ? 'Working on your reply…'
      : ready
        ? 'Reply ready'
        : session.draft
          ? 'Resume draft'
          : session.turns.length
            ? 'Resume chat'
            : 'Ask about this chapter…'
    launch.querySelector('span').textContent = line
    launch.setAttribute('aria-label', line + ' · ' + name)
    byId('reader-stop').hidden = !busy()
    byId('reader-status').textContent = isOpen()
      ? ''
      : ready
        ? 'Reply ready. Open chat to read it.'
        : busy()
          ? 'Preparing a reply.'
          : ''
  }
  function select(next, mode = 'Reading') {
    const item = next && resolvePassage(subject.id, next)
    ref = item?.ref || null
    refMode = mode
    unlink.hidden = !ref
    const preview = byId('passage-preview')
    preview.hidden = !item
    if (item) {
      preview.querySelector('strong').textContent = item.title
      const text = item.text.trim()
      preview.querySelector('p').textContent =
        text.length <= 260
          ? text
          : text.slice(0, 255).replace(/\s+\S*$/u, '') + '…'
    }
    const label = item
      ? mode + ' · ' + item.title
      : mode === 'Unavailable'
        ? 'Passage changed · Choose again'
        : 'Choose a passage'
    choice.querySelector('span').textContent = label
    choice.title = label
    choice.setAttribute('aria-label', label + '. Review or change passage')
  }
  function rememberSource() {
    if (!session.draft) {
      delete session.draftPassage
      delete session.draftPassageStale
      delete session.draftWithoutPassage
      return
    }
    const draftSource =
      ref ?? (refMode === 'Follow-up' ? session.turns.at(-1)?.passage : null)
    if (draftSource) session.draftPassage = draftSource
    else delete session.draftPassage
    session.draftPassageStale = refMode === 'Unavailable'
    session.draftWithoutPassage = !draftSource && refMode !== 'Follow-up'
  }
  function choosePassage() {
    const items = [
      ...new Map([...sources.values()].map((i) => [i.id, i])).values(),
    ]
    const active = ref && resolvePassage(subject.id, ref)
    showSettings(
      'Reading passage',
      `<p>Choose a passage for your next question. You can also ask about a different subject.</p><div id="reference-list">${items.map((o, i) => `<button type="button" data-ref="${i}" aria-pressed="${o.id === active?.id}"><strong>${esc(o.title)}</strong><span>${esc(o.text)}</span></button>`).join('')}</div>`,
    )
    const list = byId('reference-list')
    list
      .querySelector('[aria-pressed=true]')
      ?.scrollIntoView({ block: 'nearest' })
    list.onclick = (ev) => {
      const btn = ev.target.closest('button[data-ref]')
      if (!btn) return
      select(items[Number(btn.dataset.ref)].ref, 'Selected')
      rememberSource()
      list.closest('dialog').close()
      field.focus({ preventScroll: true })
    }
  }
  choice.onclick = choosePassage
  unlink.onclick = () => {
    select(null, 'Cleared')
    rememberSource()
    field.focus({ preventScroll: true })
  }
  byId('reader-stop').onclick = onStop
  launch.addEventListener(
    'pointerdown',
    () => {
      capture = pickSource(reader, sources)
    },
    { signal },
  )
  launch.onclick = () => open()
  const motion = composerMotion(dialog, launch, signal)
  function open({ push = true, trigger = launch, preload = false } = {}) {
    if (isOpen() || signal.aborted || backPending) return
    const origin = motion.measure()
    const pick = capture || pickSource(reader, sources)
    capture = null
    focusTarget = trigger
    anchor = visibleAnchor(reader)
    if (session.draft) {
      select(
        session.draftPassage,
        session.draftPassageStale
          ? 'Unavailable'
          : session.draftWithoutPassage
            ? 'Cleared'
            : session.draftPassage
              ? 'Draft'
              : 'Follow-up',
      )
    } else if (!preload) {
      select(pick.item?.ref, pick.selected ? 'Selected' : 'Reading')
    } else select(null)
    ready = false
    closing = false
    if (push)
      history.pushState(
        {
          ...history.state,
          wfThread: session.id,
          readerOverlay: true,
          readerStack: true,
        },
        '',
      )
    for (const { el } of buttons) head.append(el)
    launch.setAttribute('aria-expanded', 'true')
    const touch = matchMedia('(pointer: coarse), (max-width: 800px), (max-width: 960px) and (max-height: 500px)').matches
    field.toggleAttribute('autofocus', !touch)
    scroll.toggleAttribute('autofocus', touch)
    if (!dialog.open) dialog.showModal()
    const target = touch ? scroll : field
    target.focus({ preventScroll: true })
    fitDraft(field)
    showControls()
    scroll.scrollTop =
      state.follow && session.turns.length ? scroll.scrollHeight : state.top
    status()
    motion.play(true, origin, () => {})
  }
  function finishClose() {
    for (const { el, marker } of buttons) marker.after(el)
    dialog.close()
    closing = false
    field.removeAttribute('autofocus')
    if (focusTarget?.isConnected) focusTarget.focus({ preventScroll: true })
    else launch.focus({ preventScroll: true })
    restoreAnchor(reader, anchor)
    status()
  }
  function dismiss({ pop = true, instant = false } = {}) {
    if (!isOpen()) return
    const origin = motion.measure()
    closing = true
    state.top = scroll.scrollTop
    state.follow =
      scroll.scrollHeight - scroll.clientHeight - scroll.scrollTop <= 6
    onHide()
    field.blur()
    launch.setAttribute('aria-expanded', 'false')
    if (pop && history.state?.readerOverlay) {
      if (history.state.readerStack) {
        backPending = true
        history.back()
      } else history.replaceState({ wfThread: session.id }, '')
    }
    if (instant) {
      motion.reset()
      finishClose()
    } else motion.play(false, origin, finishClose)
  }
  close.onclick = () => dismiss()
  dialog.addEventListener('cancel', (e) => {
    e.preventDefault()
    dismiss()
  })
  function presentHistory() {
    backPending = false
    if (history.state?.readerOverlay) open({ push: false })
    else dismiss({ pop: false })
  }
  function dispose() {
    controller.abort()
    if (dialog.open) {
      if (!closing) {
        state.top = scroll.scrollTop
        state.follow =
          scroll.scrollHeight - scroll.clientHeight - scroll.scrollTop <= 6
      }
      dialog.close()
    }
    dock.classList.remove('conversation')
    reader.append(log)
    canvas.append(dock)
    strip.remove()
    dialog.remove()
  }
  function completed() {
    if (!isOpen()) {
      ready = true
      status()
    }
  }
  function consume() {
    const current =
      ref ??
      (refMode === 'Cleared' ? null : refMode === 'Follow-up' ? undefined : {})
    select(null, 'Follow-up')
    return current
  }
  icons()
  status()
  return {
    isOpen,
    open,
    dismiss,
    dispose,
    scroll,
    status,
    completed,
    presentHistory,
    rememberSource,
    consume,
    select,
    ref: () => ref,
  }
}
