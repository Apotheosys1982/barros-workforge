// Test the real public frame without following a link, submitting a form or opening a second tab.
import { chromium, webkit } from 'playwright'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
const records = []
for (const engine of [chromium, webkit]) {
  const mobile = engine === webkit
  const b = await engine.launch(mobile ? {} : { channel: 'chrome' })
  try {
    const p = await b.newPage({
      viewport: { width: mobile ? 390 : 1440, height: 850 },
      isMobile: mobile,
      hasTouch: mobile,
      serviceWorkers: 'block',
    })
    p.setDefaultTimeout(6500)
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('console', (m) => {
      if (
        /violates.*content security policy|refused to (apply|execute)/i.test(
          m.text(),
        )
      )
        errors.push(m.text().slice(0, 90))
    })
    const origin = 'https://barros-workforge.netlify.app'
    if (process.env.BADGE_PREFLIGHT) {
      const header = fs
        .readFileSync('dist/_headers', 'utf8')
        .split('Content-Security-Policy: ')[1]
        .split('\n')[0]
      await p.route(origin + '/', async (route) => {
        const res = await route.fetch()
        await route.fulfill({
          response: res,
          headers: { ...res.headers(), 'content-security-policy': header },
        })
      })
    }
    const res = await p.goto(origin + '/#executive', {
      waitUntil: 'networkidle',
    })
    const policy = res.headers()['content-security-policy']
    assert(!policy.match(/script-src[^;]*'unsafe-inline'/))
    const frame = p.frameLocator('#nl-badge-frame')
    const badge = frame.locator('#nl-badge')
    const js = await frame.locator('script').textContent()
    const pin = 'sha256-' + createHash('sha256').update(js).digest('base64')
    assert(policy.includes("'" + pin + "'"))
    assert.equal(
      await frame.locator('form').getAttribute('action'),
      'https://app.netlify.com/start',
    )
    await badge.click()
    await frame.locator('#nl-card.open').waitFor()
    assert.equal(await badge.getAttribute('aria-expanded'), 'true')
    await frame.locator('#nl-card-close').click()
    await frame.locator('#nl-card').waitFor({ state: 'hidden' })
    assert.equal(await badge.getAttribute('aria-expanded'), 'false')
    await p.evaluate(() =>
      window.scrollTo(0, document.documentElement.scrollHeight),
    )
    await p.waitForTimeout(300)
    const space = await p.evaluate(
      () =>
        innerHeight -
        Math.max(
          ...[...document.querySelectorAll('footer a,footer button')].map(
            (el) => el.getBoundingClientRect().bottom,
          ),
        ),
    )
    if (!process.env.BADGE_PREFLIGHT) assert(space >= 68, space)
    await p.screenshot({ path: 'evidence/badge-' + engine.name() + '.png' })
    assert.equal(p.context().pages().length, 1)
    assert.deepEqual(errors, [])
    records.push({
      engine: engine.name(),
      version: b.version(),
      pin,
      opened: true,
      closed: true,
      space,
      errors,
    })
    console.log(engine.name(), 'opened and closed', space)
  } finally {
    await b.close()
  }
}
if (!process.env.BADGE_PREFLIGHT)
  fs.writeFileSync(
    'evidence/badge.json',
    JSON.stringify(records, null, 2) + '\n',
  )
