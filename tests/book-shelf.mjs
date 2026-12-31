// Functional probes. An independently chosen teaching or transfer outcome
// still requires reviewer judgement and evidence from actual learners.
import { chromium, webkit } from 'playwright'
import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
const base = new URL('/', process.env.WF_URL || 'http://127.0.0.1:5840')
const out = process.env.WF_EVIDENCE || 'evidence/books'
await mkdir(out, { recursive: true })
for (const engine of [chromium, webkit]) {
  const mobile = engine === webkit
  const browser = await engine.launch(mobile ? {} : { channel: 'chrome' })
  const where = (name) => join(out, engine.name() + '-' + name)
  const errors = [],
    report = {
      origin: base.origin,
      engine: engine.name(),
      observations: [],
      exchanges: [],
      errors,
    }
  try {
    const p = await browser.newPage({
      viewport: mobile
        ? { width: 375, height: 812 }
        : { width: 1365, height: 858 },
      hasTouch: mobile,
      isMobile: mobile,
      reducedMotion: 'reduce',
      serviceWorkers: 'block',
    })
    p.setDefaultTimeout(9500)
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('request', (r) => {
      if (
        new URL(r.url()).protocol.startsWith('http') &&
        (new URL(r.url()).origin !== base.origin || /\.gguf/.test(r.url()))
      )
        errors.push('unexpected outgoing request')
    })
    const visit = async (hash) => {
      await p.goto(new URL('#' + hash, base).href)
      await p
        .locator(
          hash === 'textbooks'
            ? '#book-search'
            : '[data-reader="' + hash + '"]',
        )
        .waitFor()
    }
    const shot = async (file) => {
      await p.evaluate(() => document.fonts.ready)
      await p.screenshot({ path: where(file + '.png') })
    }
    await visit('textbooks')
    const ids = await p
      .locator('[data-entry] a')
      .evaluateAll((a) => a.map((v) => v.hash.slice(1)))
    assert.equal(new Set(ids).size, 60)
    await shot('books')
    await p.fill('#book-search', 'PascalCase')
    assert.ok(await p.locator('[data-entry="T03.03"]').isVisible())
    assert.ok((await p.locator('[data-entry]:visible').count()) < 60)
    await p.fill('#book-search', '')
    const download = async (locator) => {
      const [save] = await Promise.all([
        p.waitForEvent('download'),
        locator.click(),
      ])
      const fn = save.suggestedFilename()
      await save.saveAs(where(fn))
      return fn
    }
    for (const [i, key] of ids.entries()) {
      await visit(key)
      const loc = p.locator('[data-reader]')
      assert.equal(
        key,
        'T' +
          String(1 + Math.floor(i / 5)).padStart(2, '0') +
          '.0' +
          (1 + (i % 5)),
      )
      const info = await loc.evaluate((el) => ({
        title: el.querySelector('h1').innerText,
        width: el.clientWidth,
        overflow: el.scrollWidth - el.clientWidth,
        source: el.querySelectorAll('[data-source-id]').length,
        words: el.innerText.trim().split(/\s+/).length,
        links: [...el.querySelectorAll('nav a')].map((a) => a.hash.slice(1)),
      }))
      report.observations.push({ key, ...info })
      assert.ok(
        info.overflow <= 2 && info.source >= 5 && info.words > 180,
        JSON.stringify({ key, ...info }),
      )
      assert.deepEqual(info.links, [
        ids[i - 1] || 'textbooks',
        ids[i + 1] || 'textbooks',
      ])
      assert.equal(await loc.locator('input,form,textarea').count(), 0)
      assert.ok(await p.locator('#reader-launch').isVisible())
      if (['T01.01', 'T03.03', 'T04.03', 'T12.05'].includes(key))
        await shot(key)
      if (key === 'T01.01') {
        const name = await download(loc.locator('.lesson-download'))
        assert.match(await readFile(where(name), 'utf8'), /Worked result/)
      }
      if (key === 'T03.03')
        assert.equal((await p.textContent('#full-phrase')).length, 1300)
      if (await loc.locator('[data-read-file]').count()) {
        const file = await download(loc.locator('[data-read-file]'))
        if (file.endsWith('.html')) {
          const demo = await browser.newPage()
          await demo.goto(pathToFileURL(where(file)).href)
          assert.ok(await demo.locator('input').count())
          if (file === 'dashboard.html') {
            for (const [value, re] of [
              ['100', /2,250/],
              ['12', /50\.00/],
              ['10', /0 flagged/],
            ]) {
              await demo.fill('[data-cell="0,2"]', value)
              assert.match(await demo.innerText('.tool-result'), re)
            }
          }
          await demo.close()
        }
      }
      for (const link of await loc
        .locator('.chapter-actions a[download]')
        .all()) {
        const file = await download(link)
        const path = await link.getAttribute('href')
        const expected = await readFile(
          new URL(
            path.startsWith('/examples/')
              ? '../curriculum/files/' + path.split('/').pop()
              : '../public/desk.pdf',
            import.meta.url,
          ),
        )
        const actual = await readFile(where(file))
        if (file === 'desk.html') {
          const opened = await browser.newPage({
            viewport: { width: mobile ? 375 : 1280, height: 800 },
          })
          await opened.context().setOffline(true)
          opened.on('pageerror', (e) => errors.push(e.message))
          await opened.goto(pathToFileURL(where(file)).href)
          assert.equal(await opened.locator('ol li').count(), 3)
          assert.match(
            await opened.innerText('ol li:last-child'),
            /expected count is supplied/,
          )
          assert.match(await opened.innerText('footer'), /D3/)
          await opened.locator('h1').fill('Evening key returns')
          const [saved] = await Promise.all([
            opened.waitForEvent('download'),
            opened.click('#save'),
          ])
          await saved.saveAs(where('desk-revision.html'))
          await opened.goto(pathToFileURL(where('desk-revision.html')).href)
          assert.equal(await opened.innerText('h1'), 'Evening key returns')
          assert.ok(
            await opened.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth,
            ),
          )
          await opened.close()
          report.guide = 'Downloaded guide edited, saved and reopened offline'
        }
        assert.ok(
          actual.equals(expected),
          'Downloaded bytes differ for ' +
            path +
            ' (' +
            actual.length +
            '/' +
            expected.length +
            ')',
        )
      }
    }
    assert.equal(new Set(report.observations.map((x) => x.title)).size, 60)
    for (const [id, q] of [
      ['T02.02', 'What am I learning?'],
      ['T06.04', 'How do I verify the result?'],
      ['T12.05', 'Can I see a worked example?'],
    ]) {
      await visit(id)
      await p.click('#reader-launch')
      await p.fill('#question', q)
      await p.click('#send')
      await p.waitForFunction(
        () => document.querySelector('#reply-0')?.innerText?.length > 70,
      )
      await p.waitForSelector('#cancel:visible', { state: 'hidden' })
      const reply = await p.innerText('#reply-0')
      report.exchanges.push({ id, q, reply })
      await shot(id + '-reply')
      await p.click('#reader-close')
      await p.waitForSelector('#reader-chat[open]', { state: 'detached' })
    }
    assert.deepEqual(errors, [])
    console.log(
      engine.name(),
      report.observations.length,
      'readings and chapter downloads checked',
    )
  } finally {
    await writeFile(where('books.json'), JSON.stringify(report, null, 2))
    await browser.close()
  }
}
