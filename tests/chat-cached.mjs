import { chromium } from 'playwright'
import { resolve } from 'node:path'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const root = 'http://127.0.0.1:4191'
const profile = resolve('../workforge-owners/qualification-profile')
assert(fs.existsSync(profile + '/Default/Service Worker/CacheStorage'))
const c = await chromium.launchPersistentContext(profile, {
  channel: 'chrome',
  serviceWorkers: 'block',
  args: [
    '--enable-unsafe-webgpu',
    '--no-first-run',
    '--disable-session-crashed-bubble',
  ],
})
const report = { network: [] }
try {
  assert.equal(c.pages().length, 1)
  const p = c.pages()[0]
  await c.route(/^https?:/, (r) => {
    const u = new URL(r.request().url())
    if (u.origin !== root) {
      report.network.push(u.origin)
      return r.abort()
    }
    const file = resolve(
      'dist',
      '.' + (u.pathname === '/' ? '/index.html' : u.pathname),
    )
    if (!file.startsWith(resolve('dist') + '/') || !fs.existsSync(file))
      return r.abort()
    return r.fulfill({ path: file })
  })
  await p.goto(root + '/#chat')
  await p.click('#setup')
  await p.locator('#available h3').first().waitFor({ timeout: 5000 })
  console.log(await p.innerText('#available'))
  const btn = p.locator('[data-model=cache][data-profile=gpu]')
  assert.equal(await btn.count(), 1)
  const t = performance.now()
  await btn.click()
  await p.waitForFunction(
    () => document.querySelector('#model-status').textContent === 'Ready',
    null,
    { timeout: 90000 },
  )
  report.readyMs = Math.round(performance.now() - t)
  await p.keyboard.press('Escape')
  await p.check('#localOption input')
  const start = performance.now()
  await p.fill('#mentor textarea', 'Explain prompting with a short example.')
  await p.evaluate(() => {
    const phases = new Set(),
      sizes = new Set()
    window.inspectTurn = setInterval(() => {
      const dots = document.querySelector('.thinking')
      if (dots?.children.length === 3) phases.add(dots.dataset.lit)
      const length = document.querySelector('#streamText')?.innerText.length
      if (!dots && length) sizes.add(length)
    }, 35)
    window.readTurn = () => ({
      phases: [...phases],
      partialLengths: [...sizes],
    })
  })
  await p.click('#send')
  await p.waitForSelector('.thinking')
  await p.screenshot({ path: 'evidence/playground/waiting.png' })
  await p.waitForSelector('#send[aria-label="Show full answer"]', {
    timeout: 90000,
  })
  report.validatedMs = Math.round(performance.now() - start)
  await p.waitForSelector('.generated', { timeout: 90000 })
  Object.assign(
    report,
    await p.evaluate(() => {
      clearInterval(window.inspectTurn)
      return window.readTurn()
    }),
  )
  assert.equal(report.phases.length, 3)
  assert(report.partialLengths.length > 3)
  report.visibleMs = Math.round(performance.now() - start)
  report.response = await p.innerText('.generated')
  assert.doesNotMatch(report.response, /No usable/)
  await p.check('#localOption input')
  await p.fill('#mentor textarea', 'Show an example')
  await p.click('#send')
  await p.waitForSelector('.thinking')
  await p.click('#send[aria-label="Stop response"]')
  await p.waitForSelector('#send[aria-label="Send message"]')
  assert.equal(await p.locator('#history .user').count(), 1)
  await p.click('#setup')
  assert.deepEqual(report.network, [])
  report.unloaded = await p.innerText('#model-status')
  console.log(report)
} finally {
  fs.writeFileSync(
    'evidence/playground/model.json',
    JSON.stringify(report, null, 2),
  )
  await c.close()
}
