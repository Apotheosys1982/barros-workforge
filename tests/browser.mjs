import { chromium, webkit } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const origin = process.env.WF_URL || 'http://127.0.0.1:4191'
const results = []
for (const engine of [webkit, chromium]) {
  const chrome = engine === chromium
  const browser = await engine.launch(chrome ? { channel: 'chrome' } : {})
  const errors = [],
    remote = [],
    viewports = []
  try {
    const p = await browser.newPage({
      viewport: { width: chrome ? 1440 : 390, height: 900 },
      recordVideo: chrome
        ? { dir: 'evidence', size: { width: 1104, height: 690 } }
        : undefined,
    })
    p.setDefaultTimeout(5000)
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('request', (r) => {
      if (r.url().startsWith('http') && !r.url().startsWith(origin))
        remote.push(new URL(r.url()).origin)
    })
    await p.goto(origin, { waitUntil: 'networkidle' })
    const click = (s) => p.locator(s).first().click()
    const shot = (name) =>
      p.screenshot({ path: 'evidence/' + name + '.png', fullPage: true })
    const overflow = async () =>
      assert.equal(
        await p.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        ),
        false,
        p.url(),
      )
    await shot(chrome ? 'home' : 'mobile')
    for (const w of [320, 360, 390, 650, 768, 1024, 1081, 1440]) {
      await p.setViewportSize({ width: w, height: 900 })
      await overflow()
      if (w <= 900) await click('.mobile')
      await click((w <= 900 ? 'dialog' : 'nav') + ' [href="#library"]')
      await p.waitForSelector('#results')
      await overflow()
      assert.equal(await p.locator('#results .entry').count(), 40)
      await p.fill('#query', 'WF-M31')
      if (chrome) {
        await p.press('#query', 'Tab')
        await p.keyboard.press('Tab')
        await p.keyboard.press('Enter')
      } else await click('#results .entry')
      await p.waitForSelector('details')
      await overflow()
      await click('.guide')
      await p.waitForSelector('dialog[open]')
      await p.keyboard.press('Escape')
      await click('.brand')
      await p.waitForSelector('.hero')
      viewports.push(w)
    }
    await p.setViewportSize({ width: chrome ? 1440 : 390, height: 900 })
    await click('[data-act=theme]')
    await click('.hero .primary')
    await click('details summary')
    await shot(chrome ? 'lesson-dark' : 'mobile-dark')
    await click('[data-act=theme]')
    await click('main [href="#practice"].primary')
    await p.waitForSelector('#exercise')
    await click('#exercise .primary')
    assert.match(await p.innerText('#feedback'), /seven criteria met/)
    await p.fill('[name=gap]', '3')
    for (const [key, index] of Object.entries({
      goal: 1,
      source: 1,
      audience: 2,
      limit: 1,
      format: 2,
      missing: 1,
    }))
      await p.selectOption('[name=' + key + ']', { index })
    await click('#exercise .primary')
    assert.match(await p.innerText('#feedback'), /5 of 7/)
    await shot(chrome ? 'practice' : 'practice-mobile')
    await p.setViewportSize({ width: chrome ? 1024 : 650, height: 780 })
    assert.equal(await p.inputValue('[name=gap]'), '3')
    await p.fill('[name=gap]', '2')
    await p.selectOption('[name=source]', 'v2')
    await click('#exercise .primary')
    await click('#feedback a')
    await p.waitForSelector('pre')
    await shot(chrome ? 'build' : 'build-mobile')
    const [f] = await Promise.all([
      p.waitForEvent('download'),
      click('[data-act=export]'),
    ])
    assert.match(fs.readFileSync(await f.path(), 'utf8'), /Shortfall: 2/)
    await click('footer button')
    await click('[data-act=save]')
    await p.reload()
    await p.waitForSelector('pre')
    await click('footer button')
    await click('[data-act=delete]')
    await click('[data-act=clear]')
    await p.reload()
    await p.waitForSelector('article')
    assert.match(await p.innerText('article'), /Worked example/)
    assert.equal(
      await p.evaluate(() => localStorage.getItem('workforge:learning:1')),
      null,
    )
    assert.deepEqual(errors, [])
    assert.deepEqual(remote, [])
    const result = {
      engine: engine.name(),
      version: browser.version(),
      viewports,
      remote,
      errors,
      lesson: '7/7 → 5/7 → 7/7, exported 2, resumed and cleared',
    }
    results.push(result)
    console.log(result)
  } finally {
    await Promise.all(browser.contexts().map((c) => c.close()))
    await browser.close()
  }
}
fs.writeFileSync('evidence/browser.json', JSON.stringify(results, null, 2))
