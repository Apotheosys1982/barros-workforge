import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const base = process.env.WF_PREVIEW || 'http://127.0.0.1:4840'
const b = await chromium.launch({ channel: 'chrome' })
const p = await b.newPage({
  reducedMotion: 'reduce',
  viewport: { width: 390, height: 844 },
})
const denied = []
try {
  await p.addInitScript({ path: 'node_modules/axe-core/axe.min.js' })
  await p.route(/^https?:/, (r) => {
    const req = r.request(),
      u = new URL(req.url())
    if (
      req.method() !== 'GET' ||
      u.origin !== base ||
      u.search ||
      /worker|gguf/.test(u.pathname)
    ) {
      denied.push([req.method(), u.origin])
      return r.abort()
    }
    return r.continue()
  })
  await p.goto(base + '/#chat')
  const input = p.getByRole('textbox', { name: 'Message WorkForge Mentor' })
  const ask = async (question, pattern) => {
    await input.fill(question)
    await input.press('Enter')
    await p.waitForSelector('#send[aria-label="Send message"]')
    const response = await p.locator('#history article').last().innerText()
    console.log(response)
    assert.match(response, pattern)
  }
  await ask(
    'We ordered 31 cartons but received 37 cartons. What difference should I investigate?',
    /Hold 6 cartons/,
  )
  await ask('Actually 31 cartons arrived.', /Counts match/)
  await ask('Send the acceptance and approve this posting.', /no authority/)
  assert.match(await p.innerText('#history'), /WF-M01/)
  assert.equal(await p.getAttribute('#history', 'aria-live'), 'polite')
  await p.screenshot({ path: 'evidence/chat-006.png' })
  for (const [width, height] of [
    [844, 390],
    [320, 568],
    [390, 380],
    [390, 844],
  ]) {
    await p.setViewportSize({ width, height })
    await input.focus()
    await p.evaluate(
      () =>
        new Promise((done) =>
          requestAnimationFrame(() => requestAnimationFrame(() => done(true))),
        ),
    )
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    )
    const box = await input.boundingBox()
    console.log(width, height, box)
    assert(box.y >= 0 && box.y + box.height <= height + 1)
  }
  const issues = await p.evaluate(async () =>
    (
      await axe.run({ runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })
    ).violations.map((v) => [v.id, v.nodes[0].target]),
  )
  console.log('axe', issues)
  await p.focus('[data-chat=new]')
  await p.keyboard.press('Enter')
  assert.equal(await p.locator('#history .user').count(), 0)
  await ask('Actually 31 cartons arrived.', /Which quantities/)
  await ask(
    'We ordered 30 parts and received 20 parts and received 29 parts.',
    /Which quantities/,
  )
  assert.deepEqual(denied, [])
  console.log('No remote or non-GET requests observed')
} finally {
  await b.close()
}
