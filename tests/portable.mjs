// Independent examples. Reopen every downloaded file in this same tab.
import { chromium, webkit } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
const origin = process.env.WF_URL || 'http://127.0.0.1:4191'
assert.equal(new URL(origin).hostname, '127.0.0.1')
for (const engine of [chromium, webkit]) {
  const browser = await engine.launch(
    engine === chromium ? { channel: 'chrome' } : {},
  )
  try {
    const p = await browser.newPage()
    p.setDefaultTimeout(5000)
    const dir = 'evidence/files/' + engine.name() + '/'
    fs.mkdirSync(dir, { recursive: true })
    const bad = []
    let exercisingFile = false
    p.on('pageerror', (e) => bad.push(e.message))
    p.on('request', (r) => {
      if (
        /^https?:/.test(r.url()) &&
        (!r.url().startsWith(origin + '/') || exercisingFile)
      )
        bad.push(r.url())
    })
    const download = async (sel) =>
      (await Promise.all([p.waitForEvent('download'), p.click(sel)]))[0]
    for (const [id, expected] of Object.entries({
      'B03-01': /Packed · 5/,
      'B03-02': /Packed · 3/,
      'B04-01': /−\$25.00/,
      'B04-02': /Unknown/,
      'B04-03': /At least 30 min · B/,
      'B04-04': /−\$10.01/,
    })) {
      exercisingFile = false
      await p.context().setOffline(false)
      await p.goto(origin + '/#' + id)
      const file = await download('[data-read=html]')
      const name = dir + file.suggestedFilename()
      await file.saveAs(name)
      exercisingFile = true
      await p.context().setOffline(true)
      await p.goto(pathToFileURL(name).href)
      const click = (k) => p.click('[data-tool=' + k + ']')
      const result = () => p.innerText('.tool-result')
      if (id === 'B03-01') {
        await click('change')
        await click('add')
      }
      if (id === 'B03-02') await click('add')
      if (id === 'B04-01') await p.fill('[data-cell="0,2"]', '9')
      if (id === 'B04-02')
        for (const i of [0, 1])
          await p.selectOption('[data-cell="' + i + ',1"]', 'open')
      if (id === 'B04-03') {
        await click('change')
        await p.check('[data-equality]')
      }
      if (id === 'B04-04') await p.fill('[data-cell="2,2"]', '125.01')
      const before = await result()
      assert.match(before, expected)
      const backup = await download('[data-tool=export]')
      await click('reset')
      if (id === 'B03-01') assert.match(await result(), /Packed · 2/)
      assert.notEqual(await result(), before)
      await p.setInputFiles('input[type=file]', await backup.path())
      await p.waitForSelector('.file-note:text("Restored")')
      assert.equal(await result(), before)
      console.log(engine.name(), id, before, 'restored')
    }
    assert.deepEqual(bad, [])
  } finally {
    await browser.close()
  }
}
