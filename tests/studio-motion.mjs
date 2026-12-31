// Local interaction regression only. Measure the visible travel, not CSS declarations.
import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright'

const base = new URL(process.env.WF_URL || 'http://127.0.0.1:4191')
assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(base.hostname))
const phone = { width: 390, height: 844 }
const desktop = { width: 1280, height: 800 }

async function exercise(browser, viewport, reducedMotion) {
  const mobile = viewport === phone
  const p = await browser.newPage({
    viewport,
    reducedMotion,
    hasTouch: mobile,
    isMobile: mobile,
    serviceWorkers: 'block',
  })
  p.setDefaultTimeout(5000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.route('**/*', (route) =>
    new URL(route.request().url()).origin === base.origin
      ? route.continue()
      : route.abort(),
  )
  const menu = p.locator('#menu')
  const search = p.locator('#search')
  const tray = p.locator('#rail')
  const label = [
    browser.browserType().name(),
    viewport.width,
    reducedMotion,
  ].join(' ')
  const check = async (open) => {
    assert.equal(await menu.getAttribute('aria-expanded'), String(open), label)
    assert.equal(
      await tray.evaluate((el) => {
        const box = el.getBoundingClientRect()
        const style = getComputedStyle(el)
        return (
          box.width > 0 &&
          box.right > 1 &&
          style.visibility === 'visible' &&
          +style.opacity > 0
        )
      }),
      open,
      label,
    )
    await search.evaluate((el) => el.focus())
    assert.equal(
      await search.evaluate((el) => document.activeElement === el),
      open,
      label + ' search focusability',
    )
  }

  // Trigger the control and begin sampling in the same task. Real taps and
  // keyboard activation are checked separately below, including interruptions.
  const travel = async (open) => {
    const trigger = !open && mobile ? '#shut' : '#menu'
    const frames = await tray.evaluate(async (el, trigger) => {
      const samples = []
      const started = performance.now()
      document.querySelector(trigger).click()
      do {
        await new Promise(requestAnimationFrame)
        const { left, width } = el.getBoundingClientRect()
        const { opacity, visibility } = getComputedStyle(el)
        const visible = width > 0 && +opacity > 0 && visibility === 'visible'
        samples.push(
          visible ? Math.max(0, Math.round(100 * (1 + left / width))) : 0,
        )
      } while (performance.now() - started < 450)
      return samples
    }, trigger)
    const partial = new Set(frames.filter((n) => n > 0 && n < 100))
    const info = label + (open ? ' opening ' : ' closing ') + frames.join(',')
    assert.equal(frames.at(-1), open ? 100 : 0, info)
    if (reducedMotion === 'reduce') {
      assert.equal(partial.size, 0, info)
    } else {
      assert.ok(partial.size >= 2, info)
      assert.ok(
        frames.every(
          (n, i) => i === 0 || (open ? n >= frames[i - 1] : n <= frames[i - 1]),
        ),
        info,
      )
    }
    await check(open)
    return partial.size
  }

  try {
    await p.goto(new URL('/#chat', base).href)
    await menu.waitFor()
    await p.evaluate(() => document.fonts.ready)
    const question = p.locator('#question')
    const draft = 'Keep this unfinished thought'
    await question.fill(draft)
    await check(!mobile)
    const first = await travel(mobile)
    const second = await travel(!mobile)

    if (mobile) {
      await menu.tap()
      await p.keyboard.press('Escape')
      assert.equal(
        await menu.evaluate((el) => el === document.activeElement),
        true,
        label,
      )
    } else {
      await menu.click()
    }
    await p.keyboard.press('Control+k')
    await p.waitForTimeout(450)
    assert.equal(
      await search.evaluate((el) => el === document.activeElement),
      true,
      label,
    )
    await check(true)
    if (mobile) {
      await p.touchscreen.tap(viewport.width - 5, viewport.height / 2)
      await p.waitForTimeout(450)
      await check(false)
    }
    await question.click()
    assert.equal(await question.inputValue(), draft, label)
    assert.equal(
      await p.evaluate(() => document.documentElement.scrollWidth > innerWidth),
      false,
      label,
    )
    await p.goto(new URL('/#B01-01', base).href)
    await p.waitForSelector('[data-reader="B01-01"]')
    await p.waitForSelector('#reader-launch')
    await p.evaluate(() => document.fonts.ready)
    // Exercise the actual bundled time units. A passing final position
    // alone missed an instant collapse when CSS got minified to seconds.
    if (mobile) {
      const motion = await p.locator('#scroll').evaluate(async (scroll) => {
        const header = document.querySelector('#bar')
        const pill = document.querySelector('#reader-launch')
        const read = () => [
          header.getBoundingClientRect().bottom,
          pill.getBoundingClientRect().top,
          pill.getBoundingClientRect().bottom,
        ]
        const start = read()
        scroll.scrollTop = 450
        scroll.dispatchEvent(new WheelEvent('wheel', { deltaY: 100 }))
        const now = performance.now()
        const points = []
        do {
          await new Promise(requestAnimationFrame)
          points.push(read())
        } while (performance.now() - now < 400)
        const end = points.at(-1)
        return {
          // The reading pill is already compact. Preserve header travel,
          // and check the launcher never slips under the bottom edge.
          compact: end[0] < start[0] && end[1] >= start[1] - 1,
          visible: points.every(
            ([, top, bottom]) =>
              bottom - top >= 44 && bottom <= innerHeight + 1,
          ),
          moving: points.some(([top]) => top < start[0] && top > end[0]),
        }
      })
      assert.ok(motion.compact && motion.visible, label)
      assert.equal(motion.moving, reducedMotion === 'no-preference', label)
    }
    const readerY = await p.locator('#scroll').evaluate((el) => el.scrollTop)
    const transition = async (opening) => {
      // Sample the paint boundary and the real hit area. A keyboard can
      // fire even a zero-delta resize immediately after the tap.
      const samples = await p.evaluate(async (opening) => {
        const values = []
        const start = performance.now()
        document
          .querySelector(opening ? '#reader-launch' : '#reader-close')
          .click()
        window.visualViewport?.dispatchEvent(new Event('resize'))
        do {
          await new Promise(requestAnimationFrame)
          const modal = document.querySelector('#reader-chat[open]')
          const edge = modal
            ?.querySelector('#reader-sheet')
            ?.getBoundingClientRect()
          const width = innerWidth
          let visible = 0
          if (modal) {
            for (let y = 0; y < 40; y++) {
              const hit = document.elementFromPoint(
                width / 2,
                ((y + 0.5) * innerHeight) / 40,
              )
              if (hit !== modal && modal.contains(hit)) visible++
            }
          }
          if (edge?.height && edge.height < innerHeight - 2) {
            const fraction = (100 * edge.height) / innerHeight
            if (Math.abs(visible * 2.5 - fraction) > 8)
              throw Error('Visible panel and hit area diverged')
          }
          values.push(visible * 2.5)
        } while (performance.now() - start < 480)
        return values
      }, opening)
      const partial = new Set(samples.filter((x) => x > 0 && x < 100))
      const info =
        label + ' chat ' + (opening ? 'open ' : 'close ') + samples.join(',')
      assert.equal(samples.at(-1), opening ? 100 : 0, info)
      if (reducedMotion === 'reduce') assert.equal(partial.size, 0, info)
      else assert.ok(partial.size >= 2, info)
      return partial.size
    }
    const chatIn = await transition(true)
    assert.equal(
      await question.evaluate((el) => document.activeElement === el),
      !mobile,
      label + ' initial focus after opening',
    )
    const chatOut = await transition(false)
    assert.ok(
      Math.abs(
        (await p.locator('#scroll').evaluate((el) => el.scrollTop)) - readerY,
      ) <= 2,
      label,
    )
    if (mobile) await p.tap('#reader-launch')
    else {
      await p.focus('#reader-launch')
      await p.keyboard.press('Enter')
    }
    await p.waitForSelector('#reader-chat[open]:not([data-moving]) #question')
    if (mobile) {
      assert.equal(
        await question.evaluate((el) => document.activeElement === el),
        false,
        label + ' touch opens in reading mode',
      )
      await question.tap()
    }
    assert.equal(
      await question.evaluate((el) => document.activeElement === el),
      true,
      label + ' editor is ready after explicit activation',
    )
    await p.keyboard.insertText(draft)
    await p.keyboard.press('Escape')
    await p.waitForFunction(
      () =>
        !document.querySelector('#reader-chat[open]') &&
        document.activeElement?.id === 'reader-launch',
    )
    assert.equal(await question.inputValue(), draft, label)
    assert.equal(await p.locator('#conversation .me').count(), 0, label)
    assert.deepEqual(errors, [], label)
    console.log(
      JSON.stringify({
        label,
        chatIn,
        chatOut,
        opening: mobile ? first : second,
        closing: mobile ? second : first,
      }),
    )
  } finally {
    await p.close()
  }
}

for (const engine of [chromium, webkit]) {
  const browser = await engine.launch(
    engine === chromium ? { channel: 'chrome' } : {},
  )
  try {
    for (const viewport of [phone, desktop])
      for (const motion of ['no-preference', 'reduce'])
        await exercise(browser, viewport, motion)
  } finally {
    await browser.close()
  }
}
