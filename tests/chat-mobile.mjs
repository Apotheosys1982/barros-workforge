import { webkit, chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const out = 'evidence/playground/'
fs.mkdirSync(out, { recursive: true })
for (const engine of [webkit, chromium]) {
  const phone = engine === webkit
  const b = await engine.launch(phone ? {} : { channel: 'chrome' })
  try {
    const p = await b.newPage({ isMobile: phone, hasTouch: phone })
    p.setDefaultTimeout(4000)
    p.on('pageerror', (e) => console.error(e.message))
    for (const [width, height] of phone
      ? [
          [390, 844],
          [320, 568],
          [430, 932],
        ]
      : [[1440, 900]]) {
      await p.setViewportSize({ width, height })
      await p.goto(
        (process.env.WF_PREVIEW || 'http://127.0.0.1:4840') + '/#chat',
      )
      await p.reload()
      const input = p.locator('#mentor textarea')
      await input.waitFor()
      await p.evaluate(() => document.fonts.ready)
      const check = async (suffix) => {
        await p.evaluate(
          () =>
            new Promise((resolve) =>
              requestAnimationFrame(() =>
                requestAnimationFrame(() => resolve(true)),
              ),
            ),
        )
        if (suffix === 'typing')
          console.log(
            await p.evaluate(() => [
              innerHeight,
              visualViewport.height,
              ...[
                'body',
                'main',
                '.conversation',
                '.thread',
                '#history',
                '#mentor',
                '#send',
              ].map((s) => {
                let x = document.querySelector(s).getBoundingClientRect()
                return [s, x.y, x.bottom]
              }),
            ]),
          )
        const fit = await p.evaluate(() => {
          const r = document.querySelector('#send').getBoundingClientRect()
          return [
            r.x >= 0,
            r.bottom <= innerHeight + 1,
            r.right <= innerWidth + 1,
            document.documentElement.scrollWidth <= innerWidth,
            r.y > 0,
          ]
        })
        console.log(width, suffix, fit)
        await p.screenshot({
          path: out + 'chat-' + width + '-' + suffix + '.png',
        })
        assert(fit.every(Boolean))
      }
      await check('welcome')
      for (const text of [
        'Show an example',
        'What is context engineering?',
        'Worked case',
        'Sources',
        'Draft work order',
        'Suggest an exercise',
      ]) {
        await input.fill(text)
        await p.click('#send')
        await p.locator('#send[aria-label="Show full answer"]').waitFor()
        await p.waitForFunction(
          () => document.querySelector('#streamText')?.textContent.length >= 4,
        )
        await p.click('#send')
        await p
          .locator('#send[aria-label="Send message"]')
          .waitFor({ timeout: 7000 })
      }
      await check('conversation')
      await p.click('[data-chat=new]')
      assert.equal(await p.locator('#history .user').count(), 0)
      await p.click('#chatPrefs')
      await p.click('[data-restore-chat="0"]')
      assert.equal(await p.locator('#history .user').count(), 6)
      assert(
        await p
          .locator('#history')
          .evaluate(
            (e) =>
              e.scrollHeight > e.clientHeight &&
              e.scrollHeight - e.scrollTop - e.clientHeight < 4,
          ),
      )
      await input.fill('A longer instruction to review. '.repeat(10))
      if (phone) await p.setViewportSize({ width, height: 360 })
      await check('typing')
      await p.setViewportSize({ width, height })
      await p.click('[data-act=theme]')
      await check('dark')
      await p.click('[data-act=theme]')
    }
  } finally {
    await b.close()
  }
}
