// One tab. Test the request, version change, reference and evidence boundary separately.
import { chromium, webkit } from 'playwright'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import fs from 'node:fs'
const site = process.env.WF_URL || 'http://127.0.0.1:4191'
assert.equal(new URL(site).hostname, '127.0.0.1')
for (const engine of [chromium, webkit]) {
  const mobile = engine === webkit
  const b = await engine.launch(mobile ? {} : { channel: 'chrome' })
  const out = 'evidence/direction/' + engine.name() + '/'
  fs.mkdirSync(out, { recursive: true })
  try {
    const p = await b.newPage({
      viewport: mobile
        ? { width: 320, height: 780 }
        : { width: 1360, height: 940 },
      reducedMotion: 'reduce',
      ...(mobile
        ? { isMobile: true, hasTouch: true }
        : { permissions: ['clipboard-write', 'clipboard-read'] }),
    })
    const errors = []
    let offline = false
    p.on('pageerror', (err) => errors.push(err.message))
    p.on('request', (r) => {
      if (
        /^https?:/.test(r.url()) &&
        (offline ||
          !r.url().startsWith(site + '/') ||
          /worker\.js|\.wasm|gguf/.test(r.url()))
      )
        errors.push(r.url())
    })
    p.setDefaultTimeout(7500)
    const action = (k) => '[data-read="' + k + '"]'
    async function download(selector, name) {
      await p.waitForTimeout(230)
      const [file] = await Promise.all([
        p.waitForEvent('download'),
        p.click(selector),
      ])
      await file.saveAs(out + name)
    }
    async function open(name) {
      offline = true
      await p.context().setOffline(true)
      await p.goto(pathToFileURL(out + name).href)
    }
    const metric = async (re) =>
      assert.match(await p.innerText('.tool-result'), re)
    const tool = (k) => p.click('[data-tool=' + k + ']')
    const shot = async (name) => p.screenshot({ path: out + name + '.png' })
    for (const id of [
      'B04-01',
      'B04-02',
      'B04-03',
      'B04-04',
      'B03-01',
      'B03-02',
      'B06-01',
      'B06-02',
      'B12-01',
      'B12-02',
      'WF-M10',
      'WF-M35',
      'B10-01',
    ]) {
      offline = false
      await p.context().setOffline(false)
      await p.goto(site + '/#' + id)
      await p.waitForSelector('#exact')
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        id,
      )
      const revised = await p.textContent('.revision-prompt')
      assert.notEqual(revised, await p.textContent('#exact'))
      await p.click(action('change'))
      assert.equal(await p.inputValue('#edit-prompt'), revised)
      await p.click(action('copyedit'))
      if (!mobile)
        assert.equal(
          await p.evaluate(() => navigator.clipboard.readText()),
          revised,
        )
      if (id === 'B04-01') {
        assert.match(revised, /sum of absolute/)
        await p.locator('#part2').evaluate((el) => el.scrollIntoView())
        await shot('revision')
        await p.click('#fixture-view summary')
        await tool('offset')
        await metric(/2 flagged · \$0.00 · Gross \$100.00/)
        await p.click('[data-hold="0"]')
        await p.fill('[data-cell="0,2"]', '5')
        assert.match(await p.innerText('#proof-status'), /Reference study only/)
        await p.selectOption('[data-proof=mode]', 'reported')
        assert.match(await p.innerText('#proof-status'), /Missing evidence/)
        for (const key of [
          'request',
          'first',
          'revision',
          'second',
          'prediction',
          'observation',
          'reason',
        ])
          await p.fill(
            '[data-proof=' + key + ']',
            'Synthetic software control ' + key,
          )
        assert.match(
          await p.innerText('#proof-status'),
          /Independent observation and transfer pending/,
        )
        await download(action('save'), 'worksheet.txt')
        assert.match(
          fs.readFileSync(out + 'worksheet.txt', 'utf8'),
          /Synthetic software control prediction/,
        )
      }
      if (id === 'B10-01')
        await download('a[download="inventory.bundle"]', 'inventory.bundle')
      if (id === 'B06-01') {
        await download(action('asset-old-review.html'), 'review-original.html')
        await download(action('asset-review.html'), 'review.html')
        await open('review-original.html')
        assert.equal(await p.locator('#clear').count(), 0)
        await p.click('#inspect')
        assert.match(await p.innerText('[role=status]'), /B needs review/)
        await open('review.html')
        if (mobile) await p.tap('#inspect')
        else {
          await p.keyboard.press('Tab')
          assert.equal(
            await p.evaluate(() => document.activeElement.id),
            'inspect',
          )
          await p.keyboard.press('Enter')
        }
        assert.match(await p.innerText('[role=status]'), /B needs review/)
        await p.click('#clear')
        assert.ok(await p.isDisabled('#inspect'))
        assert.equal(await p.evaluate(() => document.activeElement.id), 'reset')
        await p.keyboard.press('Enter')
        assert.match(await p.innerText('[role=status]'), /1 of 3/)
        assert.equal(
          await p.evaluate(() => document.activeElement.id),
          'inspect',
        )
        await p.keyboard.press('Enter')
        assert.match(await p.innerText('[role=status]'), /B needs review/)
      }
      if (id === 'B06-02') {
        for (const name of [
          'index.html',
          'site.webmanifest',
          '180.png',
          '192.png',
          '512.png',
        ]) {
          await download(action('asset-old-' + name), 'first/' + name)
        }
        assert.doesNotMatch(
          fs.readFileSync(out + 'first/index.html', 'utf8'),
          /og:|twitter:|ld\+json/,
        )
        for (const n of [
          'index.html',
          'site.webmanifest',
          '192.png',
          '512.png',
          '180.png',
          'preview.png',
        ]) {
          await download(action('asset-' + n), n)
          if (n.endsWith('png')) {
            const bytes = fs.readFileSync(out + n)
            assert.equal(bytes.readUInt32BE(16), parseInt(n) || 1200)
            assert.equal(bytes.readUInt32BE(20), parseInt(n) || 630)
          }
        }
        const page = fs.readFileSync(out + 'index.html', 'utf8')
        assert.equal(
          page.split('https://example.org/notes/preview.png').length,
          3,
        )
        assert.ok(
          JSON.parse(fs.readFileSync(out + 'site.webmanifest')).icons.every(
            (x) => fs.existsSync(out + x.src),
          ),
        )
      }
      if (/^B0[34]/.test(id)) {
        await download(action('original'), id + '-v1.html')
        await download(action('html'), id + '-v2.html')
        await open(id + '-v1.html')
        assert.doesNotMatch(
          await p.innerText('.tool-result'),
          /Gross|All deals|Forecast|At boundary/,
        )
        if (id.startsWith('B03')) {
          await tool('change')
          await tool('reset')
          await metric(/Packed · 2/)
          assert.equal(await p.locator('[data-tool=undo]').count(), 0)
        }
        await open(id + '-v2.html')
        if (id.startsWith('B03')) {
          await tool('change')
          await tool('reset')
          await metric(/Packed · 2/)
        }
        if (id === 'B04-01') {
          await metric(/Gross \$2,250.00/)
          await tool('offset')
          await metric(/2 flagged · \$0.00 · Gross \$100.00/)
          await shot('offset')
          await download('[data-tool=export]', 'offset.json')
          await p.fill('[data-cell="1,3"]', '')
          assert.doesNotMatch(
            await p.innerText('.tool-result'),
            /Gross|flagged/,
          )
          await p.reload()
          await p.setInputFiles('input[type=file]', out + 'offset.json')
          await p.waitForSelector('.file-note:text("Restored")')
          await metric(/Gross \$100.00/)
          await tool('reset')
          await metric(/1 flagged · \+\$2,250.00 · Gross \$2,250.00/)
        }
        if (id === 'B04-02') {
          await metric(/50.00% · All deals 33.33%/)
          for (let i of [0, 1])
            await p.selectOption('[data-cell="' + i + ',1"]', 'open')
          await metric(/Unknown · All deals 0.00%/)
          await p.selectOption('[data-cell="0,1"]', 'lost')
          await metric(/Win rate 0.00%/)
        }
        if (id === 'B04-03') {
          await tool('change')
          await metric(/None · At boundary 1/)
          await p.check('[data-equality]')
          await metric(/At least 30 min · B/)
        }
        if (id === 'B04-04') {
          await tool('change')
          await metric(/Balance −\$10.00 · Forecast \+\$25.00/)
          await p.selectOption('[data-cell="1,1"]', 'income')
          await metric(/Balance \+\$25.00 · Forecast \+\$25.00/)
        }
        if (id === 'B03-01') {
          await tool('add')
          await tool('add')
          await tool('undo')
          await metric(/Packed · 3/)
          assert.ok(await p.isDisabled('[data-tool=undo]'))
        }
        if (id === 'B03-02') {
          await download('[data-tool=bad]', 'bad.json')
          await tool('add')
          await p.setInputFiles('input[type=file]', out + 'bad.json')
          await p.waitForSelector('.file-note:text("rejected")')
          await metric(/Packed · 3/)
        }
      }
      console.log(engine.name(), id, 'PASS')
    }
    assert.deepEqual(errors, [])
  } finally {
    await b.close()
  }
}
