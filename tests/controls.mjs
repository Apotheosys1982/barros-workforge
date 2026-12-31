// Disclosed engineering controls. No inference, scoring or external traffic.
// Every mutation is confined to a disposable local browser context.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { profiles } from '../src/intelligence.js'
const base = 'http://127.0.0.1:4840'
const browser = await chromium.launch({ channel: 'chrome' })
let p, ctx, attempts
const evidence = []
async function open(route) {
  await ctx?.close()
  ctx = await browser.newContext({
    serviceWorkers: 'block',
    reducedMotion: 'reduce',
  })
  attempts = []
  await ctx.route('**/*', (r) => {
    const u = r.request().url()
    if (new URL(u).origin === base) return r.continue()
    attempts.push(u === profiles.cpu.url ? 'cpu pin' : 'unexpected')
    return r.abort('internetdisconnected')
  })
  p = await ctx.newPage()
  p.setDefaultTimeout(5000)
  await p.goto(base + '/#' + route)
  await p.waitForSelector('main h1')
}
async function request(q) {
  await p.fill('#question', q)
  await p.click('#send')
  await p.waitForSelector('#reply-0')
}
const detect = async (name, probe, change, restore) => {
  const natural = await probe()
  assert.equal(natural, true, name + ' control')
  await change()
  const observed = await probe()
  assert.equal(observed, false, name + ' survived')
  await restore()
  const recovered = await probe()
  assert.equal(recovered, true, name + ' restore')
  evidence.push({ name, natural, mutant: observed, recovered })
}
const read = () => p.innerText('main')
const subject = (t) =>
  /convers|talk|dialog|speak/i.test(t) &&
  /idea|curious|unsure|stuck|wonder|uncertain|problem/i.test(t)
try {
  const visit = () => open('B01-01')
  await visit()
  await detect(
    'WF-A04 • remove explanatory prose',
    async () =>
      p
        .locator('main p')
        .evaluateAll((paragraphs) =>
          paragraphs.some(
            (n) =>
              n.getClientRects().length &&
              /because|instead|if |so |when |which |while |decide/i.test(
                n.innerText,
              ),
          ),
        ),
    () =>
      p
        .locator('main p')
        .evaluateAll((nodes) => nodes.forEach((n) => n.remove())),
    visit,
  )
  const opening = async () => subject(await p.innerText('.lead-skill'))
  await p
    .locator('.lead-skill')
    .evaluate(
      (n) =>
        (n.innerText =
          'Talk over a problem while you are still unsure. Explore a few possibilities and decide for yourself.'),
    )
  assert.ok(await opening())
  await visit()
  await detect(
    'WF-A01 • fluent but unrelated opening',
    opening,
    () =>
      p
        .locator('.lead-skill')
        .evaluate(
          (n) =>
            (n.innerText =
              'Compare freight dates by district and return a list of missing postal codes.'),
        ),
    visit,
  )
  await detect(
    'WF-A05 • lose voice input instruction',
    async () => /dictat|speech.to.text|voice.typ/i.test(await read()),
    () =>
      p
        .locator('main')
        .evaluate(
          (n) =>
            (n.innerHTML = n.innerHTML.replace(
              /dictat|speech.to.text|voice.typ/gi,
              'removed',
            )),
        ),
    visit,
  )
  const ask = async () => {
    await visit()
    await request('What am I learning here, and why does it matter?')
  }
  await ask()
  await detect(
    'WF-A07 • unrelated response',
    async () => subject(await p.innerText('#reply-0')),
    () =>
      p
        .locator('#reply-0')
        .evaluate(
          (n) =>
            (n.textContent = 'Explore our other pages for more information.'),
        ),
    ask,
  )
  const result = async () => {
    await open('B04-01')
    await request('Item B billed 11 instead of 5. What is its discrepancy?')
  }
  await result()
  // Independently calculate the line amount from the supplied executive dataset.
  const amount = (11 - 5) * 10
  await detect(
    'WF-A14 • incorrect worked calculation',
    async () => (await p.innerText('#reply-0')).includes('$' + amount + '.00'),
    () =>
      p
        .locator('#reply-0')
        .evaluate((n) => (n.innerText = 'The discrepancy is $69.00.')),
    result,
  )
  async function prepare() {
    await open('chat')
    await p.click('#ai')
    await p.waitForSelector('[data-model=download][data-profile=cpu]')
  }
  await prepare()
  await detect(
    'WF-A09 • download button disconnected',
    async () => {
      const b = p.locator('[data-model=download][data-profile=cpu]')
      assert.equal(await b.isVisible(), true)
      assert.deepEqual(attempts, [])
      const observed = p
        .waitForRequest(profiles.cpu.url, { timeout: 12000 })
        .then(
          () => true,
          () => false,
        )
      await b.click()
      // Device checks and worker startup may be asynchronous. A disconnected
      // listener has no phase transition even after the trusted click returns.
      if ((await p.innerText('#model-status')) === 'Off') return false
      if (!(await observed))
        throw Error('Expected acquisition never requested the pin')
      await p.click('[data-act=stop]')
      assert.ok(attempts.every((t) => t === 'cpu pin'))
      return attempts.length > 0
    },
    async () => {
      await prepare()
      await p
        .locator('[data-model=download][data-profile=cpu]')
        .evaluate((b) =>
          b.addEventListener('click', (ev) => ev.stopPropagation()),
        )
    },
    prepare,
  )
  console.log(
    JSON.stringify(
      {
        purpose:
          'Sensitivity to six selected faults only. No network completion, human evaluation or educational verdict.',
        alternativeOpeningAccepted: true,
        evidence,
      },
      null,
      2,
    ),
  )
} finally {
  await browser.close()
}
