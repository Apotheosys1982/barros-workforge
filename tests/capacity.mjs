import { chromium, webkit } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
const folder = process.env.WF_EVIDENCE || 'evidence/capacity'
fs.mkdirSync(folder, { recursive: true })
for (const engine of [chromium, webkit]) {
  const phone = engine === webkit,
    b = await engine.launch(phone ? {} : { channel: 'chrome' })
  const root = path.resolve(folder, engine.name())
  try {
    const p = await b.newPage({
      viewport: phone
        ? { width: 390, height: 844 }
        : { width: 1300, height: 840 },
      isMobile: phone,
      hasTouch: phone,
    })
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.setDefaultTimeout(6000)
    const get = async (key, file) => {
      const [d] = await Promise.all([p.waitForEvent('download'), p.click(key)])
      await d.saveAs(root + file)
      return pathToFileURL(root + file).href
    }
    await p.goto((process.env.WF_URL || 'http://127.0.0.1:4840') + '/#WF-M01')
    await p.waitForSelector('[data-cap=report]')
    assert.match(
      await p.innerText('[data-cap=report]'),
      /Shortfall of 6.*Draft only/,
    )
    await p.locator('#capacity').scrollIntoViewIfNeeded()
    await p.screenshot({ path: root + 'inline.png' })
    await get('[data-read=capacity]', 'example.html')
    await p.fill(
      '#question',
      'Create a capacity dashboard for 47 chairs planned and 39 confirmed',
    )
    await p.click('#send')
    await p.waitForSelector('[data-file]')
    const url = await get('[data-file]', 'capacity.html')
    await p.goto(url)
    assert.match(await p.innerText('[data-cap=report]'), /Shortfall of 8/)
    await p.fill('[data-cap=confirmed]', '42')
    assert.match(await p.innerText('[data-cap=report]'), /Shortfall of 5/)
    await get('[data-cap=save]', 'counts.json')
    await p.reload()
    assert.match(await p.innerText('[data-cap=report]'), /Shortfall of 8/)
    await p.setInputFiles('[data-cap=load]', root + 'counts.json')
    await p.waitForFunction(() =>
      document
        .querySelector('[data-cap=status]')
        .textContent.includes('Restored'),
    )
    assert.match(await p.innerText('[data-cap=report]'), /Shortfall of 5/)
    await p.screenshot({ path: root + 'restored.png' })
    await p.setInputFiles('[data-cap=load]', {
      name: 'bad.json',
      mimeType: 'application/json',
      buffer: Buffer.from('{"schema":"old"}'),
    })
    await p.waitForFunction(() =>
      document
        .querySelector('[data-cap=status]')
        .textContent.includes('Invalid'),
    )
    assert.match(await p.innerText('[data-cap=report]'), /Shortfall of 5/)
    assert.deepEqual(errors, [])
    console.log(
      engine.name(),
      '27/21 reference; 47/39 generated; 47/42 changed, restored, preserved after invalid import',
    )
  } finally {
    await b.close()
  }
}
