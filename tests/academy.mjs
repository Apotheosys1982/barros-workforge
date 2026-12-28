import { chromium, webkit } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const origin = process.env.WF_URL || 'http://127.0.0.1:4191'
const results = []
for (const browser of [chromium, webkit]) {
  const desktop = browser === chromium
  const b = await browser.launch(desktop ? { channel: 'chrome' } : {})
  try {
    const p = await b.newPage({
      viewport: { width: desktop ? 1440 : 390, height: 930 },
      hasTouch: !desktop,
      isMobile: !desktop,
    })
    const errors = [],
      remote = [],
      start = Date.now()
    p.setDefaultTimeout(4000)
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('request', (r) => {
      if (r.url().startsWith('http') && !r.url().startsWith(origin + '/'))
        remote.push(new URL(r.url()).origin)
    })
    const click = (k) => p.click('[data-do="' + k + '"]')
    const select = (k, v) => p.selectOption('[data-field="' + k + '"]', v)
    const fill = (k, v) => p.fill('[data-field="' + k + '"]', v)
    const shot = async (n) => {
      await p.evaluate(() => window.scrollTo(0, 0))
      await p.screenshot({
        path: 'evidence/' + n + (desktop ? '' : '-phone') + '.png',
        fullPage: true,
      })
    }
    const width = async () =>
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        p.url(),
      )
    const download = async (k) => {
      const [f] = await Promise.all([p.waitForEvent('download'), click(k)])
      return fs.readFileSync(await f.path(), 'utf8')
    }
    await p.goto(origin + '/#academy', { waitUntil: 'networkidle' })
    await shot('academy')
    await p.click('[data-step="3"]')
    await p.waitForSelector('[data-field="run"]')
    await p.click('[data-act="guide"]')
    assert.match(await p.innerText('dialog'), /WF-M23/)
    await p.keyboard.press('Escape')
    for (let i = 1; i <= 15; i++) {
      const id = 'WF-D' + String(i).padStart(2, '0')
      await p.goto(origin + '/#academy')
      await p.click('#academy a[href="#' + id + '"]:not([data-step])')
      await p.waitForSelector('.sheet')
      if (i === 2) {
        await p.locator('[data-do="rowA"]').focus()
        await p.keyboard.press('Enter')
        await p.waitForSelector('#academy aside')
        assert(
          await p
            .locator('.meter rect')
            .first()
            .evaluate((el) => el.getBoundingClientRect().width > 0),
        )
        await click('queue')
        assert.equal(await p.locator('tbody tr').count(), 2)
        await click('queue')
      }
      await width()
      await select('day', '27')
      assert.equal(await p.locator('tbody tr').count(), 2)
      await click('rowC')
      await p.waitForSelector('#academy aside')
      await select('day', '')
      if (![2, 4, 13].includes(i)) continue
      for (const issue of ['missing', 'invalid', 'duplicate']) {
        await select('fault', issue)
        assert.match(await p.innerText('#academy'), /withheld/)
      }
      await select('fault', '')
      if (i === 2) {
        await select('status', 'Closed')
        await select('day', '28')
        assert.match(await p.innerText('#academy'), /No matching/)
        await select('status', '')
        await select('day', '')
      }
      for (let t = 0; t < 2; t++) {
        if (t) await click('switch')
        await click('tab1')
        for (let j = 0; j < 4; j++) {
          await click('step' + j)
          await click('pick' + [1, 0, 1, 0][j])
        }
        await select('run', 'repeat')
        assert.match(await p.innerText('.workbench'), /Escalate/)
        await select('run', 'repair')
        assert.match(await p.innerText('.workbench'), /Calculate/)
        await width()
        if (i === 2 && !t) await shot('graph')
        await click('tab2')
        await fill('limit', 'Preserve original IDs & units')
        await select('host', '2')
        await width()
        assert.match(await download('brief'), /12. RECOVERY/)
        assert.match(
          JSON.parse(await download('json')).order.authority,
          /IDs & units/,
        )
        assert.match(
          JSON.parse(await download('macro')).activation,
          /^@@BuildDashboard/,
        )
        await click('tab0')
        if (i === 2) {
          await select('status', 'Open')
          await select('day', t ? '27' : '28')
        }
        if (i === 13) {
          await click(t ? 'rowB' : 'rowD')
          await click('Approve')
          await select('status', 'Review')
          await click('rowA')
          await click('Approve')
          assert.match(await p.innerText('#message-academy'), /blocked/)
          for (const id of t ? 'ACDE' : 'ABC') {
            await click('row' + id)
            await click('Route')
          }
        }
        if (!t) await shot(id)
        await click('tab3')
        await click('grade')
        assert.match(await p.innerText('#result'), /Recalculate/)
        if (!t) {
          await click('reference')
          await click('grade')
          assert.match(await p.innerText('#result'), /passed/)
          await fill('answer','999')
          await click('grade')
          assert.match(await p.innerText('#result'), /Recalculate/)
        } else assert.equal(await p.locator('[data-do="reference"]').count(),0)
        await fill(
          'answer',
          { 2: ['32.5', '27'], 4: ['25', '40'], 13: ['1', '2'] }[i][t],
        )
        await fill(
          'ids',
          { 2: ['B', 'D'], 4: ['B', 'AD'], 13: ['AB', 'CE'] }[i][t],
        )
        await select('policy', 'review')
        await select('scale', 'zero')
        await click('grade')
        assert.match(await p.innerText('#result'), /passed/)
        await width()
        const raw = await download('save')
        assert.deepEqual(JSON.parse(raw).feedback, [])
        await p.reload()
        const upload = (content) =>
          p.setInputFiles('#recover', {
            name: 'exercise.json',
            mimeType: 'application/json',
            buffer: Buffer.from(content),
          })
        await upload(raw.replace('Preserve original IDs', 'Overwrite IDs'))
        await p.waitForSelector('#message-academy:text("rejected")')
        await upload(raw)
        await p.waitForSelector('#message-academy:text("Recovered")')
        await click('tab3')
        assert.match(await p.innerText('#result'), /passed/)
      }
    }
    assert.deepEqual(errors, [])
    assert.deepEqual(remote, [])
    results.push({
      engine: browser.name(),
      version: b.version(),
      elapsedMs: Date.now() - start,
      examples: 15,
      guided: 3,
      transfer: 3,
      recovered: 6,
      errors,
      remote,
    })
    console.log(results.at(-1))
  } finally {
    await b.close()
  }
}
fs.writeFileSync('evidence/academy.json', JSON.stringify(results, null, 2))
