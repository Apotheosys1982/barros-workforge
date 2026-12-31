// Functional controls. A matching template proves selection and storage of
// the style. Content quality and user understanding need separate review.
import { chromium, webkit } from 'playwright'
import { patterns } from '../src/prompt-patterns.js'
import assert from 'node:assert/strict'

for (const engine of [chromium, webkit]) {
  const mobile = engine === webkit
  const b = await engine.launch(mobile ? {} : { channel: 'chrome' })
  try {
    const p = await b.newPage({
      viewport: mobile
        ? { width: 375, height: 755 }
        : { width: 1280, height: 824 },
      reducedMotion: 'reduce',
      hasTouch: mobile,
      serviceWorkers: 'block',
    })
    p.setDefaultTimeout(6000)
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    const url = new URL(
      '/#prompts',
      process.env.WF_URL || 'http://127.0.0.1:5840',
    ).href
    for (const style of patterns) {
      await p.goto(url)
      await p.click('[data-customize="' + style.key + '"]')
      assert.equal(await p.inputValue('#thread-transfer'), style.template)
      await p.locator('dialog[open] [data-act="close"]').first().click()
      await p.click('[data-style-chat="' + style.key + '"]')
      await p.waitForSelector('#question')
      assert.equal(new URL(p.url()).hash, '#module/' + style.id)
      const starter = await p.inputValue('#question')
      assert.ok(starter.includes(style.title))
      assert.equal(await p.locator('.me').count(), 0)
      await p.fill(
        '#question',
        starter +
          ' Project: Blue Elm. Audience: musicians. Format: Markdown. Draft only.',
      )
      await p.click('#send')
      await p.waitForSelector('#portable-0')
      await p.waitForFunction(
        () => document.querySelector('#cancel')?.hidden === true,
      )
      assert.match(await p.textContent('#portable-0'), /musicians/)
      await p.fill(
        '#question',
        'Change the audience from musicians to teachers.',
      )
      await p.click('#send')
      await p.waitForSelector('#portable-1')
      await p.waitForFunction(
        () => document.querySelector('#cancel')?.hidden === true,
      )
      const current = await p.textContent('#portable-1')
      for (const v of ['Blue Elm', 'teachers', 'Markdown', 'Draft only'])
        assert.ok(current.includes(v), style.key + ' lost ' + v)
      assert.doesNotMatch(current, /musicians/)
      assert.equal(await p.textContent('#template-1'), style.template)
      assert.equal(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        true,
      )
      console.log(
        engine.name(),
        style.key,
        'edited, new unsent chat, revised, clean template',
      )
    }
    assert.deepEqual(errors, [])
  } finally {
    await b.close()
  }
}
