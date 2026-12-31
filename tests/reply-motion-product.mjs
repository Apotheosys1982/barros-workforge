// Exercise the built application via the same form and approved guide
// path as a reader. Use a disposable profile and a local review origin.
import { chromium, webkit } from 'playwright'
import assert from 'node:assert/strict'
const url = new URL(process.env.WF_URL || 'http://127.0.0.1:4840')
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname))
url.hash = 'chat'
const prompt =
  'Draft a coding-agent work order for one offline HTML page to organize a community garden. Include editing, mobile layout and independent verification.'
for (const engine of [chromium, webkit]) {
  const phone = engine === webkit
  const browser = await engine.launch(phone ? {} : { channel: 'chrome' })
  try {
    const p = await browser.newPage({
      isMobile: phone,
      hasTouch: phone,
      viewport: phone
        ? { width: 390, height: 690 }
        : { width: 1280, height: 700 },
      reducedMotion: 'no-preference',
      serviceWorkers: 'block',
    })
    const errors = []
    p.setDefaultTimeout(8500)
    p.on('pageerror', (e) => errors.push(e.message))
    await p.route('**/*', (r) =>
      new URL(r.request().url()).origin === url.origin
        ? r.continue()
        : r.abort(),
    )
    await p.goto(url.href)
    const act = (s) => (phone ? p.locator(s).tap() : p.locator(s).click())
    const start = async () => {
      await p.fill('#question', prompt)
      await act('#send')
      await p.waitForSelector('.busy[aria-busy="true"]')
      await p.waitForFunction(
        () => document.querySelector('#scroll').scrollTop > 100,
      )
    }
    const read = () =>
      p.evaluate(() => {
        const el = document.querySelector('#scroll')
        return {
          offset: el.scrollTop,
          gap: el.scrollHeight - el.clientHeight - el.scrollTop,
          length: document.querySelector('.busy .bodytext')?.textContent.length,
        }
      })
    const back = async () => {
      await p.locator('#scroll').evaluate((el) => {
        el.dispatchEvent(
          new WheelEvent('wheel', { deltaY: -600, bubbles: true }),
        )
        el.scrollTop = 0
      })
      await p.waitForSelector('#latest-reply')
    }
    await start()
    assert.ok((await read()).gap <= 4)
    await back()
    const detached = await read()
    await p.waitForFunction(
      (n) =>
        document.querySelector('.busy .bodytext')?.textContent.length > n + 10,
      detached.length,
    )
    assert.ok((await read()).offset < 3)
    await act('#latest-reply')
    await p.waitForFunction(
      () => document.querySelector('#scroll').dataset.following === 'true',
    )
    assert.ok((await read()).gap <= 4)
    await p.fill('#question', 'Keep my next idea.')
    await act('#cancel')
    await p.waitForSelector('.interrupted-reply')
    const prefix = await p.locator('.interrupted-reply .bodytext').textContent()
    assert.ok(prefix.trim().length)
    await p.waitForTimeout(175)
    assert.equal(
      await p.locator('.interrupted-reply .bodytext').textContent(),
      prefix,
    )
    assert.equal(await p.inputValue('#question'), 'Keep my next idea.')
    assert.equal(await p.locator('.interrupted-reply [data-file]').count(), 0)
    await p.reload()
    await start()
    await back()
    await p.waitForSelector('#reply-0')
    await p.waitForTimeout(180)
    assert.ok((await read()).offset < 3)
    await act('#latest-reply')
    assert.ok((await read()).gap <= 4)
    // Closing a chapter conversation is distinct from the explicit Stop
    // above. The accepted turn belongs to its thread even when out of view.
    await p.goto(new URL('/#module/WF-M14', url).href)
    await p.waitForSelector('#reader-launch')
    await p.evaluate(() => document.fonts.ready)
    const snapshot = () =>
      p.evaluate(() => ({
        id: history.state?.wfThread,
        top: document.querySelector('#scroll').scrollTop,
      }))
    await p.locator('#scroll').evaluate((el) => (el.scrollTop = 380))
    const initial = await snapshot()
    assert.ok(initial.id && initial.top > 0)
    await act('#reader-launch')
    await p.fill('#question', prompt)
    await act('#send')
    await p.waitForSelector('#chat-scroll .busy .bodytext')
    await act('#reader-close')
    await p.locator('#reader-chat[open]').waitFor({ state: 'detached' })
    await p.waitForSelector('#reply-0', { state: 'attached' })
    assert.equal(await p.isVisible('#reply-0'), false)
    assert.equal(await p.locator('.interrupted-reply').count(), 0)
    const closed = await snapshot()
    assert.equal(closed.id, initial.id)
    assert.ok(Math.abs(closed.top - initial.top) <= 2)
    await act('#reader-launch')
    await p.waitForSelector('#chat-scroll #reply-0')
    assert.equal(await p.locator('#conversation .me').count(), 1)
    assert.equal(await p.locator('#conversation .me').textContent(), prompt)
    assert.equal(await p.locator('#conversation .from').count(), 1)
    assert.ok((await p.innerText('#reply-0')).trim())
    assert.equal((await snapshot()).id, initial.id)
    assert.deepEqual(errors, [])
    console.log(
      engine.name(),
      'approved guide in product, detached reading through commit, resume, stop, retained draft and close during module reply',
      { interruptedLength: prefix.length },
    )
  } finally {
    await browser.close()
  }
}
