import { chromium, webkit } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
const folder = path.resolve(process.env.WF_EVIDENCE || 'evidence/orders')
fs.mkdirSync(folder, { recursive: true })
const base = process.env.WF_URL || 'http://127.0.0.1:4840'
for (const engine of [chromium, webkit]) {
  const phone = engine === webkit,
    b = await engine.launch(phone ? {} : { channel: 'chrome' })
  try {
    const prefix = path.join(folder, engine.name() + '-')
    const p = await b.newPage({
      viewport: phone
        ? { width: 390, height: 844 }
        : { width: 1200, height: 850 },
      isMobile: phone,
      hasTouch: phone,
      reducedMotion: 'reduce',
    })
    const errors = []
    p.setDefaultTimeout(6500)
    p.on('pageerror', (e) => errors.push(e.message))
    await p.goto(base + '/#B04-01')
    await p.waitForSelector('[data-orders]')
    await p.screenshot({ path: prefix + 'lesson.png' })
    async function save(which) {
      const [d] = await Promise.all([
        p.waitForEvent('download'),
        p.click('[data-read=' + which + ']'),
      ])
      const target = prefix + d.suggestedFilename()
      await d.saveAs(target)
      return pathToFileURL(target).href
    }
    const original = await save('original'),
      revised = await save('html')
    assert.notEqual(original, revised)
    await p.goto(original)
    const tool = p.locator('.portable'),
      read = () => tool.locator('.tool-result').innerText()
    const set = (i, v) => tool.locator('[data-cell="' + i + ',2"]').fill(v)
    console.log(engine.name(), await read())
    assert.match(await read(), /2,250\.00/)
    await p.screenshot({ path: prefix + 'orders.png' })
    assert.equal(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      true,
    )
    await set(0, '12')
    assert.match(await read(), /50\.00/)
    await set(0, '9')
    assert.match(await read(), /[-−]\$25\.00/)
    await set(0, '10')
    assert.match(await read(), /\$0\.00/)
    await set(0, '')
    assert.doesNotMatch(await read(), /2,250|\$0\.00/)
    await set(0, '12')
    await set(1, '0')
    assert.match(await read(), /\$0\.00/)
    await tool.screenshot({ path: prefix + 'net1.png' })
    await p.goto(revised)
    await p.click('[data-tool=offset]')
    console.log('changed', await read())
    assert.match(await read(), /100\.00/)
    await tool.screenshot({ path: prefix + 'net2.png' })
    assert.deepEqual(errors, [])
  } finally {
    await b.close()
  }
}
