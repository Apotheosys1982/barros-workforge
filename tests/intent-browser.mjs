import { chromium } from 'playwright'
import { parse } from 'yaml'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const base = process.env.WF_URL || 'http://127.0.0.1:4840'
const dir = process.env.WF_EVIDENCE || 'evidence'
const b = await chromium.launch({ channel: 'chrome' })
try {
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
  })
  p.setDefaultTimeout(6200)
  await p.addInitScript({ path: 'node_modules/axe-core/axe.min.js' })
  const errors = [],
    checks = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('request', (r) => {
    if (/gguf|huggingface|params_shard/.test(r.url()) || r.method() !== 'GET')
      errors.push(r.method())
  })
  async function visit(hash) {
    await p.goto(base + '/#' + hash)
    await p.waitForSelector('main h1')
    await p.evaluate(() => document.fonts.ready)
  }
  async function audit(hash) {
    const issues = await p.evaluate(async () =>
      (
        await window.axe.run(document, {
          runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa'] },
        })
      ).violations.map((x) => [x.id, x.nodes.slice(0, 2).map((n) => n.target)]),
    )
    checks.push({ hash, issues })
    if (issues.length) console.log(hash, JSON.stringify(issues).slice(0, 220))
  }
  p.on('dialog', (d) => d.accept())
  for (const id of [
    'B01-01',
    'B04-01',
    'WF-M12',
    'WF-M23',
    'WF-M40',
    'B12-01',
    'B05-01',
    'synthesis',
    'workshop',
    'academy',
    'playground',
    'chat',
    'verification',
  ]) {
    await visit(id)
    for (const theme of ['light', 'dark']) {
      if ((await p.locator('html').getAttribute('data-mode')) !== theme)
        await p.click('#theme')
      await audit(id + '-' + theme)
    }
  }
  fs.writeFileSync(dir + '/accessibility.json', JSON.stringify(checks, null, 2))
  await visit('configuration')
  await p.click('[data-studio=loadExample]')
  const [file] = await Promise.all([
    p.waitForEvent('download'),
    p.click('[data-studio=yaml]'),
  ])
  const contract = parse(fs.readFileSync(await file.path(), 'utf8'))
  assert.match(JSON.stringify(contract), /intake-r2/)
  await visit('verification')
  await p.click('[data-studio=loadExample]')
  await p.click('[data-studio=verify]')
  await p.waitForSelector(
    'main aside:text-matches("Human review pending|held for independent review")',
  )
  await p.fill('[name=receivedSource]', 'old-copy')
  await p.click('[data-studio=verify]')
  await p.waitForSelector('main aside:text-matches("Hold for correction")')
  console.log('Review holds both before acceptance and after a change')
  await visit('synthesis')
  for (let i = 0; i < 9; i++) {
    await p.selectOption('#syn-case', { index: i })
    assert.match(await p.innerText('main'), /Revised decision/)
  }
  await visit('B01-01')
  await p.getByRole('button', { name: 'How it fits', exact: true }).focus()
  await p.keyboard.press('Enter')
  assert.equal(await p.evaluate(() => document.activeElement.id), 'cycle-map')
  await p.screenshot({ path: dir + '/cycle.png' })
  assert.deepEqual(errors, [])
  assert.equal(checks.filter((r) => r.issues.length).length, 0)
} finally {
  await b.close()
}
