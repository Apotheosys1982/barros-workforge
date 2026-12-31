// Hold the input scroll position fixed. These checks isolate chrome movement
// from finger travel and verify pointer targets during actual browser frames.
import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright'

const base = new URL(process.env.WF_URL || 'http://127.0.0.1:4191')
const draft = 'Leave this unfinished thought here.'
const note =
  'I want to share an idea. ' +
  'What should I explore before settling on one solution? '.repeat(33)

for (const engine of [chromium, webkit]) {
  const browser = await engine.launch(
    engine === chromium ? { channel: 'chrome' } : {},
  )
  try {
    for (const id of ['B01-01', 'chapter-chat', 'chat', 'coordinator']) {
      const reader = id === 'B01-01'
      const chapter = id === 'chapter-chat'
      const p = await browser.newPage({
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
        serviceWorkers: 'block',
        reducedMotion: 'reduce',
      })
      p.setDefaultTimeout(9000)
      await p.route('**/*', (r) =>
        new URL(r.request().url()).origin === base.origin
          ? r.continue()
          : r.abort(),
      )
      await p.goto(new URL('/#' + (chapter ? 'B01-01' : id), base).href)
      await p.waitForSelector(
        reader || chapter ? '#reader-launch' : '#question',
      )
      if (chapter) await p.tap('#reader-launch')
      if (!reader) {
        await p.fill('#question', note)
        await p.tap('#send')
        await p.waitForSelector('#reply-0')
        await p.locator('#cancel').waitFor({ state: 'hidden' })
        await p.fill('#question', draft)
        await p.locator('#question').blur()
      }
      await p.evaluate(() => document.fonts.ready)
      await p.emulateMedia({ reducedMotion: 'no-preference' })
      const observed = await p.evaluate(async (reader) => {
        const el = (s) => document.querySelector(s)
        const chapter = !!el('#reader-chat[open]')
        const sc = el(chapter ? '#chat-scroll' : '#scroll')
        const head = chapter ? '#reader-bar' : '#bar'
        const header = el(head)
        const dock = el('#dock')
        const anchor = el(reader ? '[data-reader]' : '#conversation .me')
        const wheel = (deltaY) =>
          sc.dispatchEvent(new WheelEvent('wheel', { deltaY, bubbles: true }))
        const frame = () => new Promise(requestAnimationFrame)
        const box = (s) => el(s).getBoundingClientRect()
        const targets = reader
          ? ['#menu', '#reader-launch']
          : [chapter ? '#reader-close' : '#menu', '#question', '#send']
        const lost = new Set()
        const range = () => sc.scrollHeight - sc.clientHeight
        const position = () => [
          sc.scrollTop,
          sc.getBoundingClientRect().top,
          range(),
          anchor.getBoundingClientRect().top,
          scrollY,
        ]
        const baseline = box(head).bottom
        const dockTop = box('#dock').top
        const resting = () =>
          Math.abs(box(head).bottom - baseline) <= 1 &&
          (reader || Math.abs(box('#dock').top - dockTop) <= 1)
        // Follow-to-latest or another script can scroll the transcript.
        // Such movement alone should never send the controls offscreen.
        sc.scrollTop = 300
        const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
        await wait(380)
        if (!resting()) throw Error('programmatic scroll collapsed controls')
        const start = position()
        let samples = 0,
          drift = 0,
          travel = 0,
          shortReversals = 0,
          reversing = false,
          folded = false,
          moving = false
        const inspect = (settled = false) => {
          samples++
          for (const [i, value] of position().entries())
            drift = Math.max(drift, Math.abs(value - start[i]))
          if (el(head) !== header || el('#dock') !== dock)
            throw Error('chrome was replaced')
          travel = Math.max(travel, baseline - box(head).bottom)
          if (!reader) {
            const bar = box(head),
              footer = box('#dock')
            if (
              bar.bottom > 1 &&
              bar.bottom < baseline - 1 &&
              footer.top > dockTop + 1 &&
              footer.top < innerHeight - 1
            )
              moving = true
            // While sliding out, touch targets intentionally cross the edge.
            if (!settled) return
            if (Math.abs(footer.bottom - innerHeight) > 1) lost.add('#dock')
          }
          for (const target of targets) {
            const r = box(target)
            const hit = document.elementFromPoint(
              r.left + r.width / 2,
              r.top + r.height / 2,
            )
            if (
              !el(target).contains(hit) ||
              r.top < -0.5 ||
              r.bottom > innerHeight + 0.5 ||
              r.height < 43.5
            )
              lost.add(target)
          }
        }
        inspect(true)
        // Uncommitted trackpad direction changes should not toggle the bars.
        for (const d of [8, -7, 6, -7, 9, -5]) {
          wheel(d)
          await frame()
          if (!resting()) shortReversals++
        }
        // Reverse in flight twice, then allow each end position to settle.
        for (const [d, ms] of [
          [100, 100],
          [-80, 80],
          [100, 420],
          [-90, 420],
        ]) {
          const t = performance.now()
          wheel(d)
          inspect()
          do {
            await frame()
            inspect()
            if (
              !reader &&
              d === -90 &&
              performance.now() - t < 160 &&
              box(head).bottom > 1 &&
              box('#dock').top < innerHeight - 1
            )
              reversing = true
          } while (performance.now() - t < ms)
          if (!reader && d === 100 && ms === 420) {
            folded =
              box(head).bottom <= 1 &&
              box('#dock').top >= innerHeight - 1 &&
              (!chapter || box('#reader-context').top >= innerHeight - 1)
            for (const y of [4, innerHeight - 4])
              if (!sc.contains(document.elementFromPoint(innerWidth / 2, y)))
                lost.add('transcript edge ' + y)
          }
        }
        inspect(true)
        return {
          start,
          samples,
          drift,
          travel,
          shortReversals,
          lost: [...lost],
          expanded: resting(),
          folded,
          moving,
          reversing,
        }
      }, reader)
      console.log(JSON.stringify({ engine: engine.name(), id, ...observed }))
      assert.ok(observed.start[0] > 100)
      assert.equal(observed.shortReversals, 0)
      assert.ok(observed.travel > 1)
      assert.ok(observed.expanded)
      assert.ok(observed.drift <= 1)
      assert.deepEqual(observed.lost, [])
      if (!reader) {
        assert.ok(observed.folded, 'both controls must leave the viewport')
        assert.ok(observed.moving, 'both controls should slide')
        assert.ok(observed.reversing, 'a reverse gesture promptly returns both')
        assert.equal(await p.inputValue('#question'), draft)
        // Scroll a long draft within the editor, independently of the thread.
        await p.fill('#question', note)
        const isolated = await p.evaluate(async () => {
          const field = document.querySelector('#question')
          const sc = document.querySelector(
            '#reader-chat[open] #chat-scroll, #canvas.free-chat > #scroll',
          )
          const header =
            document.querySelector('#reader-chat[open] #reader-bar') ||
            document.querySelector('#bar')
          const top = sc.scrollTop
          field.scrollTop = 0
          field.dispatchEvent(
            new WheelEvent('wheel', { deltaY: 150, bubbles: true }),
          )
          field.scrollTop = 150
          await new Promise((resolve) => setTimeout(resolve, 400))
          return (
            field.scrollTop > 0 &&
            sc.scrollTop === top &&
            header.getBoundingClientRect().bottom > 1 &&
            field.getBoundingClientRect().bottom <= innerHeight
          )
        })
        assert.ok(isolated, 'a long draft scroll is local to its editor')
        assert.equal(await p.inputValue('#question'), note)
      }
      await p.close()
    }
  } finally {
    await browser.close()
  }
}
