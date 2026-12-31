// Structural checks only. These do not establish the quality of an explanation.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const origin = new URL(process.env.WF_URL || 'http://127.0.0.1:4191').origin
const browser = await chromium.launch({ channel: 'chrome' })
const errors = [],
  cross = []
try {
  const context = await browser.newContext({
    serviceWorkers: 'block',
    reducedMotion: 'reduce',
  })
  await context.route('**/*', (r) => {
    if (new URL(r.request().url()).origin === origin) return r.continue()
    cross.push(r.request().url().split('?')[0])
    return r.abort()
  })
  const workers = []
  const p = await context.newPage()
  p.on('worker', (worker) => workers.push(worker.url().split('?')[0]))
  p.setDefaultTimeout(8000)
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto(origin)
  await p.waitForSelector('#site h1')
  assert.equal(await p.locator('#question').count(), 0)
  assert.equal(
    await p.evaluate(
      () =>
        performance
          .getEntriesByType('resource')
          .filter((r) => /main-.*.js|worker|.gguf|.wasm/.test(r.name)).length,
    ),
    0,
  )
  await p.goto(origin + '/#modules')
  await p.waitForSelector('#module-directory')
  const ids = await p
    .locator('#tree .topic-row [data-discuss]')
    .evaluateAll((list) => list.map((a) => a.dataset.discuss))
  assert.equal(ids.length, 60)
  assert.equal(new Set(ids).size, 60)
  const sessions = new Set()
  const checkReading = async (id) => {
    const article = p.locator('main article[data-reader="' + id + '"]')
    await article.locator('h1').first().waitFor()
    const result = await article.evaluate((article) => {
      const scroll = document.querySelector('#scroll')
      const pill = document.querySelector('#reader-launch')
      const rect = pill.getBoundingClientRect()
      const hit = document.elementFromPoint(
        rect.left + rect.width / 2,
        rect.top + rect.height / 2,
      )
      scroll.scrollTop = scroll.scrollHeight
      const last = article.getBoundingClientRect().bottom
      const end = scroll.getBoundingClientRect().bottom
      const reached = last <= end + 1 && last <= rect.top + 1
      scroll.scrollTop = 0
      return {
        reached,
        unobstructed:
          pill.contains(hit) &&
          rect.height >= 44 &&
          rect.bottom <= innerHeight + 1,
        composerFocused: document.activeElement?.id === 'question',
        dialogOpen: !!document.querySelector('#reader-chat[open]'),
        sections: Array.from(article.querySelectorAll('h2')).some(
          (h) => h.getClientRects().length && h.innerText.trim(),
        ),
        paragraphs: Array.from(article.querySelectorAll('p')).some(
          (el) => el.getClientRects().length && el.innerText.trim(),
        ),
      }
    })
    assert.deepEqual(
      result,
      {
        reached: true,
        unobstructed: true,
        composerFocused: false,
        dialogOpen: false,
        sections: true,
        paragraphs: true,
      },
      id,
    )
    assert.equal(await p.isVisible('#question'), false)
    assert.equal(await p.locator('#conversation .me').count(), 0)
    assert.equal(await p.inputValue('#question'), '')
    const key = await p.evaluate(() => history.state.wfThread)
    assert.ok(key)
    return key
  }
  // Reading is usable at each existing chapter URL and each module URL.
  // No chat interaction or model request may be needed to reach the end.
  for (const id of ids) {
    await p.evaluate((id) => {
      location.hash = 'module/' + id
    }, id)
    const key = await checkReading(id)
    assert.ok(!sessions.has(key))
    sessions.add(key)
    await p.evaluate((id) => {
      location.hash = id
    }, id)
    await p.waitForFunction(
      () => !location.hash.startsWith('#module/') && !!history.state?.wfThread,
    )
    assert.equal(await checkReading(id), key)
  }
  assert.deepEqual(workers, [])
  assert.equal(await p.locator('.chat-item').count(), 0)
  await p.click('#reader-launch')
  await p.waitForSelector('#reader-chat[open] #question')
  await p.fill('#question', 'in this tab only')
  const other = await context.newPage()
  await other.goto(p.url())
  await other.waitForSelector('#reader-launch')
  assert.equal(await other.isVisible('#question'), false)
  await other.click('#reader-launch')
  await other.waitForSelector('#reader-chat[open] #question')
  assert.equal(await other.inputValue('#question'), '')
  assert.notEqual(
    await other.evaluate(() => history.state.wfThread),
    await p.evaluate(() => history.state.wfThread),
  )
  await other.close()
  await p.click('#reader-close')
  await p.locator('#reader-chat[open]').waitFor({ state: 'detached' })
  await p.goto(origin + '/#module/invalid')
  await p.waitForSelector('#module-directory [role=status]')
  assert.deepEqual(cross, [])
  assert.deepEqual(errors, [])
  console.log(
    JSON.stringify({
      origin,
      modules: sessions.size,
      directReadings: ids.length,
      readingWorkerStarts: workers.length,
      coldLoad: 'no studio or model requests',
      unsentTurns: 0,
      privateTabIsolation: true,
      invalidLink: 'returns directory',
    }),
  )
} finally {
  await browser.close()
}
