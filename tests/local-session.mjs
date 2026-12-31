// Consent only. No acquisition in npm test. A dedicated temporary profile
// allows the same bytes to be rechecked against a later build on this origin.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { chromium } from 'playwright'
import { profiles } from '../src/intelligence.js'

const mode = process.argv[2]
assert(
  ['--allow-one-cpu-download', '--cache-only', '--verify-then-remove'].includes(
    mode,
  ),
  'Choose a lifecycle step explicitly',
)
const acquire = mode === '--allow-one-cpu-download'
const remove = mode === '--verify-then-remove'
const dir = process.env.WF_MODEL_EVIDENCE
assert(
  dir && path.isAbsolute(dir),
  'Set WF_MODEL_EVIDENCE outside the checkout',
)
assert(!path.resolve(dir).startsWith(process.cwd()))
fs.mkdirSync(dir, { mode: 0o700, recursive: true })
const infoFile = path.join(dir, 'isolated-profile.local')
const dirName = 'wf-browser-local-'
if (acquire) {
  const arena = fs.mkdtempSync(path.join(os.tmpdir(), dirName))
  fs.writeFileSync(infoFile, arena, { mode: 0o600, flag: 'wx' })
}
const profile = fs.readFileSync(infoFile, 'utf8')
assert.equal(path.dirname(profile), path.resolve(os.tmpdir()))
assert.match(path.basename(profile), /^wf-browser-local-[a-zA-Z0-9]{6}$/)
assert(!fs.lstatSync(profile).isSymbolicLink())
const origin = 'http://127.0.0.1:4217'
const c = await chromium.launchPersistentContext(profile, {
  channel: 'chrome',
  serviceWorkers: 'block',
  reducedMotion: 'reduce',
  args: ['--no-first-run', '--disable-session-crashed-bubble'],
})
const log = {
  mode,
  scope:
    'Local worker execution and lifecycle. Inspect source answer and generated results separately for relevance.',
  origin,
  model: profiles.cpu,
  started: new Date().toISOString(),
  browser: c.browser()?.version(),
  requests: [],
  turns: [],
}
let grant = false
try {
  assert.equal(c.pages().length, 1)
  const p = c.pages()[0]
  p.setDefaultTimeout(15000)
  await c.route(/^https?:/, (r) => {
    const req = r.request(),
      u = new URL(req.url())
    if (u.origin === origin) return r.continue()
    const ok = grant && req.method() === 'GET' && u.href === profiles.cpu.url
    log.requests.push({
      origin: u.origin,
      method: req.method(),
      authorized: ok,
    })
    return ok ? r.continue() : r.abort('blockedbyclient')
  })
  log.outbound = []
  c.on('request', (req) => {
    const u = new URL(req.url())
    if (u.origin !== origin && /^https?:$/.test(u.protocol))
      log.outbound.push({
        origin: u.origin,
        method: req.method(),
        body: !!req.postData(),
      })
  })
  await p.addInitScript(() => {
    window.samples = []
    window.addEventListener('intelligence', () =>
      queueMicrotask(() => {
        const status = document.querySelector('#model-status')
        if (status?.dataset.metrics)
          window.samples.push(JSON.parse(status.dataset.metrics).at(-1))
      }),
    )
  })
  const shot = (name) =>
    p.screenshot({ path: path.join(dir, mode.slice(2) + '-' + name + '.png') })
  const settings = async () => {
    await p.click('#ai')
    await p.waitForSelector('#available h3')
  }
  const wait = async (phase) =>
    p.waitForFunction(
      (phase) => document.querySelector('#model-status')?.textContent === phase,
      phase,
    )
  const metrics = () => p.evaluate(() => window.samples)
  const size = () =>
    p.evaluate(async (file) => {
      try {
        const cache = await (
          await navigator.storage.getDirectory()
        ).getDirectoryHandle('cache')
        return (await (await cache.getFileHandle(file)).getFile()).size
      } catch (e) {
        if (e.name === 'NotFoundError') return 0
        throw e
      }
    }, profiles.cpu.file)
  await p.goto(origin + '/#B01-01')
  if (await p.locator('#focus-chat').count()) await p.click('#focus-chat')
  await settings()
  log.initial = await p.innerText('#model-status')
  log.bytesBefore = await size()
  log.assets = await p.evaluate(() =>
    [...document.scripts].map((s) => s.src).filter(Boolean),
  )
  assert.equal(log.initial, 'Off')
  assert.equal(log.bytesBefore, acquire ? 0 : profiles.cpu.size)
  assert.deepEqual(log.requests, [])
  grant = acquire
  await p.click(
    '[data-profile=cpu][data-model=' + (acquire ? 'download' : 'cache') + ']',
  )
  await p.waitForFunction(
    () => {
      const value = document.querySelector('#model-status')?.textContent || ''
      return (
        value &&
        !/^(Off|Checking|Loading|Acquiring|Verifying|Initializing)/.test(value)
      )
    },
    null,
    { timeout: 300000 },
  )
  grant = false
  log.startup = await metrics()
  log.bytesAfter = await size()
  log.status = await p.innerText('#model-status')
  assert.equal(log.status, 'Ready')
  const ready = log.startup.at(-1)
  assert.equal(ready.sha, profiles.cpu.sha)
  assert.equal(ready.id, profiles.cpu.id)
  assert.equal(ready.total, profiles.cpu.size)
  assert.equal(ready.warm, !acquire)
  assert.equal(log.bytesAfter, profiles.cpu.size)
  assert(log.startup.some((s) => s.phase === 'Initializing'))
  assert(log.startup.some((s) => s.phase.includes('%')))
  await shot('initialized')
  await p.keyboard.press('Escape')
  await p.check('#use-model')
  const ask = async (question) => {
    const count = await p.locator('[id^=reply-]').count()
    const start = Date.now()
    await p.fill('#question', question)
    await p.click('#send')
    const row = p.locator('#reply-' + count).locator('..')
    await row.waitFor({ timeout: 120000 })
    const record = {
      question,
      elapsed: Date.now() - start,
      source: (await p.innerText('#reply-' + count)).slice(0, 340),
      generated: await row.locator('h3 + .bodytext').allTextContents(),
      notice: await row.locator('small').allTextContents(),
      metrics: (await metrics()).at(-1),
    }
    log.turns.push(record)
    assert.equal(record.metrics.type, 'done')
    assert(record.metrics.tokens > 0)
  }
  await ask(
    'How can I start a conversation if I have only a rough idea for a neighbourhood garden?',
  )
  await ask(
    'Change the plan. My neighbours can meet only by phone. What should I ask next?',
  )
  const generated = p.locator('#conversation .from h3 + .bodytext').last()
  if (await generated.count()) {
    await generated.evaluate((el) =>
      el.scrollIntoView({ block: 'center', behavior: 'instant' }),
    )
    const bounds = await generated.boundingBox()
    const composer = await p.locator('#ask').boundingBox()
    log.generatedVisible =
      !!bounds &&
      !!composer &&
      bounds.y >= 0 &&
      bounds.y + bounds.height <= composer.y
    assert(
      log.generatedVisible,
      'The generated explanation could not be scrolled above the composer',
    )
  }
  await shot('conversation')
  assert(
    log.turns.some((t) => t.generated.length > 0),
    'No approved model suggestion displayed',
  )
  assert(log.turns[1].metrics.exchanges > 0, 'No recent pair reached the model')
  await p.fill('#question', 'Why should I challenge the first suggestion?')
  await p.click('#send')
  await p.waitForFunction(() =>
    document.querySelector('#ai')?.textContent.includes('Generating'),
  )
  await p.click('#cancel')
  await p.waitForFunction(() =>
    document.querySelector('#ai')?.textContent.includes('Off'),
  )
  assert.equal(await p.locator('[id^=reply-]').count(), 2)
  log.canceled = true
  await p.reload()
  await settings()
  await wait('Off')
  assert.equal(
    await p.locator('[data-model=cache][data-profile=cpu]').count(),
    1,
  )
  log.offAfterReload = true
  if (remove) {
    p.on('dialog', (d) => d.accept())
    await p.click('[data-model=remove][data-profile=cpu]')
    await wait('Removed')
    log.bytesAfterVerifiedModelRemoval = await size()
    assert.equal(log.bytesAfterVerifiedModelRemoval, 0)
    await p.keyboard.press('Escape')
    // Create an equal-size, corrupt file only after the real model is gone.
    await p.evaluate(async ({ file, size }) => {
      const cache = await (
        await navigator.storage.getDirectory()
      ).getDirectoryHandle('cache')
      const handle = await cache.getFileHandle(file, { create: true })
      const w = await handle.createWritable()
      await w.truncate(size)
      await w.close()
    }, profiles.cpu)
    assert.equal(await size(), profiles.cpu.size)
    await settings()
    await p.click('[data-model=cache][data-profile=cpu]')
    await p.waitForFunction(
      () =>
        document
          .querySelector('#model-status')
          ?.textContent.includes('integrity check'),
      null,
      { timeout: 90000 },
    )
    log.corrupt = await p.innerText('#model-status')
    assert.equal(await size(), 0)
    await p.evaluate(async (file) => {
      const cache = await (
        await navigator.storage.getDirectory()
      ).getDirectoryHandle('cache')
      const handle = await cache.getFileHandle(file)
      const w = await handle.createWritable()
      await w.write('incomplete')
      await w.close()
    }, profiles.cpu.file)
    await p.keyboard.press('Escape')
    await settings()
    assert.equal(
      await p.locator('[data-model=cache][data-profile=cpu]').count(),
      0,
    )
    await p.click('[data-model=remove][data-profile=cpu]')
    await wait('Removed')
    log.afterRemoval = await size()
    assert.equal(log.afterRemoval, 0)
  }
  assert(log.requests.every((r) => r.authorized))
  assert.equal(log.requests.length, acquire ? 1 : 0)
  assert(log.outbound.every((r) => r.method === 'GET' && !r.body))
  if (!acquire) assert.equal(log.outbound.length, 0)
  log.success = true
} catch (e) {
  log.failure = e.message
    .split('\n')[0]
    .replace(/https?:\S+/g, '[address omitted]')
  log.samples = await c
    .pages()[0]
    ?.evaluate(() => window.samples?.slice(-3))
    .catch(() => [])
  console.error(
    log.failure,
    e.stack?.split('\n').find((l) => l.includes('local-session.mjs')),
  )
  process.exitCode = 1
} finally {
  log.end = new Date().toISOString()
  fs.writeFileSync(
    path.join(dir, mode.slice(2) + '-' + Date.now() + '.json'),
    JSON.stringify(log, null, 2),
  )
  console.log(
    JSON.stringify({
      status: log.status,
      turns: log.turns.length,
      success: log.success,
      requests: log.requests,
    }),
  )
  await c.close()
  if (log.success && remove) {
    fs.rmSync(profile, { recursive: true })
    fs.unlinkSync(infoFile)
  }
}
