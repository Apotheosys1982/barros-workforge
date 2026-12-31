import { chapters } from '../src/textbook-data.js'
import { chromium, webkit } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
import { books, articles } from '../src/books.js'
// Technical UI and download regression only. Text checks measure rendering fidelity.
// Explicit opt-in keeps a broken Studio landing page from falling back to a different suite.
if (process.env.WF_READING_LEGACY === '1') await import('./reading-legacy.mjs')
else await runStudio()

async function runStudio() {
  const site = process.env.WF_URL || 'http://127.0.0.1:4191'
  assert.equal(new URL(site).hostname, '127.0.0.1')
  const dir = (process.env.WF_EVIDENCE || 'evidence/reading') + '/'
  const { version } = JSON.parse(
    fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'),
  )
  fs.mkdirSync(dir, { recursive: true })
  for (const engine of [webkit, chromium]) {
    const mobile = engine === webkit,
      tag = mobile ? 'phone' : 'desktop'
    const browser = await engine.launch(mobile ? {} : { channel: 'chrome' })
    try {
      const p = await browser.newPage({
        viewport: mobile
          ? { width: 390, height: 844 }
          : { width: 1340, height: 920 },
        hasTouch: mobile,
        serviceWorkers: 'block',
        isMobile: mobile,
        reducedMotion: 'reduce',
        ...(mobile
          ? {}
          : { permissions: ['clipboard-read', 'clipboard-write'] }),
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
      const info = await p.request.get(site + '/version.json')
      assert.equal(info.status(), 200, info.url())
      assert.equal((await info.json()).version, version)
      await shot('home')
      await p.locator('#site a[href="#B01-01"]').first().click()
      await p.waitForSelector('[data-reader="B01-01"]')
      await shot('lesson')
      const first = articles.find((a) => a.id === 'B01-01')
      assert.equal(await p.textContent('#portable-request'), first.portable)
      await p.click('[data-copy="portable-request"]')
      if (!mobile)
        assert.equal(
          await p.evaluate(() => navigator.clipboard.readText()),
          first.portable,
        )
      const read = async (k) =>
        fs
          .readFileSync(await (await get(action(k))).path(), 'utf8')
          .replaceAll('\r\n', '\n')
      assert.equal(await read('portable'), first.portable)
      const conversation = await read('conversation')
      for (const text of [
        first.dialogue.ask,
        first.dialogue.reply,
        first.dialogue.follow,
        first.dialogue.revision,
      ])
        assert.ok(conversation.includes(text))
      await p.goto(site + '/#textbooks')
      const guide = p.locator('.practice-guide')
      await guide.locator('details summary').click()
      assert.equal(books.length, 12)
      assert.equal(articles.length, 60)
      const groups = guide.locator(':scope > section')
      assert.equal(await groups.count(), 12)
      const catalog = guide.locator('details')
      assert.deepEqual(
        await catalog.locator('h3').allTextContents(),
        books.map((b) => b.title),
      )
      const links = (loc) =>
        loc
          .locator('li a')
          .evaluateAll((nodes) => nodes.map((a) => a.hash.slice(1)))
      for (const [i, b] of books.entries()) {
        const ids = await links(groups.nth(i))
        assert.equal(ids.length, 5)
        for (const id of ids) assert.ok(chapters.has(id), id)
        assert.deepEqual(
          await links(catalog.locator('ul').nth(i)),
          articles.filter((a) => a.book === b.id).map((a) => a.id),
        )
      }
      await shot('library')
      let file
      for (const a of articles) {
        await route(a.id)
        const article = p.locator('[data-reader="' + a.id + '"]')
        assert(await article.locator('h1').first().isVisible(), a.id)
        assert.equal(
          await article.locator('.lesson-download').getAttribute('href'),
          '/okf/modules/' + a.id + '.md',
        )
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          a.id + ' overflow',
        )
        assert(
          await article
            .locator('img')
            .evaluateAll((images) =>
              images.every(
                (img) =>
                  img.alt && img.getBoundingClientRect().right <= innerWidth,
              ),
            ),
          a.id,
        )
        if (a.id === first.id) continue
        // Original and revision are both visible in the article, without a state toggle.
        const values = {
          '#exact': a.workedExample.fullCopyReadyPrompt,
          '#worked': a.workedExample.expectedOutput,
          '#revised': a.tryWithGuidance.walkthrough,
          '#field-example h3:text-is("Revised answer") + .reply':
            a.tryWithGuidance.expectedResult,
          '#fix': a.practice.repair,
        }
        for (const [key, value] of Object.entries(values)) {
          assert(await p.isVisible(key), a.id + ' ' + key)
          assert.equal(await p.textContent(key), value, a.id + ' ' + key)
        }
        if (!mobile) {
          // Space downloads to respect Chromium’s burst-download limit.
          await p.waitForTimeout(220)
          const notes = await read('notes')
          for (const text of Object.values(values))
            assert(notes.includes(text), a.id + ' export')
        }
        if (a.id === 'B04-01') {
          await p.click('#reader-launch')
          await p.fill('#question', 'What am I learning?')
          await p.click('#send')
          await p.waitForSelector('#reply-0')
          await p.waitForFunction(
            () => document.querySelector('#cancel')?.hidden === true,
          )
          assert.match(
            await p.innerText('#reply-0'),
            /dashboard|orders?|billed|discrepanc|2,250/i,
          )
          await shot('mentor')
          await p.click('#reader-close')
          await p
            .locator('.portable')
            .evaluate((e) => e.scrollIntoView({ block: 'center' }))
          await shot('orders')
          file = await get(action('original'))
        }
        const checks = {
          'B03-01': /Packed · 4/,
          'B03-02': /Packed · 5/,
          'B04-01': /\+\$50\.00/,
          'B04-02': /66\.67%/,
          'B04-03': /25 min/,
          'B04-04': /−\$10\.00/,
        }
        let baseline
        if (checks[a.id]) {
          baseline = await p.innerText('.tool-result')
          await p.click('[data-tool=change]')
          await metric(checks[a.id])
        }
        if (a.id === 'B04-03') {
          await metric(/None/)
          await p.check('[data-equality]')
          await metric(/At least 30 min · B/)
        }
        if (checks[a.id]) {
          await p.click('[data-tool=reset]')
          assert.equal(
            await p.innerText('.tool-result'),
            baseline,
            a.id + ' restore',
          )
        }
      }
      console.log(
        tag,
        version,
        '12 books, 60 article routes, rendered examples, downloads and working references checked',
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
}
