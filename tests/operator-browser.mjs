import { chromium, webkit } from 'playwright'
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { articles } from '../src/books.js'
import path from 'node:path'
const base = process.env.WF_URL || 'http://127.0.0.1:4840'
const dest = path.resolve(process.env.WF_EVIDENCE || 'evidence/operators')
fs.mkdirSync(dest, { recursive: true })
for (const engine of [chromium, webkit]) {
  const phone = engine === webkit,
    b = await engine.launch(phone ? {} : { channel: 'chrome' })
  const log = [],
    errors = []
  const prefix = dest + '/' + engine.name() + '-'
  try {
    const p = await b.newPage({
      viewport: phone
        ? { width: 390, height: 844 }
        : { width: 1320, height: 900 },
      isMobile: phone,
      hasTouch: phone,
      reducedMotion: 'reduce',
    })
    p.setDefaultTimeout(7000)
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('request', (r) => {
      if (!r.url().startsWith(base) && !r.url().match(/^(?:data|blob|file):/))
        errors.push(new URL(r.url()).host)
    })
    const snap = (name) => p.screenshot({ path: prefix + name + '.png' })
    await p.goto(base + '/#environment')
    await p.waitForSelector('[data-reader=WF-M20]')
    for (const a of articles.filter((a) => a.guide)) {
      const g = a.guide
      await p.goto(base + '/#' + a.id)
      await p.waitForSelector('[data-reader="' + a.id + '"]')
      assert.equal(await p.textContent('#guide-prompt'), g.prompt)
      assert.equal(await p.textContent('#guide-result'), g.result)
      const viewport = await p.evaluate(() => {
        const box = document.querySelector('#scroll')
        return box.scrollWidth - box.clientWidth
      })
      assert.ok(viewport <= 1, 'overflow ' + a.id + ' ' + viewport)
      await p.evaluate(() => (document.querySelector('#scroll').scrollTop = 0))
      await snap('guide-' + a.id)
      const output = g.files[0]
      const [d] = await Promise.all([
        p.waitForEvent('download'),
        p.click('[data-read="guide-0"]'),
      ])
      assert.equal(d.suggestedFilename(), output.name)
      assert.equal(fs.readFileSync(await d.path(), 'utf8'), output.content)
      if (a.id === 'B03-01') await d.saveAs(prefix + 'rendering.html')
      if(g.archive){
       assert.deepEqual(Buffer.from(await p.evaluate(async url=>[...new Uint8Array(await (await fetch(url)).arrayBuffer())],'/'+g.archive)),fs.readFileSync('curriculum/kits/'+g.archive))
      }
      // Keep sequential downloads under the browser's burst limit. Every kit
      // above is fetched and compared even when the link is shared by guides.
      if (g.archive && ['WF-M40'].includes(g.id)) {
        const [zip] = await Promise.all([
          p.waitForEvent('download'),
          p.click('a[href="/' + g.archive + '"]'),
        ])
        assert.deepEqual(
          fs.readFileSync(await zip.path()),
          fs.readFileSync('curriculum/kits/' + g.archive),
        )
      }
      await p.fill('#question', g.prompt)
      await p.click('#send')
      await p.waitForSelector('#reply-0')
      await p.waitForFunction(
        (s) => document.querySelector('#reply-0')?.textContent.includes(s),
        g.result.slice(0, 34),
      )
      log.push({
        id: g.id,
        example: output.name,
        archive: g.archive,
        viewport,
        reply: (await p.innerText('#reply-0')).slice(0, 200),
      })
      console.log(engine.name(), g.id)
    }
    await p.goto(base + '/identity/before.html')
    assert.equal(await p.title(), 'Home')
    await snap('baseline-share')
    await p.goto(base + '/identity/')
    await p.waitForSelector('#confirmed')
    assert.match(await p.innerText('output'), /shortfall of 7/)
    assert.equal(
      await p.getAttribute('meta[property="og:image"]', 'content'),
      await p.getAttribute('meta[name="twitter:image"]', 'content'),
    )
    assert.equal(
      JSON.parse(await p.textContent('[type="application/ld+json"]'))['@type'],
      'WebApplication',
    )
    await p.fill('#confirmed', '38')
    assert.match(await p.innerText('output'), /exceed the plan by 2/)
    await snap('shared-site')
    await p.fill('#confirmed', '')
    assert.match(await p.innerText('output'), /whole numbers/)
    await p.click('button')
    assert.match(await p.innerText('output'), /shortfall of 7/)
    await p.goto(base + '/desk.html')
    assert.equal(await p.locator('article').count(), 6)
    await snap('documents')
    await p.goto(pathToFileURL(prefix + 'rendering.html').href)
    const summary = () => p.innerText('#summary')
    const before = await summary()
    await p.click('#plus')
    assert.equal(await p.inputValue('#count'), '13')
    await p.check('#hold')
    await p.fill('#count', '20')
    const after = await summary()
    assert.notEqual(after, before)
    assert.match(after, /\b2\b/)
    await snap('capacity-canvas')
    await p.click('#gpu')
    const gpu = await p.innerText('#engine')
    console.log(before, after, gpu)
    log.push({ before, after, gpu })
    await p.click('#reset')
    assert.equal(await summary(), before)
    assert.deepEqual(errors, [])
  } finally {
    fs.writeFileSync(
      prefix + 'guides.json',
      JSON.stringify({ log, errors }, null, 2),
    )
    await b.close()
  }
}
