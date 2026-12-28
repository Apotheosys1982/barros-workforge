// Substitutions stay inside a single intercepted local browser session.
import { chromium } from 'playwright'
import { randomBytes, createHash } from 'node:crypto'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { phoneModel } from '../../workforge-owners/fieldnote/src/phone-model.js'
import { MODEL } from '../../workforge-owners/fieldnote/src/model.js'
const url = process.env.WF_URL || 'http://127.0.0.1:4191'
assert.equal(new URL(url).hostname, '127.0.0.1')
const tokens = fs.readFileSync(
  '../workforge-owners/surface/src/tokens.css',
  'utf8',
)
const ink = tokens.match(/--ink: (#[0-9a-f]+)/)[1],
  toggle = '#' + randomBytes(3).toString('hex')
const probe = randomBytes(10).toString('hex')
const b = await chromium.launch({ channel: 'chrome' })
try {
  const p = await b.newPage({ serviceWorkers: 'block' }),
    results = [],
    attempted = []
  let mode
  p.setDefaultTimeout(4500)
  await p.route(/^https?:/, async (route) => {
    const u = new URL(route.request().url())
    if (u.origin !== url || /gguf|\.wasm|\.bin$/.test(u.pathname)) {
      attempted.push(u.origin)
      return route.abort()
    }
    if (!/\/index-[^/]+\.(css|js)$/.test(u.pathname)) return route.continue()
    const res = await route.fetch()
    const src = await res.text()
    const css = u.pathname.endsWith('css')
    const find = css ? '--ink: ' + ink + ';' : phoneModel.id
    assert.equal(src.split(find).length, 2)
    const replacement = css ? '--ink: ' + toggle + ';' : probe
    const body =
      mode === 'original'
        ? src
        : src.replace(find, mode === 'substitute' ? replacement : '')
    await route.fulfill({ response: res, body })
  })
  for (mode of ['original', 'substitute', 'disconnect']) {
    await p.goto('about:blank')
    await p.goto(url + '/#workshop-2-4-transfer', { waitUntil: 'networkidle' })
    const color = await p.evaluate(() => getComputedStyle(document.body).color)
    const rgb = (h) =>
      'rgb(' +
      h
        .slice(1)
        .match(/../g)
        .map((v) => parseInt(v, 16))
        .join(', ') +
      ')'
    if (mode === 'original') assert.equal(color, rgb(ink))
    else if (mode === 'substitute') assert.equal(color, rgb(toggle))
    else assert.notEqual(color, rgb(ink))
    await p.click('footer [data-act=ai]')
    await p.waitForSelector('#available h3')
    const text = await p.innerText('#available')
    assert(text.includes(MODEL.id))
    assert.equal(text.includes(phoneModel.id), mode === 'original')
    assert.equal(text.includes(probe), mode === 'substitute')
    assert.equal(await p.innerText('#model-status'), 'Off')
    await p.keyboard.press('Escape')
    await p.click('[data-act=guide]')
    await p.fill('#mentor textarea', 'Explain net vs gross and fixture checks')
    await p.click('#mentor button.primary')
    await p.waitForSelector('[role=log] aside')
    const reply = await p.innerText('[role=log] aside')
    assert.match(reply, /absolute values.*unassessed/)
    await p.keyboard.press('Escape')
    results.push({
      mode,
      color,
      ownerProfile: text.includes(phoneModel.id),
      probeVisible: text.includes(probe),
      gpuRetained: true,
      mentor: reply,
    })
  }
  assert.deepEqual(attempted, [])
  fs.writeFileSync(
    'evidence/participation.json',
    JSON.stringify(
      {
        browser: b.version(),
        results,
        attempted,
        tokenHash: createHash('sha256').update(tokens).digest('hex'),
      },
      null,
      2,
    ),
  )
  console.log('Surface, Fieldnote disclosure and mentor passed')
} finally {
  await b.close()
}
