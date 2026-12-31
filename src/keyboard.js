// Provisional keyboard behavior for BRS-RSD-COMPOSER-001. Device acceptance open.
// Only the inner chat controls consume keyboard coordinates.
export function bindKeyboard(fitDraft) {
  const root = document.documentElement
  const body = document.body
  const view = window.visualViewport
  const active = () => document.activeElement?.id === 'question'
  const removals = []
  let frame, delayed, final, previous, before, blur, recovered
  function measure() {
    const layout = root.clientHeight || innerHeight
    const height = Math.round(view?.height || innerHeight)
    // WebKit may publish pageTop before offsetTop. Both are CSS pixels.
    // Subtract document travel exactly once, including a scrolled host.
    const pagePan = (view?.pageTop ?? scrollY) - scrollY
    const offset = view?.offsetTop || (height < layout ? pagePan : 0)
    const top = Math.min(Math.max(0, layout - height), Math.max(0, Math.round(offset)))
    return { height, top, layout, width: root.clientWidth }
  }
  function same(a, b) {
    return a && b && a.height === b.height && a.top === b.top &&
      a.width === b.width && a.layout === b.layout
  }
  function sync() {
    if (view && Math.abs(view.scale - 1) > 0.01) return
    const now = measure()
    if (!same(now, recovered)) recovered = null
    const { width, layout, top, height } = recovered ? before : now
    if (height < 1) return
    const editing = active()
    const available = Math.min(height, layout)
    const next = { top, height: available, width, layout }
    if (same(next, previous)) return
    // The full-bleed layer stays pinned. Pan and obstruction are independent
    // measured edges, with each pixel used once. Focus is not a measurement.
    const occluded = Math.max(0, layout - available - top)
    body.style.setProperty('--room-pan', top + 'px')
    body.style.setProperty('--room-inset', occluded + 'px')
    body.style.setProperty('--room-visible', available + 'px')
    body.classList.toggle('short-view', layout <= 520)
    body.classList.toggle('compact-view', layout <= 265)
    body.classList.toggle('tight-editor', available <= 265)
    body.classList.toggle('keyboard-space', available < layout || top > 0)
    const field = document.getElementById('question')
    if (field?.value && field.clientWidth) {
      if (previous?.width !== width) fitDraft(field)
      else if (editing && previous?.height !== available &&
          field.selectionStart === field.value.length &&
          field.scrollHeight - field.clientHeight - field.scrollTop > 1)
        field.scrollTop = field.scrollHeight
    }
    previous = next
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(() => {
      frame = 0
      sync()
    })
  }
  function settle() {
    schedule()
    clearTimeout(delayed)
    clearTimeout(final)
    // A blur precedes the end of Safari's dismissal animation. Re-read
    // geometry at 350 ms, but never infer an open viewport from blur there.
    delayed = setTimeout(schedule, 350)
    // Recover only if the measured obstruction never changes through the
    // entire quiet interval. Real resize events always take precedence.
    final = setTimeout(() => {
      const now = measure()
      if (active()) recovered = null
      else if (same(blur, now) && before && before.width === now.width &&
          before.layout === now.layout && before.height > now.height)
        recovered = now
      blur = null
      schedule()
    }, 850)
  }
  function viewportChange() {
    if (active()) recovered = null
    // Commit the available bottom edge during the resize notification.
    // Waiting another frame leaves the send control behind the keyboard.
    sync()
    settle()
  }
  // One activation per tap. A passive pointerup focus still lets the
  // browser replay a mouse tap and reveal the editor a second time.
  // A stationary tap can take longer than 400ms, especially on a first
  // press. Hand off to native editing on actual gesture takeover (menu,
  // cancel, selection or drag). A clock cannot distinguish these cases.
  let tap
  function cancelTap() { tap = null }
  function beginTap(event) {
    cancelTap()
    const field = event.target
    if (field?.id !== 'question' || active() || event.touches.length !== 1 ||
        event.defaultPrevented || field.disabled || field.readOnly) return
    const { identifier, clientX, clientY } = event.touches[0]
    tap = { field, identifier, clientX, clientY }
  }
  function moved(touch) {
    return !touch || touch.identifier !== tap.identifier ||
      Math.hypot(touch.clientX - tap.clientX, touch.clientY - tap.clientY) > 10
  }
  function trackTap(event) {
    if (tap && (event.touches.length !== 1 || moved(event.touches[0]))) cancelTap()
  }
  function finishTap(event) {
    if (!tap) return
    const { field } = tap
    const point = event.changedTouches[0]
    const stationary = !moved(point)
    cancelTap()
    if (!stationary || event.touches.length || event.target !== field ||
        event.defaultPrevented || !event.cancelable ||
        !field.isConnected || active() || field.disabled || field.readOnly) return
    // Hit-test an existing draft before the keyboard changes coordinates.
    // Without a text-control hit, preserve the selection on refocus.
    const caret = field.value && document.caretPositionFromPoint?.(point.clientX, point.clientY)
    field.focus({ preventScroll: true })
    if (document.activeElement !== field) return
    event.preventDefault()
    if (caret?.offsetNode === field && caret.offset <= field.value.length)
      field.setSelectionRange(caret.offset, caret.offset)
  }
  function editorChange(event) {
    if (event.target?.id !== 'question') return
    if (event.type === 'focusin') {
      if (!recovered) before = measure()
      blur = null
    }
    if (event.type === 'focusout') blur = measure()
    if (event.type === 'input') recovered = null
    if (event.type !== 'focusout') sync()
    settle()
  }
  function listen(target, type, fn, capture = false, passive = true) {
    if (!target) return
    target.addEventListener(type, fn, { passive, capture })
    removals.push(() => target.removeEventListener(type, fn, capture))
  }
  for (const target of [window, view]) {
    listen(target, 'scroll', viewportChange)
    listen(target, 'resize', viewportChange)
  }
  listen(window, 'touchstart', beginTap, true)
  listen(window, 'touchmove', trackTap, true)
  listen(window, 'touchcancel', cancelTap, true)
  listen(window, 'contextmenu', cancelTap, true)
  listen(window, 'selectstart', cancelTap, true)
  listen(window, 'touchend', finishTap, true, false)
  for (const type of ['focusin', 'input', 'focusout'])
    listen(window, type, editorChange, true)
  listen(window, 'orientationchange', settle)
  listen(window, 'pageshow', settle)
  sync()
  return () => {
    for (const remove of removals) remove()
    clearTimeout(delayed)
    clearTimeout(final)
    cancelAnimationFrame(frame)
    for (const key of ['--room-pan', '--room-inset', '--room-visible']) body.style.removeProperty(key)
    body.classList.remove('short-view', 'compact-view', 'tight-editor', 'keyboard-space')
  }
}
