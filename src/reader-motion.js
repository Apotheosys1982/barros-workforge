// The native dialog owns focus. The sheet owns the shape. Its endpoints
// stay attached to the *current* visible bottom throughout keyboard travel.
import { motionTime } from './studio-motion.js'
const reduced = matchMedia('(prefers-reduced-motion: reduce)')

export function composerMotion(dialog, launch, signal) {
  const sheet = document.createElement('div')
  sheet.id = 'reader-sheet'
  sheet.setAttribute('aria-hidden', 'true')
  dialog.prepend(sheet)
  const controls = [...dialog.children].filter((el) => el !== sheet)
  let running
  function reset() {
    if (!running) return
    const previous = running
    running = null
    for (const tween of previous.tweens) tween.cancel()
    delete dialog.dataset.moving
    sheet.className = ''
  }
  signal.addEventListener('abort', reset, { once: true })
  reduced.addEventListener(
    'change',
    () => {
      if (reduced.matches) running?.complete()
    },
    { signal },
  )
  function measure() {
    const rect = launch.getBoundingClientRect()
    const parent = launch.closest('#canvas').getBoundingClientRect()
    return {
      left: rect.left,
      right: innerWidth - rect.right,
      bottom: Math.max(0, parent.bottom - rect.bottom),
      height: rect.height,
    }
  }
  function play(opening, pill, done) {
    const css = getComputedStyle(dialog)
    const duration = motionTime(css, opening ? 'slow' : 'standard')
    if (
      reduced.matches ||
      !duration ||
      !sheet.animate ||
      !pill.height ||
      !dialog.clientWidth
    ) {
      reset()
      done()
      return
    }
    // If the user changes direction, continue at the current edge. Avoid
    // snapshotting the page or scaling the editor, caret and text.
    const paint = getComputedStyle(sheet)
    const current = running && {
      top: paint.top,
      right: paint.right,
      bottom: paint.bottom,
      left: paint.left,
      borderRadius: paint.borderTopLeftRadius,
      boxShadow: paint.boxShadow,
    }
    const initial =
      running && controls.map((el) => getComputedStyle(el).opacity)
    reset()
    const corner = pill.height / 2 + 'px'
    const collapsed = {
      top: 'calc(100% - ' + (pill.height + pill.bottom) + 'px)',
      bottom: pill.bottom + 'px',
      left: pill.left + 'px',
      right: pill.right + 'px',
      borderRadius: corner,
      boxShadow: 'inset 0 0 0 1.5px var(--solid)',
    }
    const expanded = {
      top: '0px',
      bottom: '0px',
      left: '0px',
      right: '0px',
      borderRadius: '0px',
      boxShadow: 'inset 0 0 0 0px transparent',
    }
    const from = current || (opening ? collapsed : expanded)
    const to = opening ? expanded : collapsed
    const mask = ({ top, right, bottom, left, borderRadius }) => ({
      clipPath:
        'inset(' +
        [top, right, bottom, left].join(' ') +
        ' round ' +
        borderRadius +
        ')',
    })
    const timing = {
      duration,
      fill: 'both',
      easing: css
        .getPropertyValue('--wm-motion-ease-' + (opening ? 'standard' : 'exit'))
        .trim(),
    }
    dialog.dataset.moving = opening ? 'opening' : 'closing'
    sheet.className = opening
      ? 'wm-transition-expand'
      : 'wm-transition-collapse'
    const edge = sheet.animate([from, to], timing)
    // Mask only for the shared-element flight. No transform or clipping
    // remains on a scrollport after the transition, even on interruption.
    const tweens = [edge, dialog.animate([mask(from), mask(to)], timing)]
    controls.forEach((el, i) => {
      const input = el.id === 'dock'
      const start = initial?.[i] ?? (opening ? 0 : 1)
      const frames = opening
        ? [
            { opacity: start },
            { opacity: start, offset: input ? 0.12 : 0.5 },
            { opacity: 1 },
          ]
        : [
            { opacity: start },
            { opacity: 0, offset: input ? 0.62 : 0.33 },
            { opacity: 0 },
          ]
      tweens.push(
        el.animate(frames, { duration, fill: 'both', easing: 'linear' }),
      )
    })
    const complete = () => {
      if (running?.tweens !== tweens) return
      reset()
      done()
    }
    running = { tweens, complete }
    edge.onfinish = complete
  }
  return { measure, play, reset }
}
