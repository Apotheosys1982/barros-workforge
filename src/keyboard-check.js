import releaseInfo from '../brand/releases.json' with { type: 'json' }

// Opt-in, read-only device evidence. No message data, storage writes or uploads.
export function studioMeasurements() {
  const records = []
  const save = document.createElement('a')
  save.href = '#'
  save.download = 'workforge-' + releaseInfo.candidate + '-geometry.json'
  save.textContent = 'Save keyboard measurements'
  save.style.cssText = 'position:fixed;z-index:90;right:12px;bottom:max(12px,env(safe-area-inset-bottom));padding:12px 18px;background:#105d45;color:white;border-radius:20px'
  save.onclick = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify({
      version: releaseInfo.candidate, standalone: matchMedia('(display-mode: standalone)').matches, records,
    })], { type: 'application/json' }))
    save.href = url
    setTimeout(() => URL.revokeObjectURL(url), 30000)
  }
  let pending, settle
  const v = window.visualViewport
  return () => {
    save.remove()
    const session = new AbortController()
    const room = document.getElementById('canvas')
    const box = el => {
      const { x, y, width, height } = el.getBoundingClientRect()
      return { x, y, width, height, scrollTop: el.scrollTop }
    }
    function capture(event) {
      const modal = document.getElementById('reader-chat')?.open
      if (!document.getElementById('question')) return
      records.push({
        event, ms: Math.round(performance.now()), innerHeight, innerWidth, scrollX, scrollY,
        active: document.activeElement === room.querySelector('textarea'),
        view: v && { top: v.offsetTop, left: v.offsetLeft, pageTop: v.pageTop,
          height: v.height, width: v.width, scale: v.scale },
        root: box(document.documentElement), body: box(document.body), dialog: box(modal ? document.getElementById('reader-chat') : room),
        ...Object.fromEntries([modal ? 'reader-bar' : 'bar', modal ? 'chat-scroll' : 'scroll', 'dock', 'ask', 'question', 'send']
          .map(id => [id, box(document.getElementById(id))])),
      })
      if (records.length > 240) records.shift()
    }
    const observe = e => {
      if (!pending) pending = requestAnimationFrame(() => {
        pending = 0
        capture(e.type)
      })
      clearTimeout(settle)
      settle = setTimeout(() => capture('settled'), 550)
    }
    for (const source of [window, v])
      for (const type of source === window
        ? ['focusin','input','resize','scroll','focusout','orientationchange'] : ['resize','scroll'])
        source?.addEventListener(type, observe, { capture: true, passive: true, signal: session.signal })
    capture('opened')
    return () => {
      session.abort()
      cancelAnimationFrame(pending)
      pending = 0
      clearTimeout(settle)
      if (records.length) document.getElementById('site').append(save)
    }
  }
}
