// Fieldnote-style presentation of complete, reviewed replies. Never connect
// this renderer to a worker's unreviewed token stream.
import './reply-motion.css'

const active = new WeakMap()
export function clearReplyMotion(log) {
  active.get(log)?.dispose()
}

function phaseLabel(text) {
  const label = document.createElement('bdi')
  label.className = 'thinking reply-phase'
  label.textContent = text
  for (let i = 0; i < 3; i++) {
    const dot = document.createElement('i')
    dot.setAttribute('aria-hidden', 'true')
    label.append(dot)
  }
  return label
}

export function fieldConversation(log, input, $, inferencePhase = () => '') {
  clearReplyMotion(log)
  const dock = $('#dock')
  const conversation = $('#conversation')
  const life = new AbortController()
  const { signal } = life
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const controls = document.createElement('div')
  controls.className = 'reply-controls'
  const status = document.createElement('span')
  status.setAttribute('aria-hidden', 'true')
  const latest = document.createElement('button')
  latest.id = 'latest-reply'
  latest.type = 'button'
  latest.setAttribute('aria-label', 'Jump to latest reply')
  latest.setAttribute('aria-controls', conversation.id)
  latest.textContent = '↓ Latest'
  controls.append(status, latest)
  controls.hidden = true
  dock.prepend(controls)
  const gap = () => log.scrollHeight - log.clientHeight - log.scrollTop
  let following = true
  let previous = log.scrollTop
  let touchY = 0
  let towardEnd = false
  let ended = false
  let anchor
  const update = () => {
    log.dataset.following = String(following)
    controls.hidden = following || gap() < 3
  }
  function detach() {
    if (gap() < 3 && log.scrollTop <= 0) return
    following = false
    towardEnd = false
    update()
  }
  function follow() {
    if (signal.aborted) return
    if (following) {
      // A scrollbar drag can precede the browser's scroll event.
      if (log.scrollTop < previous - 1 && gap() > 3) detach()
      else {
        log.scrollTop = log.scrollHeight
        previous = log.scrollTop
      }
    }
    update()
  }
  function jump() {
    following = true
    towardEnd = false
    previous = 0
    follow()
  }
  latest.addEventListener('pointerdown', (e) => {
    if (document.activeElement === input) e.preventDefault()
  })
  latest.addEventListener('click', () => {
    if (document.activeElement === latest) {
      log.tabIndex = 0
      log.focus({ preventScroll: true })
    }
    jump()
  })
  function direction(delta) {
    if (delta < 0) detach()
    if (delta > 0) towardEnd = true
  }
  const listen = (event, handler) =>
    log.addEventListener(event, handler, { passive: true, signal })
  listen('wheel', (e) => {
    if (!e.ctrlKey) direction(e.deltaY)
  })
  listen('touchstart', (e) => {
    touchY = e.touches[0].clientY
  })
  listen('touchmove', (e) => {
    if (e.touches.length !== 1) return
    const next = e.touches[0].clientY
    direction(touchY - next)
    touchY = next
  })
  listen('keydown', (e) => {
    if (e.target.closest('textarea,input,select,[contenteditable]')) return
    if (['ArrowUp', 'PageUp', 'Home'].includes(e.key)) detach()
    if (['End', 'PageDown', 'ArrowDown'].includes(e.key)) towardEnd = true
  })
  listen('scroll', () => {
    const delta = log.scrollTop - previous
    previous = log.scrollTop
    if (delta < -1 && gap() > 3) detach()
    else if (delta > 0 && gap() <= 3) following = true
    else if (towardEnd && gap() <= 1) following = true
    towardEnd = false
    update()
  })
  // Observe only the scrollport. Stream writes already follow the tail.
  // Keyboard pan, wrapping, and the header may change its dimensions.
  // Latest occupies its own row after a reply. Showing that row changes
  // the measured scrollport. Write on the next paint, outside observer
  // delivery, and coalesce repeated keyboard and rotation measurements.
  let scheduled = 0
  const resize = new ResizeObserver(() => {
    if (scheduled) return
    scheduled = requestAnimationFrame(() => {
      scheduled = 0
      if (signal.aborted) return
      if (!ended) follow()
      else {
        if (following) {
          log.scrollTop = log.scrollHeight
          previous = log.scrollTop
        }
        update()
      }
    })
  })
  resize.observe(log)
  function dispose() {
    life.abort()
    resize.disconnect()
    cancelAnimationFrame(scheduled)
    controls.remove()
    delete log.dataset.following
    active.delete(log)
  }
  active.set(log, { dispose })

  function thinking(row) {
    const label = phaseLabel('Thinking')
    row.append(label)
    const refresh = () => {
      const phase =
        inferencePhase() === 'Generating' ? 'Generating' : 'Thinking'
      label.firstChild.data = phase
      status.textContent = phase
    }
    refresh()
    window.addEventListener('intelligence', refresh, { signal })
    jump()
    return () => window.removeEventListener('intelligence', refresh)
  }

  // The approved prefix is presentation-only. It must never turn into a
  // receipt, a completed turn, or evidence for a later model invocation.
  function partial(span) {
    const question = conversation
      .querySelector('.me:last-of-type')
      ?.cloneNode(true)
    const count = conversation.querySelectorAll('.from').length - 1
    return () => {
      if (!span.textContent || !conversation.isConnected) return
      const section = document.createElement('section')
      section.className = 'from interrupted-reply'
      const label = document.createElement('small')
      label.textContent = 'Stopped · Partial reply · Unsaved'
      label.setAttribute('role', 'status')
      const text = span.cloneNode(true)
      text.id = 'reply-' + count
      text.removeAttribute('aria-hidden')
      section.append(label, text)
      if (question) conversation.append(question)
      conversation.append(section)
      if (following) log.scrollTop = log.scrollHeight
    }
  }

  async function reveal(span, reply, run) {
    if (run.controller.signal.aborted || signal.aborted) return
    const row = span.parentElement
    const label = phaseLabel(run.social ? 'Replying' : 'Generating')
    label.setAttribute('role', 'status')
    row.after(label)
    status.textContent = run.social ? 'Replying' : 'Generating'
    row.setAttribute('aria-busy', 'true')
    span.setAttribute('aria-hidden', 'true')
    // Use one text node. A screen reader gets the finished message in
    // messages(), never a stream of incomplete words or programmatic focus.
    const node = document.createTextNode('')
    span.replaceChildren(node)
    run.partial = partial(span)
    const text = reply.text
    const units = Intl.Segmenter
      ? Array.from(
          new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(
            text,
          ),
          (x) => x.segment,
        )
      : [text]
    const start = performance.now()
    const ms = Math.min(17, 4200 / Math.max(1, units.length))
    let i = 0,
      frame
    await new Promise((resolve) => {
      run.finishReveal = end
      function end() {
        delete run.finishReveal
        cancelAnimationFrame(frame)
        document.removeEventListener('visibilitychange', end)
        run.controller.signal.removeEventListener('abort', end)
        signal.removeEventListener('abort', end)
        reduce.removeEventListener('change', end)
        row.removeAttribute('aria-busy')
        label.remove()
        resolve()
      }
      function tick(now) {
        if (!span.isConnected || reduce.matches || document.hidden) return end()
        const next = Math.min(
          units.length,
          1 + Math.floor(Math.max(0, now - start) / ms),
        )
        if (next > i) {
          node.appendData(units.slice(i, next).join(''))
          i = next
          follow()
        }
        if (i >= units.length) end()
        else frame = requestAnimationFrame(tick)
      }
      document.addEventListener('visibilitychange', end)
      run.controller.signal.addEventListener('abort', end)
      signal.addEventListener('abort', end)
      reduce.addEventListener('change', end)
      tick(start)
    })
  }

  function beforeCommit() {
    if (signal.aborted || following) return
    const top = log.getBoundingClientRect().top
    const rows = [...conversation.children]
    const index = rows.findIndex(
      (el) => el.getBoundingClientRect().bottom > top,
    )
    if (index >= 0)
      anchor = { index, y: rows[index].getBoundingClientRect().top }
  }
  function afterCommit() {
    if (signal.aborted) return
    ended = true
    controls.classList.add('reply-ended')
    status.textContent = ''
    if (following) jump()
    else {
      const item = anchor && conversation.children[anchor.index]
      if (item) log.scrollTop += item.getBoundingClientRect().top - anchor.y
      previous = log.scrollTop
      update()
    }
    const notice = document.createElement('span')
    notice.className = 'reply-announcement'
    notice.setAttribute('role', 'status')
    controls.after(notice)
    requestAnimationFrame(() => {
      if (signal.aborted) return
      notice.textContent = following
        ? 'Reply ready.'
        : 'Reply ready. Use Latest to return to the end.'
    })
    signal.addEventListener('abort', () => notice.remove(), { once: true })
  }
  return { thinking, reveal, beforeCommit, afterCommit }
}
