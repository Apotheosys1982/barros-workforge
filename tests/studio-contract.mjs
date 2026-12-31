// Disclosed engineering probes on throwaway pages. No evaluation of human learning.
// Reject defects against user-supplied constraints, accept alternative examples.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { setTimeout as waitForRoute } from 'node:timers/promises'
import { profiles } from '../src/intelligence.js'
const root = 'http://127.0.0.1:5840'
const browser = await chromium.launch({ channel: 'chrome' })
const p = await browser.newPage({
  serviceWorkers: 'block',
  reducedMotion: 'reduce',
  permissions: ['clipboard-read', 'clipboard-write'],
})
p.setDefaultTimeout(7200)
const attempted = []
await p.route('**/*', (r) => {
  const url = r.request().url()
  if (new URL(url).origin === root && r.request().method() === 'GET')
    return r.continue()
  attempted.push(url === profiles.cpu.url ? 'pinned' : 'unexpected')
  return r.abort('internetdisconnected')
})
const visit = async (hash) => {
  await p.goto('about:blank')
  await p.goto(root + '/#' + hash)
}
const ask = async (q, i = 0) => {
  await p.fill('#question', q)
  await p.click('#send')
  await p.waitForSelector('#reply-' + i)
  await p.waitForFunction(
    () => document.querySelector('#cancel')?.hidden !== false,
  )
  return p.locator('#reply-' + i)
}
async function fault(label, el, ok, mutate) {
  const initial = await el.textContent()
  assert.ok(ok(initial), label)
  try {
    await el.evaluate((e, s) => {
      e.textContent = s
    }, mutate(initial))
    assert.equal(ok(await el.textContent()), false, label)
  } finally {
    await el.evaluate((e, s) => {
      e.textContent = s
    }, initial)
  }
  assert.ok(ok(await el.textContent()))
  console.log(label, 'detected and restored')
}
try {
  await visit('module/B01-01')
  const lead = p.locator('[data-reader] p').first()
  const useful = (s) =>
    /convers|talk|explain|ask/i.test(s) &&
    /idea|problem|unsure|think|uncertain/i.test(s)
  assert.ok(
    useful('You can talk through a problem while you are still unsure.'),
  )
  await fault('empty introduction', lead, useful, () => '')
  await fault(
    'unrelated lesson',
    lead,
    useful,
    () => 'Three rows need an inventory check today.',
  )
  await visit('module/WF-M04')
  await p.click('#reader-launch')
  await ask(
    'I regularly write exhibition invitations. Create a macro on my iPhone.',
  )
  const a = await ask('Switch to Gboard on Android. Keep the task.', 1)
  await fault(
    'stale keyboard',
    a,
    (s) => /Gboard/.test(s) && !/iphone/i.test(s),
    (s) => s.replaceAll('Gboard', 'iPhone'),
  )
  await fault(
    'irrelevant answer',
    a,
    (s) => /exhibition/i.test(s) && /invitation/i.test(s),
    () => 'Please ask a more specific question.',
  )
  const phrase = (await a.textContent()).match(/^\w+;.+$/m)[0]
  const copy = async () => {
    await p.click('[data-copy="draft-body-1"]')
    return p.evaluate(() => navigator.clipboard.readText())
  }
  assert.equal(await copy(), phrase)
  const source = p.locator('#draft-body-1')
  await source.evaluate((e) => {
    e.textContent = e.textContent.slice(0, -1)
  })
  assert.notEqual(await copy(), phrase)
  await source.evaluate((e, v) => {
    e.textContent = v
  }, phrase)
  assert.equal(await copy(), phrase)
  console.log('truncated clipboard detected and restored')
  await visit('coordinator')
  const res = await ask(
    'Compare a local spreadsheet, a paper notebook and an online dashboard. Keep the choice open.',
  )
  await fault(
    'lost option',
    res,
    (s) =>
      ['spreadsheet', 'paper notebook', 'online dashboard'].every((l) =>
        s.includes(l),
      ),
    (s) => s.replaceAll('paper notebook', ''),
  )
  assert.equal(attempted.length, 0)
  for (const disconnected of [false, true, false]) {
    await visit('chat')
    await p.click('#ai')
    const button = p.locator('[data-model=download][data-profile=cpu]')
    if (disconnected)
      await button.evaluate((n) =>
        n.addEventListener('click', (e) => e.stopPropagation()),
      )
    const before = attempted.length
    const wait = disconnected
      ? null
      : p.waitForRequest(profiles.cpu.url, { timeout: 14000 })
    await button.click()
    if (wait) {
      await wait
      for (let i = 0; i < 60 && attempted.length === before; i++)
        await waitForRoute(25)
    } else assert.equal(await p.innerText('#model-status'), 'Off')
    assert.equal(attempted.length > before, !disconnected)
    assert.ok(attempted.every((s) => s === 'pinned'))
    await p.click('[data-act=stop]')
  }
  console.log(
    'inert download detected and restored, outbound requests blocked before transfer',
  )
} finally {
  await browser.close()
}
