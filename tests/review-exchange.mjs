// Reviewer-controlled inputs on stdin. Outputs are observations. No answer key.
// Example invocation and safeguards are in docs/REVIEW-011.md.
import { chromium, webkit } from 'playwright'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
const origin = process.env.WF_URL || 'http://127.0.0.1:4840'
assert.ok(
  [
    'http://127.0.0.1:4840',
    'https://review011s--barros-workforge.netlify.app',
    'https://review011a--barros-workforge.netlify.app',
  ].includes(origin),
)
const phone = process.env.WF_PHONE === '1'
const browser = await (phone ? webkit : chromium).launch(
  phone ? {} : { channel: 'chrome' },
)
try {
  for (const { route, questions } of JSON.parse(readFileSync(0, 'utf8'))) {
    assert.ok(/^(chat|B\d\d-\d\d|WF-M\d\d)$/.test(route))
    const p = await browser.newPage({
      reducedMotion: 'reduce',
      viewport: phone
        ? { width: 390, height: 820 }
        : { width: 1280, height: 850 },
      isMobile: phone,
      serviceWorkers: 'block',
    })
    p.setDefaultTimeout(14000)
    const outside = []
    await p.context().route('**/*', (r) => {
      if (
        new URL(r.request().url()).origin === origin &&
        r.request().method() === 'GET'
      )
        return r.continue()
      outside.push(r.request().method())
      return r.abort()
    })
    await p.goto(origin + '/#' + route)
    await p.waitForSelector(
      route === 'chat' ? '#intro' : '[data-reader="' + route + '"]',
    )
    const turns = []
    for (const q of questions) {
      assert.ok(typeof q === 'string' && q.trim() && q.length <= 2000)
      await p.fill('#question', q)
      await p.click('#send')
      const result = p.locator('#reply-' + turns.length)
      const text = await result.innerText()
      const section = result.locator('..')
      const row = {
        q,
        text,
        source: await section.locator('small').first().innerText(),
      }
      if (await section.locator('[data-file]').count()) {
        const [file] = await Promise.all([
          p.waitForEvent('download'),
          section.locator('[data-file]').click(),
        ])
        const data = readFileSync(await file.path())
        row.file = {
          name: file.suggestedFilename(),
          sha256: createHash('sha256').update(data).digest('hex'),
          bytes: data.length,
          content: data.toString(),
        }
      }
      turns.push(row)
    }
    console.log(
      JSON.stringify({ route, phone, turns, blockedRequests: outside }),
    )
    await p.close()
  }
} finally {
  await browser.close()
}
