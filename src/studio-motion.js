// Chatverse Surface Assistant 6a425c1, adapted for native dialogs and desk chat.
// Only vertical pressure on the transcript changes reading chrome. Scroll
// events also come from focus, streaming and viewport changes, so never hide
// controls based on scroll position. The editor owns its own gestures.
export function motionTime(tokens, speed) {
  const time = tokens.getPropertyValue('--wm-motion-duration-' + speed).trim()
  return parseFloat(time) * (time.endsWith('ms') ? 1 : 1000) || 0
}
export function setChrome(shell, recede) {
  if (shell.classList.contains('compact-chrome') === recede) return
  shell.classList.add('scroll-motion')
  shell.classList.toggle('compact-chrome', recede)
}

export function bindChatChrome(shell, stream, signal) {
  const bar = shell.querySelector(':scope > :is(#reader-bar,#bar)')
  const dock = shell.querySelector(':scope > #dock')
  const context = shell.querySelector(':scope > #reader-context')
  const options = { passive: true, signal }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const size = () => {
    if (shell.matches('dialog:not([open])')) return
    for (const [name, node] of [['bar',bar],['dock',dock],['context',context]]) {
      if (!node) continue
      const key = '--' + name + '-space'
      const pixels = node.offsetHeight + 'px'
      if (shell.style.getPropertyValue(key) !== pixels) shell.style.setProperty(key, pixels)
    }
  }
  let measureFrame = 0
  const bars = new ResizeObserver(() => {
    if (!measureFrame) measureFrame = requestAnimationFrame(() => {
      measureFrame = 0
      size()
    })
  })
  for (const node of [bar, dock, context]) if (node) bars.observe(node, { box: 'border-box' })
  size()
  let frame = 0, pending = null, touch, lastGesture = -Infinity
  function show() {
    cancelAnimationFrame(frame)
    frame = 0
    pending = null
    setChrome(shell, false)
    size()
  }
  function pressure(delta, target) {
    if (target.closest('textarea,input,select,[contenteditable],#dock,#rail,.side-tray,.artifact-layer')) return
    if (!Number.isFinite(delta) || Math.abs(delta) < 2) return
    lastGesture = performance.now()
    const next = delta > 0
    if (pending === next || (pending === null && shell.classList.contains('compact-chrome') === next)) return
    if (reduced.matches) {
      cancelAnimationFrame(frame)
      frame = 0
      pending = null
      setChrome(shell, next)
      return
    }
    pending = next
    if (!frame) frame = requestAnimationFrame(() => {
      frame = 0
      setChrome(shell, pending)
      pending = null
    })
  }
  let wheelTravel = 0, lastWheel = -Infinity
  stream.addEventListener('wheel', e => {
    if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return
    const delta = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? stream.clientHeight : 1)
    if (e.timeStamp - lastWheel > 140 || delta * wheelTravel < 0) wheelTravel = 0
    lastWheel = e.timeStamp
    wheelTravel += delta
    if (Math.abs(wheelTravel) < 10) return
    pressure(wheelTravel, e.target)
    wheelTravel = 0
  }, options)
  stream.addEventListener('touchstart', e => {
    touch = e.touches.length === 1 ? e.touches[0] : null
  }, options)
  stream.addEventListener('touchmove', e => {
    const current = e.touches.length === 1 ? e.touches[0] : null
    if (touch && current) {
      const dy = touch.clientY - current.clientY
      if (Math.abs(current.clientX - touch.clientX) <= Math.abs(dy)) pressure(dy, e.target)
    }
    touch = current
  }, options)
  for (const name of ['touchend','touchcancel'])
    stream.addEventListener(name, () => { touch = null }, options)
  stream.addEventListener('keydown', e => {
    if (['ArrowDown','PageDown','End'].includes(e.key)) pressure(20, e.target)
    if (['ArrowUp','PageUp','Home'].includes(e.key)) pressure(-20, e.target)
  }, options)
  stream.addEventListener('scroll', () => {
    if (stream.scrollTop <= 2 && performance.now() - lastGesture > 120) show()
  }, options)
  stream.addEventListener('click', show, options)
  for (const node of [bar, dock, context]) {
    if (!node) continue
    node.addEventListener('focusin', () => {
      if (shell.classList.contains('compact-chrome') || pending) show()
    }, options)
  }
  signal.addEventListener('abort', () => {
    bars.disconnect()
    cancelAnimationFrame(measureFrame)
    show()
    for (const n of ['bar','dock','context']) shell.style.removeProperty('--'+n+'-space')
    shell.classList.remove('chat-surface','scroll-motion')
  }, { once:true })
  shell.classList.add('chat-surface')
  return show
}
