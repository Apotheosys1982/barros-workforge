// Isolated, ephemeral profiles. These exercise session ownership and recovery,
// never infer instructional acceptance from an example or a successful render.
import { chromium, webkit } from 'playwright'
import assert from 'node:assert/strict'

const url = new URL(
  '/#module/B01-01',
  process.env.WF_URL || 'http://127.0.0.1:4191',
)
const failures = []
for (const engine of [chromium, webkit]) {
  const phone = engine === webkit
  const browser = await engine.launch(phone ? {} : { channel: 'chrome' })
  async function exercise(name, test, reducedMotion = 'reduce') {
    const page = await browser.newPage({
      serviceWorkers: 'block',
      reducedMotion,
      viewport: phone
        ? { width: 390, height: 844 }
        : { width: 1120, height: 750 },
      hasTouch: phone,
      isMobile: phone,
    })
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.setDefaultTimeout(5000)
    await page.route('**/*', (route) =>
      new URL(route.request().url()).origin === url.origin
        ? route.continue()
        : route.abort(),
    )
    try {
      await page.goto(url.href)
      await page.click('#reader-launch')
      await page.waitForSelector('#reader-chat[open] #question')
      await test(page)
      assert.deepEqual(errors, [])
      console.log(
        JSON.stringify({ browser: engine.name(), name, observed: true }),
      )
    } catch (error) {
      failures.push(
        new Error(engine.name() + ' · ' + name + ' · ' + error.message),
      )
    } finally {
      await page.close()
    }
  }
  try {
    await exercise('Back closes only the top surface', async (p) => {
      const draft = 'Keep this thought open while I inspect settings.'
      await p.fill('#question', draft)
      const thread = await p.evaluate(() => history.state.wfThread)
      await p.click('#prefs')
      await p.waitForSelector('#studio-panel[open]')
      await p.goBack()
      await p.locator('#studio-panel[open]').waitFor({ state: 'detached' })
      assert.ok(await p.isVisible('#reader-chat[open] #question'))
      assert.equal(await p.inputValue('#question'), draft)
      assert.equal(await p.evaluate(() => history.state.wfThread), thread)
      await p.goBack()
      await p.locator('#reader-chat[open]').waitFor({ state: 'detached' })
      assert.equal(await p.locator('dialog[open]').count(), 0)
      assert.ok(await p.isVisible('#reader-launch'))
      assert.equal(p.url(), url.href)
    })
    await exercise(
      'Back from a new chat restores the earlier reading point',
      async (p) => {
        const first = await p.evaluate(() => history.state.wfThread)
        for (const [index, question] of [
          'How do I begin?',
          'What can I do with this?',
          'How would I explain my situation?',
          'How do I verify the result?',
        ].entries()) {
          await p.fill('#question', question)
          await p.click('#send')
          await p.waitForSelector('#reply-' + index)
        }
        const log = p.locator('#chat-scroll')
        await p.evaluate(() => document.fonts.ready)
        const offset = await log.evaluate((node) => {
          node.scrollTop = Math.min(
            170,
            (node.scrollHeight - node.clientHeight) / 2,
          )
          return node.scrollTop
        })
        assert.ok(offset > 0)
        await p.click('#fresh')
        assert.notEqual(await p.evaluate(() => history.state.wfThread), first)
        await p.fill('#question', 'A different subject in a new chat')
        await p.goBack()
        await p.waitForSelector('#reader-chat[open] #reply-3')
        assert.equal(await p.evaluate(() => history.state.wfThread), first)
        const restored = await log.evaluate((node) => node.scrollTop)
        assert.ok(
          Math.abs(offset - restored) <= 2,
          'Expected ' + offset + ' px, saw ' + restored + ' px',
        )
      },
    )
    await exercise(
      'Archive restore replaces the old field and restores its source',
      async (p) => {
        const draft = 'Compare the two approaches in the original passage.'
        await p.fill('#question', draft)
        await p.click('#prefs')
        const [file] = await Promise.all([
          p.waitForEvent('download'),
          p.click('#archive'),
        ])
        const stream = await file.createReadStream()
        const parts = []
        for await (const chunk of stream) parts.push(chunk)
        const buffer = Buffer.concat(parts)
        const saved = JSON.parse(buffer.toString('utf8')).body.current
        assert.equal(saved.draft, draft)
        assert.ok(saved.draftPassage)
        await p.click('#studio-panel [data-act="close"]')
        await p.click('#reader-unlink')
        await p.fill('#question', 'Discard this newer unsent draft.')
        await p.click('#prefs')
        p.once('dialog', (dialog) => dialog.accept())
        await p.setInputFiles('#load-chat', {
          name: 'restore.json',
          mimeType: 'application/json',
          buffer,
        })
        await p.locator('#studio-panel[open]').waitFor({ state: 'detached' })
        if (!(await p.isVisible('#question'))) await p.click('#reader-launch')
        assert.equal(await p.inputValue('#question'), draft)
        assert.ok(await p.isVisible('#reader-unlink'))
        assert.equal(await p.evaluate(() => history.state.wfThread), saved.id)
      },
    )
    await exercise(
      'Clear history during reveal cannot resurrect a question',
      async (p) => {
        await p.click('#prefs')
        await p.check('#remember')
        await p.click('#studio-panel [data-act="close"]')
        const question =
          'How can a beginner turn an unfinished idea into a useful instruction?'
        await p.fill('#question', question)
        await p.click('#send')
        await p.waitForSelector('.busy[aria-busy=true]')
        await p.click('#prefs')
        assert.equal(await p.locator('.busy[aria-busy=true]').count(), 1)
        await p.click('#erase')
        await p.locator('#studio-panel[open]').waitFor({ state: 'detached' })
        const assertCleared = async () => {
          assert.equal(await p.locator('.chat-item').count(), 0)
          assert.equal(await p.inputValue('#question'), '')
          assert.equal(await p.locator('#conversation .me').count(), 0)
          assert.equal(
            await p.evaluate(
              (query) =>
                Object.values(localStorage).some((value) =>
                  value.includes(query),
                ),
              question,
            ),
            false,
          )
        }
        await assertCleared()
        await p.reload()
        await p.waitForSelector('#reader-launch')
        await p.click('#reader-launch')
        await assertCleared()
      },
      'no-preference',
    )
  } finally {
    await browser.close()
  }
}
if (failures.length)
  throw new AggregateError(failures, 'Reader recovery regressions')
