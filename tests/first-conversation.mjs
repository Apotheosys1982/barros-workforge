import { chromium, webkit } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
const base = process.env.WF_URL || 'http://127.0.0.1:4840'
const dir = path.resolve(process.env.WF_EVIDENCE || 'evidence/first')
fs.mkdirSync(dir, { recursive: true })
for (const engine of [webkit, chromium]) {
  const phone = engine === webkit
  const browser = await engine.launch(phone ? {} : { channel: 'chrome' })
  const prefix = path.join(dir, engine.name() + '-')
  try {
    const page = await browser.newPage({
      viewport: phone
        ? { width: 390, height: 778 }
        : { width: 1360, height: 930 },
      isMobile: phone,
      hasTouch: phone,
      reducedMotion: 'reduce',
      colorScheme: phone ? 'dark' : 'light',
      serviceWorkers: 'block',
    })
    page.setDefaultTimeout(9500)
    const errors = []
    page.on('pageerror', (err) => errors.push(err.message))
    page.on('request', (r) => {
      if (
        (!r.url().startsWith(base) && !/^file:|^blob:|^data:/.test(r.url())) ||
        r.method() !== 'GET' ||
        /gguf|\.bin$|huggingface/.test(r.url())
      )
        errors.push(r.method() + ' ' + r.url().slice(0, 100))
    })
    const shot = async (name) => {
      await page.evaluate(() => document.fonts.ready)
      await page.screenshot({ path: prefix + name + '.png' })
    }
    async function ask(q, rx) {
      const n = await page.locator('.from').count()
      await page.fill('#question', q)
      await page.click('#send')
      const text = await page.innerText('#reply-' + n)
      assert.match(text, rx, q + ' => ' + text.slice(0, 160))
      console.log(engine.name(), n, text.slice(0, 78).replaceAll('\n', ' '))
      return text
    }
    async function get(sel, name) {
      const [file] = await Promise.all([
        page.waitForEvent('download'),
        page.locator(sel).last().click(),
      ])
      await file.saveAs(prefix + name)
      return fs.readFileSync(prefix + name, 'utf8')
    }
    // The entry point now offers both personal work and reading.
    await page.goto(base + '/')
    await page.waitForSelector('#intro')
    await page.click('#intro a[href="#B01-01"]')
    await page.waitForSelector('#exact')
    await shot('opening')
    // Interface controls. Neither a specific destination nor a stage count is required.
    assert.ok(await page.locator('h1').first().isVisible())
    assert.ok(await page.locator('.lead-skill').isVisible())
    assert.ok(await page.locator('#worked').isVisible())
    assert.ok((await page.locator('[data-example]').count()) > 1)
    const question = await page.innerText('#exact')
    await page.click('#step-0 [data-example]')
    assert.equal(await page.inputValue('#question'), question)
    // Authored-response replay checks wiring only, not generative ability.
    const first = await ask(question, /\S/)
    assert.equal(first.trim(), (await page.innerText('#worked')).trim())
    await page.click('.return-lesson [data-example]')
    assert.equal(
      await page.inputValue('#question'),
      await page.innerText('#revised'),
    )
    const next = await ask(await page.inputValue('#question'), /\S/)
    assert.notEqual(first, next)
    await page.click('[data-back]')
    assert.equal(await page.evaluate(() => document.activeElement.id), 'step-1')
    // Functional arithmetic fixture, separate from the introductory chapter.
    await page.click('#fresh')
    await ask(
      'Of 12 requests, 9 are closed. Prepare an update for our team.',
      /3 open/,
    )
    await ask(
      'Correction, 10 are closed. Keep the total at 12. Make the update one sentence.',
      /2 open/,
    )
    await ask('What is this lesson trying to teach me?', /conversation/i)
    await ask(
      'Our club has 26 tickets and 15 are closed. Can I have the report file?',
      /11 open/,
    )
    await shot('reply')
    const trace = JSON.parse(await get('[data-trace]', 'trace.json'))
    assert.equal(trace.trace.invocations, 0)
    assert.ok(trace.trace.plan.some((n) => n.id === 'conversation'))
    assert.deepEqual(trace.effects, [])
    await ask('Actually, 28 are closed.', /check/i)
    await ask('Email everyone the report now', /no authority|cannot send/i)
    await page
      .locator('[data-read=friday]')
      .evaluate((el) => el.scrollIntoView())
    await shot('make')
    await get('[data-read="friday"]', 'report.html')
    const brief = await get('[data-read="portable"]', 'portable.txt')
    assert.ok(brief.trim().length > 0)
    assert.match(brief, /no|do not/i)
    await page.goto(pathToFileURL(prefix + 'report.html').href)
    assert.match(await page.innerText('#draft'), /3 open/)
    await page.fill('#closed', '12')
    assert.match(await page.innerText('#draft'), /0 open.*\n.*No assignments/)
    for (const bad of ['13', '-1', '3.5', '']) {
      await page.fill('#closed', bad)
      assert.equal(await page.isDisabled('#save'), true)
    }
    await page.fill('#total', '41')
    await page.fill('#closed', '6')
    assert.match(await get('#save', 'status.txt'), /35 open/)
    assert.ok(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth + 1 &&
          document.querySelector('#closed').getBoundingClientRect().right <=
            innerWidth,
      ),
    )
    await shot('file')
    await page.click('#reset')
    assert.match(await page.innerText('#draft'), /3 open/)
    for (const id of [
      'WF-M03',
      'WF-M12',
      'B04-01',
      'WF-M09',
      'WF-M20',
      'B05-01',
    ]) {
      await page.goto(base + '/#' + id)
      await page.waitForSelector('[data-reader="' + id + '"]')
      await shot(id)
      const purpose = await ask('What does this chapter teach me?', /\w+/)
      assert.doesNotMatch(purpose, /cannot verify/i)
      if (id === 'B04-01') await ask('Row B billed 12. What changed?', /70\.00/)
      if (id === 'B05-01')
        await ask('Who signed? “Signed by Lila Hart.”', /Lila Hart/)
    }
    await page.goto(base + '/#B01-01')
    await page.waitForSelector('[data-reader="B01-01"]')
    await ask('How do I work with AI?', /follow up/i)
    const inquiry = await ask(
      'I need a system to plan a weekly tutoring group. Ask me a couple of questions before suggesting a solution.',
      /\?/,
    )
    assert.equal(inquiry.match(/\?/g)?.length, 2)
    await ask(
      'The tutors meet Wednesday at noon. We still need a room.',
      /unassigned|unconfirmed|room/i,
    )
    const plan = await get('[data-file]', 'tutoring.txt')
    assert.match(
      plan,
      /tutoring group[\s\S]*Wednesday at noon[\s\S]*Do not send/,
    )
    assert.doesNotMatch(plan, /closed|Friday/i)
    await shot('tutoring')
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
}
