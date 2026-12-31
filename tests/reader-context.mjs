// Tests the shipping UI in a fresh profile, with local inference off.
// The subjects are probes of source routing. No human learning inference.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { chromium, webkit } from 'playwright'
const base = new URL('/', process.env.WF_URL || 'http://127.0.0.1:4191')
const out = process.env.WF_EVIDENCE
if (out) mkdirSync(out, { recursive: true })
for (const engine of [chromium, webkit]) {
  const phone = engine === webkit
  const browser = await engine.launch(phone ? {} : { channel: 'chrome' })
  try {
    const page = await browser.newPage({
      viewport: phone
        ? { width: 390, height: 844 }
        : { width: 1280, height: 820 },
      hasTouch: phone,
      isMobile: phone,
      reducedMotion: 'reduce',
      serviceWorkers: 'block',
    })
    page.setDefaultTimeout(6000)
    const issues = []
    page.on('pageerror', (e) => issues.push(e.message))
    await page.route('**/*', async (route) => {
      const url = new URL(route.request().url())
      if (
        url.origin !== base.origin ||
        /\.(?:gguf|safetensors|onnx)(?:$|\?)/i.test(url.href)
      ) {
        issues.push('Unexpected external or model request ' + url.pathname)
        return route.abort()
      }
      return route.continue()
    })
    const shot = async (name) => {
      if (out)
        await page.screenshot({
          path: join(out, engine.name() + '-reader-context-' + name + '.png'),
        })
    }
    const source = page.locator('#reader-source')
    const input = page.locator('#question')
    const open = async () => {
      if (!(await page.isVisible('#reader-chat[open]'))) {
        if (phone) await page.tap('#reader-launch')
        else await page.click('#reader-launch')
      }
      await page.waitForSelector('#reader-chat[open] #question')
      assert.ok(await source.isVisible())
    }
    const close = async () => {
      await page.click('#reader-close')
      await page.waitForSelector('#reader-chat[open]', { state: 'detached' })
      await page.waitForFunction(() => !history.state?.readerOverlay)
    }
    const select = async (text) => {
      const paragraph = page
        .locator('[data-reader] [data-source-id]')
        .filter({ hasText: text })
        .first()
      await paragraph.waitFor({ state: 'visible' })
      await paragraph.evaluate((node) => {
        node.scrollIntoView({ block: 'center', behavior: 'instant' })
        const range = document.createRange()
        range.selectNodeContents(node)
        const selection = getSelection()
        selection.removeAllRanges()
        selection.addRange(range)
      })
      assert.match(await page.evaluate(() => String(getSelection())), text)
      await open()
      assert.match(await source.innerText(), /Selected/i)
      return (await source.innerText()).split('·').at(-1).trim()
    }
    const ask = async (q, title) => {
      const idx = await page.locator('#conversation .me').count()
      if (q) await input.fill(q)
      await page.click('#send')
      const reply = page.locator('#reply-' + idx)
      await reply.waitFor({ state: 'visible' })
      const credit = reply.locator('..').locator('.passage-credit')
      if (title) {
        assert.ok(
          await credit.isVisible(),
          'Missing source for ' + q + ' — ' + (await reply.innerText()),
        )
        assert.ok((await credit.innerText()).includes(title))
      } else assert.equal(await credit.count(), 0)
      return reply.innerText()
    }
    await page.goto(new URL('#module/WF-M04', base).href)
    await page.waitForSelector('[data-reader="WF-M04"]')
    await page.evaluate(() => document.fonts.ready)
    assert.equal(await input.isVisible(), false)
    // Without a selection, identify an actual visible paragraph.
    await open()
    assert.match(await source.innerText(), /^Reading.+/i)
    assert.equal(await page.locator('#conversation .me').count(), 0)
    await close()
    const first = await select(/PascalCase.{0,48}capital/i)
    assert.ok(await page.isVisible('#reader-unlink'))
    await shot('selection')
    const a = await ask('Could you explain that differently?', first)
    assert.match(a, /capital|upper[ -]?case/i)
    assert.match(a, /word/i)
    assert.doesNotMatch(a, /keyboard|rvcheck/i)
    const second = await ask('Can you walk me through this?', first)
    assert.match(second, /semicolons?|shortcut/i)
    assert.notEqual(second, a)
    await shot('follow-up')
    // Keeping a follow-up as a draft must have the same source semantics
    // as sending it directly. The reading position may change in between.
    await input.fill('Could you unpack that?')
    await close()
    await page.evaluate(() => getSelection().removeAllRanges())
    await page.locator('#scroll').evaluate((el) => {
      el.scrollTop = 0
    })
    await open()
    assert.equal(await input.inputValue(), 'Could you unpack that?')
    assert.ok(
      (await source.innerText()).includes(first),
      'Reopening an unsent follow-up lost its source',
    )
    assert.match(await ask(null, first), /capital|word/i)
    await source.click()
    await page
      .locator('#reference-list button')
      .filter({ hasText: /text replacement/i })
      .first()
      .click()
    const changed = (await source.innerText()).split('·').at(-1).trim()
    assert.notEqual(changed, first)
    assert.match(
      await ask('Could you explain that differently?', changed),
      /keyboard|replacement|expan/i,
    )
    await close()
    await select(/PascalCase.{0,48}capital/i)
    await page.click('#reader-unlink')
    assert.equal(await page.isVisible('#reader-unlink'), false)
    assert.match(await source.innerText(), /choose a passage/i)
    assert.doesNotMatch(
      await ask('Could you explain that differently?'),
      /rvcheck/i,
    )
    await close()
    await select(/PascalCase.{0,48}capital/i)
    assert.match(await ask('Hey, my name is Tom.'), /Tom/i)
    await close()
    await select(/PascalCase.{0,48}capital/i)
    const shifted = await ask(
      'How can I build a website with HTML, CSS and JavaScript?',
    )
    for (const tech of [/html/i, /css/i, /javascript/i])
      assert.match(shifted, tech)
    assert.doesNotMatch(shifted, /PascalCase|rvcheck/i)
    await close()
    await page.click('#prefs')
    await page.check('#remember')
    await page.click('[data-act=close]')
    await select(/PascalCase.{0,48}capital/i)
    const draft = 'Could you put this in simpler terms?'
    await input.fill(draft)
    await close()
    await page
      .locator('[data-reader] [data-source-id]')
      .filter({ hasText: /text replacement/i })
      .first()
      .scrollIntoViewIfNeeded()
    await page.evaluate(() => getSelection().removeAllRanges())
    await open()
    assert.equal(await input.inputValue(), draft)
    assert.ok((await source.innerText()).includes(first))
    await close()
    const key = await page.waitForFunction(() =>
      Object.keys(localStorage).find(
        (k) =>
          k.includes('threads:') &&
          k.endsWith('WF-M04') &&
          JSON.parse(localStorage[k]).body.current.draftPassage,
      ),
    )
    const storageKey = await key.jsonValue()
    await page.reload()
    await open()
    assert.equal(await input.inputValue(), draft)
    assert.ok((await source.innerText()).includes(first))
    await shot('restored')
    await close()
    // Mutate the saved revision only in the disposable browser profile.
    // A valid transport checksum must not validate a stale source.
    const { body } = await page.evaluate(
      (k) => JSON.parse(localStorage[k]),
      storageKey,
    )
    assert.deepEqual(Object.keys(body.current.draftPassage).sort(), [
      'digest',
      'id',
      'readingId',
    ])
    body.current.draftPassage.digest = '0'.repeat(64)
    const digest = createHash('sha256')
      .update(JSON.stringify(body))
      .digest('hex')
    // Inject before startup. The ordinary pagehide save must finish first.
    await page.addInitScript(
      ([key, data]) => {
        if (window.top === window && !sessionStorage.readerContextMutation) {
          sessionStorage.readerContextMutation = '1'
          localStorage.setItem(key, data)
        }
      },
      [storageKey, JSON.stringify({ body, digest })],
    )
    await page.reload()
    await open()
    assert.equal(await input.inputValue(), draft)
    assert.match(await source.innerText(), /changed|unavailable/i)
    assert.match(await ask(null), /select|choose|which passage/i)
    assert.equal(await page.innerText('#reply-0'), a)
    await close()
    await page.goto(new URL('#module/WF-M31', base).href)
    await page.waitForSelector('[data-reader="WF-M31"]')
    const council = await select(/simulated council/i)
    assert.equal(await page.locator('#conversation .me').count(), 0)
    assert.equal(await input.inputValue(), '')
    const other = await ask('Explain that differently.', council)
    assert.match(
      other,
      /simulation|perspective|disagree|council|trade.off|view|review/i,
    )
    assert.doesNotMatch(other, /rvcheck|capital letters|semicolon/i)
    assert.deepEqual(issues, [])
    console.log(engine.name() + ' reader context passed, local inference off')
  } finally {
    await browser.close()
  }
}
