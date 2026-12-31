// Public, fictional regression examples. Browser guide mode only. Exercise
// controls and downloaded bytes without reading or patching application state.
import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
const root = new URL('/', process.env.WF_URL || 'http://127.0.0.1:5840')
const folder = process.env.WF_EVIDENCE || 'evidence/intent-continuity'
await mkdir(folder, { recursive: true })
for (const engine of [chromium, webkit]) {
  const mobile = engine === webkit
  const browser = await engine.launch(mobile ? {} : { channel: 'chrome' })
  const destination = (name) =>
    join(folder, 'intent-' + engine.name() + '-' + name)
  const report = {
    site: root.href,
    browser: browser.version(),
    device: mobile ? 'WebKit mobile emulation' : 'Chrome desktop',
    mode: 'built-in guide',
    turns: [],
    errors: [],
  }
  try {
    const p = await browser.newPage({
      viewport: mobile
        ? { width: 390, height: 844 }
        : { width: 1350, height: 900 },
      isMobile: mobile,
      hasTouch: mobile,
      serviceWorkers: 'block',
      reducedMotion: 'reduce',
    })
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => report.errors.push(e.message))
    await p.route('**/*', (route) => {
      const req = route.request()
      if (req.method() === 'GET' && new URL(req.url()).origin === root.origin)
        return route.continue()
      report.errors.push(
        'Unexpected ' + req.method() + ' request outside static site',
      )
      return route.abort()
    })
    async function visit(route) {
      await p.goto(new URL('#' + route, root).href)
    }
    async function download(selector) {
      const [file] = await Promise.all([
        p.waitForEvent('download'),
        p.click(selector),
      ])
      return readFile(await file.path(), 'utf8')
    }
    async function ask(question, label) {
      const i = await p.locator('#conversation .me').count()
      await p.fill('#question', question)
      await p.click('#send')
      await p.waitForSelector('#reply-' + i)
      await p.waitForSelector('#cancel', { state: 'hidden' })
      const text = await p.innerText('#reply-' + i)
      report.turns.push({ route: new URL(p.url()).hash, question, text })
      await p.screenshot({ path: destination(label + '.png') })
      return text
    }
    await visit('macro')
    const original = await p.inputValue('#inputs [name=phrase]')
    assert.ok(original.length >= 1100)
    await p.click('[data-studio=savePhrase]')
    await visit('module/WF-M04')
    await p.click('#reader-launch')
    const first = await ask(
      'I run a bicycle shop. I need a reusable PascalCase macro for comparing invoices and delivery receipts, flagging discrepancies, and never sending anything without approval. I use Android with Samsung Keyboard. Give me the exact macro phrase and a separate shortcut.',
      'pair',
    )
    const phrase = await download('[data-save-macro="0"]')
    const revised = await ask(
      'Correction: these are paired transaction records, not options to compare. Flag missing delivery receipts, duplicate invoice numbers, and quantity discrepancies. Keep Samsung Keyboard and change nothing else. Provide the actual revised macro, not just a request to another AI.',
      'pair-revised',
    )
    const changed = await download('[data-save-macro="1"]')
    for (const [answer, macro] of [
      [first, phrase],
      [revised, changed],
    ]) {
      assert.ok(answer.includes(macro))
      assert.match(answer, /Samsung Keyboard/)
      assert.match(answer, /@@\w+/)
      assert.match(macro, /invoices.*receipts/i)
      assert.match(macro, /matching|align/i)
      assert.match(macro, /NeverSendWithoutApproval/)
      assert.doesNotMatch(macro, /alternatives|tradeoffs|choice/i)
    }
    assert.notEqual(phrase, changed)
    assert.match(changed, /missingDeliveryReceipts/i)
    assert.match(changed, /duplicateInvoiceNumbers/i)
    assert.match(changed, /quantityDiscrepancies/i)
    await writeFile(destination('revised-macro.txt'), changed)
    await visit('coordinator')
    await p.waitForSelector('#question')
    const comparison = await ask(
      'I’m on iPhone. I run a water treatment service business and need a weekly review of overdue service. Compare a spreadsheet, standalone offline HTML, and an online dashboard. Give me a reusable macro. Nothing should be sent.',
      'comparison',
    )
    assert.match(comparison, /iphone/i)
    assert.match(comparison, /@@\w+/)
    const corrected = await ask(
      'I’m actually on Android, keyboard unknown. Keep all three options, default to standalone offline HTML and preserve my saved macro unchanged.',
      'correction',
    )
    assert.match(corrected, /default.*standalone offline HTML/i)
    await ask('Prepare a work order.', 'order')
    const order = await download('[data-file="2"]')
    await writeFile(destination('order.txt'), order)
    for (const view of [comparison, corrected, order]) {
      assert.match(view, /weekly review of overdue service/i)
      assert.match(view, /water treatment service/i)
      assert.match(view, /spreadsheet/i)
      assert.match(view, /standalone offline HTML/i)
      assert.match(view, /online dashboard/i)
      assert.match(view, /nothing (?:should be|has been) sent|do not send/i)
    }
    for (const view of [corrected, order]) {
      assert.match(view, /Android/i)
      assert.match(view, /keyboard unknown/i)
      assert.match(view, /saved macro unchanged/i)
      assert.doesNotMatch(
        view,
        /iphone|\bios\b|Samsung Keyboard|Gboard|SwiftKey/i,
      )
    }
    assert.match(order, /selected approach.*standalone offline HTML/i)
    await visit('vault')
    const backup = JSON.parse(await download('[data-studio=backup]'))
    assert.equal(backup.items.length, 1)
    assert.equal(JSON.parse(backup.items[0].body).phrase, original)
    report.preservedPhraseLength = original.length
    assert.deepEqual(report.errors, [])
    report.result = 'Functional checks passed'
    console.log(engine.name(), report.result)
  } catch (e) {
    report.result = 'Failed'
    report.failure = e.message
    throw e
  } finally {
    await writeFile(
      destination('observations.json'),
      JSON.stringify(report, null, 2),
    )
    await browser.close()
  }
}
