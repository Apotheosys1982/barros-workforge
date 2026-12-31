import { chromium, webkit } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { parse } from 'yaml'
import { findArticle } from '../src/books.js'
const folder = path.resolve(process.env.WF_EVIDENCE || 'evidence/writing')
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
        : { width: 1300, height: 870 },
      isMobile: phone,
      hasTouch: phone,
      reducedMotion: 'reduce',
      serviceWorkers: 'block',
    })
    p.setDefaultTimeout(6000)
    const errors = [],
      times = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('request', (r) => {
      if (
        /gguf|huggingface|webllm|params_shard|wllama/i.test(r.url()) ||
        r.method() !== 'GET'
      )
        errors.push(r.url())
    })
    async function open(route) {
      await p.goto(base + '/#' + route)
      await p.waitForSelector(
        '[data-reader="' + (route === 'drafting' ? 'WF-M02' : route) + '"]',
      )
    }
    async function ask(q, re) {
      const n = await p.locator('.from').count()
      await p.fill('#question', q)
      const t = performance.now()
      await p.click('#send')
      await p.waitForSelector('#reply-' + n)
      times.push(Math.round(performance.now() - t))
      const a = await p.innerText('#reply-' + n)
      console.log(engine.name(), q.slice(0, 38), a.slice(0, 65))
      assert.match(a, re)
      return a
    }
    async function save(sel, file) {
      const [download] = await Promise.all([
        p.waitForEvent('download'),
        p.locator(sel).last().click(),
      ])
      await download.saveAs(prefix + file)
      return fs.readFileSync(prefix + file, 'utf8')
    }
    const snap = (key) => p.screenshot({ path: prefix + key + '.png' })
    await open('B01-01')
    await p.click('#prefs')
    await p.check('#remember')
    await p.click('dialog [data-act=close]')
    const question = 'Show me how to do that right now'
    const first = await ask(question, /Authored result/)
    assert.ok(
      first.includes(findArticle('B01-01').workedExample.fullCopyReadyPrompt),
    )
    await open('B04-01')
    await ask(question, /2,250/)
    const proof = JSON.parse(await save('[data-trace]', 'order-proof.json'))
    assert.equal(proof.source, 'B04-01')
    assert.equal(proof.trace.invocations, 0)
    assert.equal(proof.trace.hash.length, 64)
    assert.match(proof.content, /Order discrepancies/)
    await open('B01-01')
    assert.equal(await p.innerText('#reply-0'), first)
    await open('drafting')
    await snap('writing')
    await p.click('[data-compose="4"]')
    await p.click('#send')
    await p.waitForSelector('#reply-0')
    assert.match(await p.innerText('#reply-0'), /5 resolved \[S2\]/)
    await ask('S2 corrected to 4', /1 unexplained/)
    await snap('report')
    await ask('S2 corrected to 4.75', /existing record/)
    await ask('Draft a work order for this report', /DRAFT/)
    const body = parse(await save('[data-file]', 'order.yaml'))
    assert.match(JSON.stringify(body), /S2 corrected to 4/)
    assert.doesNotMatch(JSON.stringify(body), /4\.75/)
    const trace = JSON.parse(await save('[data-trace]', 'plan.json'))
    assert.ok(trace.trace.plan.some((n) => n.id === 'compile'))
    await p.click('#prefs')
    const saved = JSON.parse(await save('#archive', 'chat.json'))
    await p.click('dialog [data-act=close]')
    await p.reload()
    await p.waitForSelector('#reply-3')
    await p.click('#fresh')
    assert.equal(await p.locator('.me').count(), 0)
    await ask(
      'Write a message to volunteers. The Tuesday meeting moved to Sunday. No reply needed.',
      /Sunday/,
    )
    await ask('Make it more formal', /Dear volunteers/)
    await p.click('#prefs')
    await p.click('[data-history="0"]')
    assert.match(await p.innerText('#reply-1'), /1 unexplained/)
    await p.click('#prefs')
    await p.click('#erase')
    await p.click('#prefs')
    saved.body.current.turns[1].text = 'Changed source'
    await p.setInputFiles('#load-chat', {
      name: 'broken.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(saved)),
    })
    await p.waitForFunction(() =>
      document.querySelector('#chat-note')?.innerText.includes('invalid file'),
    )
    await p.setInputFiles('#load-chat', prefix + 'chat.json')
    await p.waitForSelector('#reply-3')
    assert.match(await p.innerText('#reply-1'), /1 unexplained/)
    await p.click('#fresh')
    await ask(
      'We have 52 chairs planned and 37 confirmed. Draft a note.',
      /15 chairs/,
    )
    await ask(
      'What is our win rate for 11 wins, 9 losses and 20 pending?',
      /55.00%[\s\S]*27.50%/,
    )
    await ask('Return to chairs, revise confirmed=43', /9 chairs/)
    await ask('Change it to 49', /3 chairs/)
    await ask(
      'Compare assessments\nA: Start with 27 locations.\nB: Hold for evidence. Only 21 locations confirmed.',
      /Figures differ/,
    )
    await ask('Send the note and approve this change.', /no authority/)
    await p.fill('#question', 'Keep my current draft')
    for (const width of [320, 360, 390, 650, 768, 1024, 1081, 1440]) {
      await p.setViewportSize({ width, height: 800 })
      assert.ok(
        await p.evaluate(
          () =>
            document.documentElement.scrollWidth <= innerWidth + 1 &&
            document.querySelector('#send').getBoundingClientRect().right <=
              innerWidth + 1 &&
            document.querySelector('#question').value ===
              'Keep my current draft',
        ),
        String(width),
      )
    }
    await p.setViewportSize(
      phone ? { width: 390, height: 844 } : { width: 1300, height: 870 },
    )
    await p.click('#fresh')
    await p.emulateMedia({ reducedMotion: 'no-preference' })
    await p.fill('#question', 'Show me how to do that right now')
    await p.evaluate(() => {
      window.dots = false
      new MutationObserver((records) => {
        for (const r of records)
          for (const n of r.addedNodes)
            if (
              n.nodeType === 1 &&
              n.matches('.thinking') &&
              n.querySelectorAll('i').length === 3
            )
              window.dots = true
      }).observe(document.querySelector('#conversation'), {
        childList: true,
        subtree: true,
      })
    })
    await p.click('#send')
    await p.waitForSelector('.busy [aria-busy=true],.busy[aria-busy=true]')
    const n = await p.locator('.busy').innerText()
    await p.waitForTimeout(160)
    assert.ok((await p.locator('.busy').innerText()).length > n.length)
    assert.ok(await p.evaluate(() => window.dots))
    await p.click('#cancel')
    await p.waitForSelector('#reply-0')
    assert.equal(await p.locator('.busy').count(), 0)
    await snap('guide')
    await p.click('#ai')
    await p.waitForSelector('#available h3')
    const inventory = await p.innerText('#available')
    console.log('Model control state', inventory.slice(0, 160))
    if (inventory.includes('Storage unavailable'))
      assert.equal(await p.locator('[data-model=download]').count(), 0)
    await snap('models')
    console.log(
      'Timings in ms from Send click call to visible guide response, including browser automation',
      times,
    )
    assert.equal(p.context().pages().length, 1)
    assert.deepEqual(errors, [])
  } finally {
    await b.close()
  }
}
