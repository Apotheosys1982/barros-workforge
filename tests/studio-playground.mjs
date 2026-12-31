// Functional test of the route, real companion scripts and return channel.
// Staged runs resolve only allowlisted files locally. Network runs use review.
import { chromium, webkit } from 'playwright'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import registry from '../playground/registry.json' with { type: 'json' }
import approvedSites from '../verification/review-011a.json' with { type: 'json' }

const local = process.env.WF_URL === 'http://127.0.0.1:5840'
const sites = local
  ? [
      { scope: 'host', url: process.env.WF_URL },
      ...registry.map((app) => ({
        scope: app.id,
        url: 'http://127.0.0.1:' + (app.port + 1000),
      })),
    ]
  : approvedSites
const staged = !process.env.WF_URL
const root = sites[0].url
if (!staged) assert.equal(new URL(process.env.WF_URL).origin, root)
for (const engine of [chromium, webkit]) {
  const phone = engine === webkit
  const browser = await engine.launch(phone ? {} : { channel: 'chrome' })
  try {
    const page = await browser.newPage({
      serviceWorkers: 'block',
      viewport: phone
        ? { width: 390, height: 844 }
        : { width: 1300, height: 800 },
      hasTouch: phone,
      isMobile: phone,
      reducedMotion: 'reduce',
    })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.route('**/*', async (route) => {
      const u = new URL(route.request().url())
      const target = sites.find((s) => s.url === u.origin)
      if (!target) return route.abort()
      if (!staged) return route.continue()
      const path =
        u.pathname.slice(1) + (u.pathname.endsWith('/') ? 'index.html' : '')
      const file = join('evidence/preview', target.scope, path)
      if (!Object.hasOwn(target.sha256, path) || !existsSync(file))
        return route.abort()
      await route.fulfill({ path: file })
    })
    page.setDefaultTimeout(16000)
    await page.goto(root + '/#module/WF-M04')
    await page.waitForSelector('[data-reader="WF-M04"]')
    assert.equal(await page.isVisible('#question'), false)
    await page.click('#reader-launch')
    await page.waitForSelector('#reader-chat[open] #question')
    await page.click('#reader-close')
    await page.locator('#reader-chat[open]').waitFor({ state: 'detached' })
    for (const id of ['fieldnote', 'claims', 'realty', 'lex']) {
      await page.goto(root + '/#playground')
      await page.locator('.labrow[href="#play-' + id + '"]').click()
      await page.waitForSelector('#shareLab:enabled')
      const f = page
        .frames()
        .find((f) =>
          f.url().startsWith(sites.find((s) => s.scope === id).url + '/#'),
        )
      assert.ok(f, id)
      const title = await f.title()
      assert.ok((await f.innerText('body')).trim().length > 20, id)
      await page.click('#shareLab')
      await page.waitForFunction(() =>
        document
          .querySelector('#judgment')
          ?.textContent.startsWith('Shared observation'),
      )
      console.log(
        JSON.stringify({
          staged,
          engine: engine.name(),
          id,
          title,
          status: await page.innerText('#judgment'),
        }),
      )
      const old = f.url()
      await page.click('#resetLab')
      await page.waitForSelector('#shareLab:enabled')
      assert.notEqual(page.frames()[1].url(), old)
      assert.equal(await page.innerText('#judgment'), '')
      assert.deepEqual(errors, [])
    }
  } finally {
    await browser.close()
  }
}
