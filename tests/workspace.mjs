// Rendering fidelity and interface controls only. No instructional verdict.
import { chromium, webkit } from 'playwright'
import assert from 'node:assert/strict'
import { articles } from '../src/books.js'
const url = process.env.WF_URL || 'http://127.0.0.1:4840'
for (const engine of [chromium, webkit]) {
  const phone = engine === webkit,
    b = await engine.launch(phone ? {} : { channel: 'chrome' })
  try {
    const page = await b.newPage({
      viewport: phone
        ? { width: 390, height: 844 }
        : { width: 1300, height: 840 },
      isMobile: phone,
      reducedMotion: 'reduce',
    })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto(url)
    for (const a of articles) {
      await page.evaluate((id) => (location.hash = id), a.id)
      await page.waitForSelector('[data-reader="' + a.id + '"]')
      const row = await page.evaluate(() => {
        const get = (s) => document.querySelector(s)
        const text = (s) => get(s).innerText
        return {
          prompt: text('#exact'),
          original: text('#worked'),
          revision: text('#revised'),
          second:
            document.querySelectorAll('.chapter .reply:last-of-type').length ||
            Array.from(document.querySelectorAll('.chapter .reply')).at(-1)
              .innerText,
          forbidden: document.querySelectorAll(
            '#rubric,.quiz,.worksheet,#transfer-answer,#edit-prompt,[data-ops^=answer],[data-do=grade]',
          ).length,
          visible: ['#exact', '#worked', '#revised', '#question'].every(
            (s) => get(s).getClientRects().length,
          ),
          edge: get('#send').getBoundingClientRect().right <= innerWidth + 1,
          body: text('main'),
        }
      })
      assert.equal(row.prompt, a.workedExample.fullCopyReadyPrompt)
      assert.equal(row.original, a.workedExample.expectedOutput)
      assert.equal(row.revision, a.tryWithGuidance.walkthrough)
      assert.ok(row.body.includes(a.tryWithGuidance.expectedResult), a.id)
      assert.ok(row.visible && row.edge && !row.forbidden, a.id)
      assert.doesNotMatch(
        row.body,
        /\b(quiz|worksheet|proficiency|exercise)\b|your answer|test yourself|check answer/i,
      )
    }
    assert.deepEqual(errors, [])
    console.log(engine.name(), 'published pairs and unobstructed composer')
  } finally {
    await b.close()
  }
}
