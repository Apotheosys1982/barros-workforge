// Functional browser checks only. All prompts here are disclosed.
import { chromium, webkit } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const base = process.env.WF_URL || 'http://127.0.0.1:4840'
const dir = process.env.WF_EVIDENCE || 'evidence/first'
fs.mkdirSync(dir, { recursive: true })
for (const engine of [webkit, chromium]) {
  const phone = engine === webkit
  const b = await engine.launch(phone ? {} : { channel: 'chrome' })
  try {
    const p = await b.newPage({
      isMobile: phone,
      hasTouch: phone,
      viewport: phone
        ? { width: 390, height: 800 }
        : { width: 1350, height: 884 },
      reducedMotion: 'reduce',
    })
    const failures = []
    p.setDefaultTimeout(10500)
    p.on('pageerror', (e) => failures.push(e.message))
    p.on('request', (r) => {
      if (r.method() !== 'GET' || /gguf|huggingface|params_shard/.test(r.url()))
        failures.push(r.method())
    })
    const shot = async (n) =>
      p.screenshot({ path: dir + '/' + engine.name() + '-' + n + '.png' })
    const ask = async (q) => {
      const i = await p.locator('.from').count()
      await p.fill('#question', q)
      await p.click('#send')
      return p.innerText('#reply-' + i)
    }
    await p.goto(base + '/#B01-01')
    await p.waitForSelector('#worked')
    await p.evaluate(() => document.fonts.ready)
    if (phone) await p.click('#theme')
    await shot('begin')
    const draft = 'Can we talk about a rough idea?'
    await p.fill('#question', draft)
    await p.locator('#question').press(phone ? 'Enter' : 'Shift+Enter')
    assert.equal(await p.inputValue('#question'), draft + '\n')
    const sizes = []
    for (const width of [320, 360, 390, 650, 768, 1024, 1081, 1440]) {
      await p.setViewportSize({ width, height: 760 })
      const size = await p.evaluate(() => {
        const r = document.querySelector('#scroll')
        const rect = (s) => document.querySelector(s).getBoundingClientRect()
        return {
          width: innerWidth,
          overflow: Math.max(
            r.scrollWidth - r.clientWidth,
            document.documentElement.scrollWidth - innerWidth,
          ),
          overlap: rect('#scroll').bottom - rect('#dock').top,
          send: rect('#send').right,
          height: rect('#dock').height,
        }
      })
      assert.ok(
        size.overflow <= 1 && size.overlap <= 1 && size.send <= size.width + 1,
        JSON.stringify(size),
      )
      sizes.push(size)
      assert.equal(await p.inputValue('#question'), draft + '\n')
    }
    await p.setViewportSize(
      phone ? { width: 390, height: 800 } : { width: 1350, height: 884 },
    )
    await p.locator('#step-1').evaluate((e) => e.scrollIntoView())
    const pos = () => p.locator('#scroll').evaluate((e) => e.scrollTop)
    const start = await pos()
    await p.click('#focus-chat')
    assert.ok(await p.isHidden('main'))
    assert.equal(await p.inputValue('#question'), draft + '\n')
    await shot('context')
    const q =
      'I lead a community repair night. People bring unfinished projects. Ask one question before you suggest anything.'
    const answer = await ask(q)
    assert.equal((answer.match(/\?/g) || []).length, 1)
    const q2 =
      'Volunteers work in pairs. Do not use phones. Give me two different approaches.'
    const options = await ask(q2)
    assert.ok(options.includes('pairs') && options.includes('phones'), options)
    await ask('I choose a paper log instead.')
    const rev = await ask('Change paper log to chalkboard.')
    assert.match(rev, /chalkboard/i)
    await shot('choice')
    await p.click('[data-transfer="1"]')
    const text = await p.inputValue('#thread-transfer')
    assert.ok(
      text.includes(q) && text.includes(q2) && !text.includes('chalkboard'),
    )
    const edited = text.replace('repair night', 'sewing circle')
    await p.fill('#thread-transfer', edited)
    const [file] = await Promise.all([
      p.waitForEvent('download'),
      p.click('#save-transfer'),
    ])
    assert.equal(fs.readFileSync(await file.path(), 'utf8'), edited)
    await p.click('[data-act=close]')
    await p.click('#focus-chat')
    assert.ok(await p.isVisible('main'))
    assert.ok(Math.abs((await pos()) - start) < 4)
    await p.fill('#question', 'Chapter draft stays here')
    await p.goto(base + '/#chat')
    await p.waitForSelector('#intro')
    assert.equal(await p.inputValue('#question'), '')
    assert.equal(await p.locator('.from').count(), 0)
    await shot('chat')
    await ask('What is context engineering?')
    await p.click('#fresh')
    assert.equal(await p.locator('.from').count(), 0)
    await p.click('#prefs')
    await p.click('[data-history="0"]')
    assert.match(await p.innerText('#conversation'), /context/i)
    assert.doesNotMatch(await p.innerText('#conversation'), /repair night/)
    await p.goto(base + '/#B01-01')
    await p.waitForSelector('#worked')
    assert.equal(await p.inputValue('#question'), 'Chapter draft stays here')
    assert.match(await p.innerText('#reply-3'), /chalkboard/i)
    assert.deepEqual(failures, [])
    console.log(
      JSON.stringify({
        engine: engine.name(),
        version: b.version(),
        sizes,
        answer,
        options,
        rev,
        observed:
          'keyboard newline, dry transfer with excluded future turn, edited file readback, position return, separate histories, new chat and restoration',
      }),
    )
  } finally {
    await b.close()
  }
}
