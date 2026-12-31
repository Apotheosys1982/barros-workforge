import { chromium, webkit } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
import { books, articles } from '../src/books.js'
const site = process.env.WF_URL || 'http://127.0.0.1:4191'
assert.equal(new URL(site).hostname, '127.0.0.1')
const dir = 'evidence/reading/'
fs.mkdirSync(dir, { recursive: true })
for (const engine of [chromium, webkit]) {
  const mobile = engine === webkit,
    tag = mobile ? 'phone' : 'desktop'
  const browser = await engine.launch(mobile ? {} : { channel: 'chrome' })
  try {
    const p = await browser.newPage({
      viewport: mobile
        ? { width: 390, height: 844 }
        : { width: 1340, height: 920 },
      hasTouch: mobile,
      isMobile: mobile,
      reducedMotion: 'reduce',
      ...(mobile ? {} : { permissions: ['clipboard-read', 'clipboard-write'] }),
    })
    p.setDefaultTimeout(5000)
    const errors = [],
      unwanted = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('request', (r) => {
      if (
        /^https?:/.test(r.url()) &&
        (!r.url().startsWith(site + '/') ||
          /worker\.js|wasm|\.gguf/.test(r.url()))
      )
        unwanted.push(r.url())
    })
    const shot = async (name) => {
      await p.evaluate(() => document.fonts.ready)
      await p.screenshot({ path: dir + tag + '-' + name + '.png' })
    }
    const route = async (id) => {
      await p.evaluate((id) => (location.hash = id), id)
      await p.waitForSelector('[data-reader="' + id + '"]')
    }
    const get = async (selector) => {
      const [file] = await Promise.all([
        p.waitForEvent('download'),
        p.click(selector),
      ])
      return file
    }
    const action = (k) => '[data-read="' + k + '"]'
    const metric = async (re) =>
      assert.match(await p.innerText('.tool-result'), re)
    await p.goto(site, { waitUntil: 'networkidle' })
    await shot('home')
    await p.click('.hero .primary')
    await p.waitForSelector('#exact')
    await shot('lesson')
    await p.click(action('copy'))
    if (!mobile)
      assert.equal(
        await p.evaluate(() => navigator.clipboard.readText()),
        await p.textContent('#exact'),
      )
    await p.click(action('change'))
    assert.match(await p.innerText('#difference'), /12 − 9 = 3/)
    assert.match(await p.innerText('#revision'), /shortage of 3/)
    await shot('change')
    await p.click(action('reset'))
    assert.match(await p.innerText('#revision'), /shortage of 2/)
    for (const id of ['practice', 'build', 'workshop', 'library']) {
      await p.goto(site + '/#' + id)
      await p.waitForTimeout(250)
      await shot(id)
    }
    await p.waitForSelector('#results')
    assert.equal(await p.locator('.chapter-link').count(), 60)
    for (const b of books) {
      await p.goto(site + '/#' + b.id)
      await p.waitForSelector('main h1:text-is("' + b.title + '")')
      assert.equal(
        await p.locator('.chapter-link').count(),
        articles.filter((a) => a.book === b.id).length,
      )
    }
    let file
    for (const a of articles) {
      await route(a.id)
      assert.equal(
        await p.textContent('#exact'),
        a.workedExample.fullCopyReadyPrompt,
      )
      assert.equal(
        await p.textContent('.expected'),
        a.workedExample.expectedOutput,
      )
      assert.equal(await p.locator('[data-read^=part]').count(), 5)
      if(a.id==='B04-01'){
        const pictures=p.locator('.prose img')
        assert.equal(await pictures.count(),2)
        await pictures.evaluateAll(images=>images.forEach(img=>img.removeAttribute('style')))
        assert(await pictures.evaluateAll(images=>images.every(img=>img.getBoundingClientRect().right<=innerWidth)))
      }
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        a.id + ' overflow',
      )
      if (!mobile) {
        await p.waitForTimeout(220)
        const txt = await get(action('download'))
        assert.ok(
          fs
            .readFileSync(await txt.path(), 'utf8')
            .includes(a.workedExample.expectedOutput),
        )
      }
      if (a.id === 'B04-01') {
        await p.click('.guide')
        await p.fill('#mentor textarea', 'What do I click first?')
        await p.click('#mentor .primary')
        await p.waitForSelector('dialog [role=log] aside')
        assert.ok(
          (await p.textContent('dialog [role=log]')).includes(
            'Copy prompt',
          ),
        )
        await shot('mentor')
        await p.keyboard.press('Escape')
        await p.click('#fixture-view summary')
        await p
          .locator('.portable')
          .evaluate((e) => e.scrollIntoView({ block: 'center' }))
        await shot('orders')
        file = await get(action('html'))
      }
      await p.click(action('change'))
      assert.equal(
        await p.inputValue('#edit-prompt'),
        a.tryWithGuidance.walkthrough,
        a.id,
      )
      const checks = {
        'B03-01': /Packed · 4/,
        'B03-02': /Packed · 5/,
        'B04-01': /\+\$50\.00/,
        'B04-02': /66\.67%/,
        'B04-03': /25 min/,
        'B04-04': /−\$10\.00/,
      }
      if (checks[a.id]) {
        if (!(await p.isVisible('.portable')))
          await p.click('#fixture-view summary')
        await p.click('[data-tool=change]')
        await metric(checks[a.id])
      }
      if (a.id === 'B04-03') {
        await metric(/None/)
        await p.check('[data-equality]')
        await metric(/At least 30 min · B/)
      }
      await p.click(action('reset'))
      assert.equal(
        await p.inputValue('#edit-prompt'),
        a.workedExample.fullCopyReadyPrompt,
      )
    }
    console.log(
      tag,
      '12 books, 60 chapter prompts, changes, restores and links checked',
    )
    const html = dir + tag + '.html'
    await file.saveAs(html)
    await p.context().setOffline(true)
    await p.goto(pathToFileURL(html).href)
    await p.waitForSelector('.tool-result')
    await metric(/3 rows · 1 flagged · \+\$2,250.00/)
    await p.click('[data-hold="0"]')
    const billed = '[data-cell="0,2"]'
    await p.fill(billed, '12')
    await metric(/1 flagged · \+\$50.00/)
    assert.match(await p.textContent('.tool-history'), /prior snapshot/)
    const backup = await get('[data-tool=export]')
    const data = JSON.parse(fs.readFileSync(await backup.path(), 'utf8'))
    await p.fill(billed, '10')
    await metric(/0 flagged · \$0.00/)
    for (const invalid of ['', '-2', '3.4', 'n/a']) {
      await p.fill(billed, invalid)
      assert.ok(await p.isDisabled('[data-tool=export]'))
      assert.doesNotMatch(await p.textContent('.tool-result'), /flagged/)
    }
    await p.click('[data-tool=reset]')
    await p.setInputFiles('input[type=file]', await backup.path())
    await p.waitForSelector('.file-note:text("Restored")')
    await metric(/50.00/)
    for (const bad of [
      '{',
      JSON.stringify({ ...data, version: 2 }),
      JSON.stringify({
        ...data,
        rows: [data.rows[0], data.rows[0], data.rows[2]],
      }),
    ]) {
      await p.evaluate(
        () => (document.querySelector('.file-note').textContent = ''),
      )
      await p.setInputFiles('input[type=file]', {
        name: 'bad.json',
        mimeType: 'application/json',
        buffer: Buffer.from(bad),
      })
      await p.waitForSelector('.file-note:text("rejected")')
      await metric(/50.00/)
    }
    await shot('offline')
    assert.deepEqual(errors, [])
    assert.deepEqual(unwanted, [])
    console.log(
      tag,
      browser.version(),
      'offline download, hold, $2250 → $50 → $0, 4 invalid edits, backup, 3 bad imports PASS',
      errors,
      unwanted,
    )
  } finally {
    await browser.close()
  }
}
