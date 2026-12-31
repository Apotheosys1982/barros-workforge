// Browser geometry probe. The keyboard and pan events below are synthetic.
// A real phone must separately exercise Safari, installed mode and dictation.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { chromium, webkit, devices } from 'playwright'

const base = (
  process.env.WF_URL ||
  process.env.WF_PREVIEW ||
  'http://127.0.0.1:4840'
).replace(/\/$/, '')
const out = path.resolve(
  process.env.WF_EVIDENCE || 'evidence/composer-viewport',
)
fs.mkdirSync(out, { recursive: true })
const sizes = [
  { width: 390, height: 844, keyboardHeight: 378, pan: 388 },
  { width: 320, height: 568, keyboardHeight: 276, pan: 264 },
]
const routes = ['chat', 'coordinator', 'B01-01']
const failures = []

function simulateViewport({ width, height }) {
  if (window.top !== window) return
  const view = Object.assign(new EventTarget(), {
    width,
    height,
    offsetTop: 0,
    offsetLeft: 0,
    scale: 1,
  })
  Object.defineProperties(view, {
    pageTop: { get: () => window.scrollY + view.offsetTop },
    pageLeft: { get: () => window.scrollX + view.offsetLeft },
  })
  Object.defineProperty(window, 'visualViewport', {
    value: view,
    configurable: true,
  })
  window.changeViewport = async ({ updates, events, frames = 3 }) => {
    Object.assign(view, updates)
    for (const event of events) view.dispatchEvent(new Event(event))
    for (let i = 0; i < frames; i++) await new Promise(requestAnimationFrame)
  }
}

function observe() {
  const v = window.visualViewport
  const box = (node) => {
    const { top, bottom, left, right, width, height } =
      node.getBoundingClientRect()
    return { top, bottom, left, right, width, height }
  }
  const query = (s) => document.querySelector(s)
  const r = (s) => box(query(s))
  const input = query('#question'),
    panel = query('#reader-chat[open] #chat-scroll') || query('#scroll')
  const scroll = box(panel),
    send = r('#send'),
    field = r('#question'),
    dock = r('#dock'),
    head = r(query('#reader-chat[open]') ? '#reader-bar' : '#bar'),
    context = query(
      '#reader-chat[open] #reader-context',
    )?.getBoundingClientRect()
  const visible = {
    top: v.offsetTop,
    bottom: v.offsetTop + v.height,
    left: v.offsetLeft,
    right: v.offsetLeft + v.width,
  }
  const hit = (node, rect) =>
    node.contains(
      document.elementFromPoint(
        rect.left + rect.width / 2,
        rect.top + rect.height / 2,
      ),
    )
  const inside = (rect) =>
    rect.width > 0 &&
    rect.height > 0 &&
    rect.left >= visible.left - 1 &&
    rect.right <= visible.right + 1 &&
    rect.top >= visible.top - 1 &&
    rect.bottom <= visible.bottom + 1
  // An overlay can share a scrollport. Count only content between the bars
  // and verify the first and last lines have space to clear them at rest.
  const top = Math.max(visible.top, scroll.top, head.bottom)
  const bottom = Math.min(
    visible.bottom,
    scroll.bottom,
    dock.top,
    context?.height ? context.top : Infinity,
  )
  const style = getComputedStyle(panel)
  // A nonzero, empty grid row is insufficient. Look for rendered text or
  // imagery intersecting the portion of the reading pane above the composer.
  const intersects = (rect) =>
    rect.width > 0 &&
    rect.bottom > top + 1 &&
    rect.top < bottom - 1 &&
    rect.right > visible.left &&
    rect.left < visible.right
  const walker = document.createTreeWalker(panel, NodeFilter.SHOW_TEXT)
  let content = false
  while (walker.nextNode()) {
    const text = walker.currentNode
    if (!text.textContent.trim()) continue
    const range = document.createRange()
    range.selectNodeContents(text)
    if ([...range.getClientRects()].some(intersects)) {
      content = true
      break
    }
  }
  if (!content)
    content = [...panel.querySelectorAll('img,canvas')].some((node) =>
      intersects(box(node)),
    )
  return {
    layout: [innerWidth, innerHeight],
    visible,
    scale: v.scale,
    head,
    scroll,
    dialog: query('#reader-chat[open]') ? r('#reader-chat') : null,
    expanding: !!query('#reader-chat[data-moving="opening"]'),
    closeVisible:
      !!query('#reader-chat[open]') &&
      inside(r('#reader-close')) &&
      hit(query('#reader-close'), r('#reader-close')),
    dock,
    field,
    send,
    scrollTop: panel.scrollTop,
    pageScroll: [scrollX, scrollY],
    focus: document.activeElement === input,
    length: input.value.length,
    fieldVisible: inside(field) && hit(input, field),
    sendVisible: inside(send) && hit(query('#send'), send),
    paneHeight: bottom - top,
    content,
    bottomGap: visible.bottom - dock.bottom,
    overlap: Math.max(
      top - scroll.top - parseFloat(style.paddingTop),
      scroll.bottom - bottom - parseFloat(style.paddingBottom),
    ),
  }
}

async function scenario(
  browser,
  engine,
  size,
  route,
  reducedMotion = 'reduce',
) {
  const { width, height, keyboardHeight, pan } = size
  const key =
    engine +
    '-' +
    width +
    '-' +
    route +
    (reducedMotion === 'reduce' ? '' : '-motion')
  const chapter = route === 'B01-01'
  const page = await browser.newPage({
    ...(engine === 'webkit' ? devices['iPhone 13'] : devices['Pixel 5']),
    isMobile: true,
    hasTouch: true,
    viewport: { width, height },
    screen: { width, height },
    reducedMotion,
  })
  page.setDefaultTimeout(8500)
  const records = [],
    errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const vp = (updates = {}, events = [], frames = 3) =>
    page.evaluate((args) => window.changeViewport(args), {
      updates,
      events,
      frames,
    })
  const field = page.locator('#question')
  const activate = async () => {
    if (chapter)
      await page.waitForSelector('#reader-chat[open]:not([data-moving])')
    await vp()
    const before = await page.evaluate(observe)
    assert.equal(
      before.focus,
      false,
      'Touch opens the conversation without editing',
    )
    const mounted = await page.evaluateHandle(() => {
      const modal = document.querySelector('#reader-chat[open]')
      const header = document.querySelector(modal ? '#reader-bar' : '#bar')
      const field = document.querySelector('#question')
      const source = modal || document.querySelector('#canvas')
      const changes = []
      const guard = new MutationObserver((events) => changes.push(...events))
      guard.observe(source, {
        attributes: true,
        attributeFilter: ['open', 'data-moving'],
      })
      return () => {
        guard.disconnect()
        return (
          header.isConnected &&
          field === document.activeElement &&
          source.isConnected &&
          changes.length === 0
        )
      }
    })
    try {
      await field.tap()
      await vp({}, ['resize'])
      assert.ok(
        await mounted.evaluate((unchanged) => unchanged()),
        'Editing must keep the existing header, dialog and field mounted',
      )
    } finally {
      await mounted.dispose()
    }
    const focused = await page.evaluate(observe)
    assert.equal(focused.focus, true, 'A direct tap focuses the editor')
    assert.equal(focused.expanding, false, 'Focus cannot reopen the modal')
    for (const part of ['dialog', 'head', 'dock', 'scroll']) {
      if (!before[part]) continue
      for (const edge of ['top', 'bottom'])
        assert.ok(
          Math.abs(before[part][edge] - focused[part][edge]) <= 1,
          part + ' moved on focus without a measured viewport change',
        )
    }
    records.push({ stage: 'explicit editor activation', ...focused })
  }
  const verify = async (stage, draft, focus = true) => {
    const m = await page.evaluate(observe)
    records.push({ stage, ...m })
    const check = (ok, rule) => {
      if (!ok) errors.push(stage + ' · ' + rule)
    }
    check(
      m.layout[1] === page.viewportSize().height &&
        m.layout[0] === page.viewportSize().width,
      'layout viewport changed outside a device rotation',
    )
    check(
      m.fieldVisible && m.sendVisible,
      'input and send must be on screen and receive pointer input',
    )
    check(m.overlap <= 1, 'bars must not strand conversation text underneath')
    check(
      m.content && m.paneHeight > 24,
      'conversation must have visible content',
    )
    check(
      Math.abs(m.bottomGap) <= 2,
      'dock must follow the visible bottom edge',
    )
    if (chapter) {
      check(
        m.dialog &&
          m.dialog.top <= m.visible.top + 2 &&
          m.dialog.left <= m.visible.left + 2 &&
          m.dialog.right >= m.visible.right - 2 &&
          m.dialog.bottom >= m.visible.bottom - 2,
        'chat must cover the visible viewport',
      )
      // The top bar enters last. Sample the draft and send target above
      // during motion, then test the actual return target as soon as the
      // sheet reaches the top. A stuck or missing transition fails.
      let open = m
      if (m.expanding) {
        await page.waitForSelector('#reader-chat[open]:not([data-moving])', {
          timeout: 850,
        })
        open = await page.evaluate(observe)
        records.push({ stage: stage + ' expanded', ...open })
        check(open.fieldVisible && open.sendVisible, 'composer after expansion')
      }
      check(open.closeVisible, 'Return to reading must be visible and usable')
    }
    if (focus) check(m.focus, 'input lost focus')
    if (draft !== undefined)
      check((await field.inputValue()) === draft, 'draft changed')
  }
  const screenshot = async (stage) => {
    const clip = await page.evaluate(() => {
      const v = window.visualViewport
      return {
        x: v.offsetLeft,
        y: v.offsetTop,
        width: v.width,
        height: v.height,
      }
    })
    await page.screenshot({
      path: path.join(out, key + '-' + stage + '.png'),
      clip,
      scale: 'css',
    })
  }
  const dismiss = async () => {
    await field.blur()
    await vp({ offsetTop: 0 }, ['scroll'])
    await vp({ height }, ['resize'])
  }
  try {
    await page.addInitScript(simulateViewport, { width, height })
    await page.goto(base + '/#' + route)
    const pill = page.locator('#reader-launch')
    const position = () => page.locator('#scroll').evaluate((e) => e.scrollTop)
    const checkReader = async () => {
      await page.locator('#reader-chat[open]').waitFor({ state: 'detached' })
      await pill.waitFor()
      const metrics = await pill.evaluate((el) => {
        const r = el.getBoundingClientRect()
        const v = visualViewport
        const box = document.querySelector('#scroll').getBoundingClientRect()
        return {
          top: r.top,
          height: r.height,
          width: r.width,
          clear: box.bottom <= r.top + 1,
          available:
            el.contains(
              document.elementFromPoint(
                r.left + r.width / 2,
                r.top + r.height / 2,
              ),
            ) && r.bottom <= v.height + v.offsetTop + 1,
        }
      })
      records.push({ stage: 'reading', ...metrics })
      assert.ok(
        metrics.available && metrics.height >= 44 && metrics.clear,
        JSON.stringify(metrics),
      )
      assert.equal(await field.isVisible(), false)
    }
    if (chapter) await pill.waitFor()
    else await field.waitFor()
    await page.evaluate(() => document.fonts.ready)
    await vp()
    if (chapter) {
      await page.locator('#scroll').evaluate((el) => {
        el.scrollTop = 260
      })
      await checkReader()
      const startingPoint = await position()
      await pill.tap()
      await activate()
      // A keyboard resize can precede a separate visual viewport pan.
      await vp({ height: keyboardHeight }, ['resize'])
      await vp({ offsetTop: pan }, ['scroll'])
      await verify('reading keyboard', '')
      await dismiss()
      await verify('keyboard dismissed, chat remains open', '', false)
      await page.tap('#reader-close')
      await checkReader()
      assert.ok(
        Math.abs((await position()) - startingPoint) <= 1,
        'reading position moved',
      )
      await pill.tap()
    } else {
      await verify('initial', '', false)
    }
    await activate()
    const opening = 'What can I do with a rough idea?'
    await page.keyboard.insertText(opening)
    // Keyboard starts resizing before Safari pans the visual viewport.
    // The layout viewport stays at the phone's original height throughout.
    await vp({ height: height - 105 }, ['resize'])
    await verify('opening', opening)
    await vp({ height: keyboardHeight, offsetTop: Math.round(pan / 3) }, [
      'resize',
      'scroll',
    ])
    await verify('partially panned', opening)
    await vp({ offsetTop: pan }, ['scroll'])
    await verify('scroll without resize', opening)
    await page.keyboard.press('Enter')
    const next = 'Ask me a question first.'
    await page.keyboard.insertText(next)
    const draft = opening + '\n' + next
    await vp()
    await verify('multiline', draft)
    await screenshot('keyboard')
    // A system keyboard bar changes size and fires events in reverse order.
    await vp({ offsetTop: pan - 32 }, ['scroll'])
    await verify('pan before resize', draft)
    await vp({ height: keyboardHeight + 18 }, ['resize'])
    await verify('delayed resize', draft)
    const moved = await page
      .locator(chapter ? '#chat-scroll' : '#scroll')
      .evaluate((el) => {
        const before = el.scrollTop
        const range = el.scrollHeight - el.clientHeight
        el.scrollTop = before ? 0 : range
        return range <= 1 || el.scrollTop !== before
      })
    if (!moved) errors.push('inner pane did not scroll with a draft')
    await vp({ offsetTop: pan - 56 }, ['scroll'])
    await verify('pane scroll and pan', draft)
    await dismiss()
    await verify('dismissed', draft, false)
    await field.tap()
    // Coalesced final values with a scroll notification preceding resize.
    await vp({ offsetTop: pan, height: keyboardHeight }, ['scroll', 'resize'])
    await verify('refocused', draft)
    await page.locator('#send').tap()
    await page.locator('#reply-0').waitFor()
    await page.locator('#send').waitFor()
    assert.equal(await page.locator('#conversation .me').textContent(), draft)
    assert.ok((await page.locator('#reply-0').innerText()).trim())
    await vp()
    await verify('answered', '')
    await dismiss()
    await verify('answer after dismissal', '', false)
    await page.locator('#fresh').tap()
    assert.equal(await page.locator('#conversation .from').count(), 0)
    await page.locator('#prefs').tap()
    await page.locator('[data-history="0"]').tap()
    await page.locator('#reply-0').waitFor()
    assert.equal(await page.locator('#conversation .me').textContent(), draft)
    await field.tap()
    const revision = 'Here is a different constraint.'
    await page.keyboard.insertText(revision)
    await vp({ height: keyboardHeight, offsetTop: pan }, ['resize', 'scroll'])
    await verify('restored thread', revision)
    await screenshot('restored')
    if (chapter) {
      // Exercise the opt-in control as a layout fixture only. No runtime
      // state is changed and no model request is sent.
      const label = page.locator('#generation')
      await label.evaluate((e) => {
        e.hidden = false
      })
      const checkbox = await page.locator('#use-model').boundingBox()
      assert.ok(
        checkbox.width > 0 && checkbox.width <= 24 && checkbox.height <= 24,
      )
      assert.ok((await label.boundingBox()).height <= 48)
      await label.evaluate((e) => {
        e.hidden = true
      })
    }
    if (route === 'chat') {
      const long = revision + '\nAnother consideration.'.repeat(40)
      await page.keyboard.insertText(long.slice(revision.length))
      await vp()
      await verify('long message', long)
      const atEnd = () =>
        field.evaluate(
          (e) =>
            e.scrollHeight > e.clientHeight &&
            e.scrollHeight - e.clientHeight - e.scrollTop <= 2,
        )
      assert.ok(await atEnd(), 'end of long draft should be visible')
      await page.setViewportSize({ width: 812, height: 375 })
      await vp({ width: 812, height: 156, offsetTop: 183 }, [
        'resize',
        'scroll',
      ])
      await verify('rotate with keyboard', long)
      assert.ok(await atEnd(), 'rotation should keep the caret visible')
      await screenshot('landscape')
      await page.setViewportSize({ width, height })
      await vp({ width, height: keyboardHeight, offsetTop: pan }, [
        'resize',
        'scroll',
      ])
      await verify('portrait again', long)
      await field.fill(revision)
    }
    await dismiss()
    // Pinch zoom legitimately crops the layout. Check for a settled viewport
    // instead of treating a zoomed-in page as a keyboard resize.
    await vp(
      {
        height: height / 1.5,
        width: width / 1.5,
        offsetLeft: 32,
        offsetTop: 68,
        scale: 1.5,
      },
      ['resize', 'scroll'],
    )
    const drift = await page.evaluate(async () => {
      let changes = 0
      const observer = new ResizeObserver(() => changes++)
      for (const el of [
        document.body,
        document.querySelector('#reader-chat[open] #chat-scroll') ||
          document.querySelector('#scroll'),
        document.querySelector('#dock'),
      ])
        observer.observe(el)
      const positions = []
      for (let i = 0; i < 10; i++) {
        await new Promise(requestAnimationFrame)
        const r = document.querySelector('#send').getBoundingClientRect()
        positions.push([r.left, r.top])
      }
      observer.disconnect()
      return { changes, positions }
    })
    records.push({ stage: 'zoom', ...drift })
    if (
      drift.changes > 2 ||
      new Set(drift.positions.slice(-5).map(String)).size !== 1
    )
      errors.push('zoom did not settle')
    await vp({ height, width, offsetLeft: 0, offsetTop: 0, scale: 1 }, [
      'scroll',
      'resize',
    ])
    await verify('zoom restored', revision, false)
    if (chapter) {
      const beforeClose = await position()
      await page.tap('#reader-close')
      await checkReader()
      await vp()
      assert.ok(
        Math.abs((await position()) - beforeClose) <= 2,
        'drift on return',
      )
      assert.equal(await field.inputValue(), revision)
      await pill.tap()
      await activate()
      await vp({ height: keyboardHeight, offsetTop: pan }, ['resize', 'scroll'])
      await verify('reopened with draft', revision)
      // Return while the OS restores the available height.
      await page.tap('#reader-close')
      await vp({ height, offsetTop: 0 }, ['scroll', 'resize'])
      await checkReader()
      assert.ok(
        Math.abs((await position()) - beforeClose) <= 2,
        'drift on keyboard close',
      )
    }
  } catch (e) {
    errors.push(e.message)
  } finally {
    const result = {
      key,
      engine,
      browser: browser.version(),
      route,
      size,
      reducedMotion,
      simulation:
        'Synthetic VisualViewport events, no physical keyboard or phone',
      records,
      errors,
    }
    fs.writeFileSync(
      path.join(out, key + '.json'),
      JSON.stringify(result, null, 2) + '\n',
    )
    console.log(JSON.stringify({ key, observations: records.length, errors }))
    if (errors.length) failures.push({ key, errors })
    await page.close()
  }
}
for (const engine of [webkit, chromium]) {
  const browser = await engine.launch(
    engine === chromium ? { channel: 'chrome' } : {},
  )
  try {
    for (const size of sizes) {
      for (const route of routes)
        await scenario(browser, engine.name(), size, route)
      await scenario(browser, engine.name(), size, 'B01-01', 'no-preference')
    }
  } finally {
    await browser.close()
  }
}
assert.deepEqual(failures, [])
