// Engineering behavior only. No assessment of the learner.
import { chromium, webkit } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const base = process.env.WF_URL || 'http://127.0.0.1:4317'
const out = process.env.WF_EVIDENCE || 'evidence/studio-history'
fs.mkdirSync(out, { recursive: true })
for (const engine of [chromium, webkit]) {
  const phone = engine === webkit
  const b = await engine.launch(phone ? {} : { channel: 'chrome' })
  const p = await b.newPage({
    viewport: phone
      ? { width: 390, height: 844 }
      : { width: 1300, height: 800 },
    hasTouch: phone,
    isMobile: phone,
    reducedMotion: 'reduce',
  })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('response', (r) => {
    if (!r.ok() && r.status() >= 400) errors.push(r.status() + ': ' + r.url())
  })
  p.setDefaultTimeout(8000)
  const shot = async (name) => {
    await p.evaluate(() => document.fonts.ready)
    await p.screenshot({
      path: out + '/' + engine.name() + '-' + name + '.png',
    })
  }
  const open = async () => {
    if (!(await p.isVisible('#rail'))) await p.click('#menu')
  }
  try {
    await p.goto(base + '/#chat')
    await p.waitForSelector('#intro')
    if (phone) await p.click('#theme')
    await shot('entry')
    await p.fill('#question', 'Hello')
    await p.click('#send')
    const hello = await p.innerText('#reply-0')
    assert.match(hello, /WorkForge/i)
    assert.doesNotMatch(hello, /warehouse|delivery|Friday/)
    await p.click('#save-thread')
    await p.fill('#question', 'Unsent thought from one conversation')
    await p.click('#fresh')
    assert.equal(await p.inputValue('#question'), '')
    await p.fill('#question', 'A different draft')
    await open()
    await p.click('[data-options][aria-label*="Hello"]')
    await p.fill('#edit-title', 'Personal direction')
    await p.click('[data-chat-edit=rename]')
    await p.fill('#search', 'Personal direction')
    await p.click('[data-thread][title="Personal direction"]')
    assert.equal(
      await p.inputValue('#question'),
      'Unsent thought from one conversation',
    )
    assert.equal(await p.innerText('#reply-0'), hello)
    await p.click('#prefs')
    await p.check('#remember')
    await p.click('[data-act=close]')
    await p.waitForFunction(() =>
      Object.keys(localStorage).some(
        (k) =>
          k.includes('threads:') &&
          localStorage[k].includes('Personal direction'),
      ),
    )
    await p.reload()
    await p.waitForSelector('#reply-0')
    assert.equal(
      await p.inputValue('#question'),
      'Unsent thought from one conversation',
    )
    await open()
    await shot('saved')
    await p.fill('#search', 'B01-01')
    await p.locator('[data-discuss="B01-01"]:visible').first().click()
    await p.waitForSelector('[data-reader="B01-01"]')
    assert.equal(await p.isVisible('#question'), false)
    await p.click('#reader-launch')
    await p.waitForSelector('#reader-chat[open] #question')
    assert.equal(await p.inputValue('#question'), '')
    await p.fill('#question', 'What am I learning?')
    await p.click('#send')
    const intro = await p.innerText('#reply-0')
    assert.notEqual(intro, hello)
    await p.fill('#question', 'A reading note')
    await shot('discussion')
    await p.click('#reader-close')
    await p.locator('#reader-chat[open]').waitFor({ state: 'detached' })
    await p.waitForSelector('[data-reader="B01-01"]')
    assert.equal(await p.isVisible('#question'), false)
    assert.equal(await p.isVisible('#conversation .me'), false)
    await p.locator('#scroll').evaluate((el) => {
      el.scrollTop = 450
      el.dispatchEvent(new WheelEvent('wheel', { deltaY: 120 }))
    })
    await p.waitForSelector('#canvas.compact-chrome')
    await shot('compact')
    await p
      .locator('#scroll')
      .evaluate((el) =>
        el.dispatchEvent(new WheelEvent('wheel', { deltaY: -100 })),
      )
    assert.equal(await p.isVisible('#canvas.compact-chrome'), false)
    await open()
    await p.click('[data-thread][title="A different draft"]')
    await p.waitForSelector('#intro')
    assert.equal(await p.inputValue('#question'), 'A different draft')
    await p.reload()
    await p.waitForFunction(
      () => document.querySelector('#question')?.value === 'A different draft',
    )
    await open()
    await p.click('[data-thread][title="What am I learning?"]')
    await p.waitForSelector('#reader-chat[open] #question')
    assert.equal(await p.inputValue('#question'), 'A reading note')
    assert.equal(await p.innerText('#reply-0'), intro)
    if (phone) {
      assert.notEqual(
        await p.evaluate(() => document.activeElement?.id),
        'question',
        'Restoring a chapter draft must not summon the keyboard',
      )
      await p.tap('#question')
      assert.equal(
        await p.evaluate(() => document.activeElement?.id),
        'question',
      )
      assert.equal(await p.inputValue('#question'), 'A reading note')
    }
    await p.keyboard.press('Escape')
    await p.locator('#reader-chat[open]').waitFor({ state: 'detached' })
    await p.waitForFunction(
      () => document.activeElement?.id === 'reader-launch',
    )
    await open()
    await p.click('[data-options][aria-label*="Personal direction"]')
    const [download] = await Promise.all([
      p.waitForEvent('download'),
      p.click('[data-chat-edit=export]'),
    ])
    const text = fs.readFileSync(await download.path(), 'utf8')
    assert.match(text, /Unsent thought/)
    assert.doesNotMatch(text, /A different draft|A reading note/)
    p.once('dialog', (dialog) => dialog.accept())
    await p.click('[data-chat-edit=remove]')
    await p.waitForSelector('[data-thread][title="Personal direction"]', {
      state: 'detached',
    })
    await p.click('#storage-link')
    await p.uncheck('#remember')
    assert.equal(
      await p.evaluate(
        () =>
          Object.keys(localStorage).filter((k) => k.includes('threads:'))
            .length,
      ),
      0,
    )
    assert.deepEqual(errors, [])
    console.log(
      JSON.stringify({
        browser: engine.name(),
        hello,
        intro: intro.slice(0, 240),
        observed:
          'saved and recent, scoped drafts, reload, module discussion, compact and expanded, selective export, delete and clear',
      }),
    )
  } catch (e) {
    await shot('failure')
    console.error(errors)
    throw e
  } finally {
    await b.close()
  }
}
