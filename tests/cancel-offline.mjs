// Intercept every network request in a disposable profile. No model bytes.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { profiles } from '../src/intelligence.js'
const b = await chromium.launch({ channel: 'chrome' })
const page = await b.newPage({ serviceWorkers: 'block' })
const origin = 'http://127.0.0.1:4840'
const attempts = []
try {
  let grant = false,
    release
  const barrier = new Promise((done) => (release = done))
  await page.context().route('**/*', async (route) => {
    const req = route.request(),
      url = new URL(req.url())
    if (url.origin === origin && req.method() === 'GET') return route.continue()
    attempts.push({
      approved: grant,
      pinned: req.url() === profiles.cpu.url,
      method: req.method(),
    })
    if (attempts.length === 1) await barrier
    await route.abort('internetdisconnected').catch(() => {})
  })
  page.setDefaultTimeout(12000)
  await page.goto(origin + '/#chat')
  await page.click('#setup')
  const download = page.locator('[data-model=download][data-profile=cpu]')
  await download.waitFor()
  assert.deepEqual(attempts, [])
  grant = true
  const start = page.waitForRequest(profiles.cpu.url)
  await download.click()
  await start
  await page.click('[data-act=stop]')
  release()
  await page.waitForFunction(
    () => document.querySelector('#model-status').textContent === 'Off',
  )
  grant = false
  await page.reload()
  await page.click('#setup')
  await download.waitFor()
  assert.equal(attempts.length, 1)
  grant = true
  await download.click()
  await page.waitForFunction(
    () =>
      !/^(Off|Checking|Acquiring|Loading|Verifying)/.test(
        document.querySelector('#model-status').textContent,
      ),
  )
  console.log('Denied transport', await page.innerText('#model-status'))
  grant = false
  await page.keyboard.press('Escape')
  await page.fill('#mentor textarea', 'Show an example')
  await page.click('#send')
  await page
    .getByText(/Synthetic example/)
    .first()
    .waitFor()
  console.log('Intercepted attempts', attempts)
  assert(
    attempts.length >= 2 &&
      attempts.every((a) => a.approved && a.pinned && a.method === 'GET'),
  )
  console.log(
    'Cancel before first byte, reload without retry, explicit retry denied and guide fallback passed',
  )
} finally {
  await b.close()
}
