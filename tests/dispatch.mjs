// Engineering transfer probe. This isn't a human assessment.
import { chromium, webkit } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
const url = process.env.WF_URL || 'http://127.0.0.1:4191'
const call = {
  type: 'workforge.queue.v1',
  limit: 38,
  rows: [
    ['K', 'West', 'Relay', 'Open', 38],
    ['R', 'East', 'Boiler', 'Closed', 157],
    ['Z', 'East', 'Window', 'Open', 61],
    ['B', 'West', 'Bell', 'Open', 17],
    ['H', 'West', 'Cable', 'Open', 42],
  ],
}
// Before launch: (38+61+17+42)/4=39.5, ZH. Closing Z gives 97/3, H.
const results = []
for (const engine of [chromium, webkit]) {
  const phone = engine === webkit
  const b = await engine.launch(phone ? {} : { channel: 'chrome' })
  try {
    const p = await b.newPage({
      viewport: { width: phone ? 390 : 1366, height: 860 },
      isMobile: phone,
      hasTouch: phone,
      serviceWorkers: 'block',
    })
    const errors = [],
      requests = []
    p.on('pageerror', (e) => errors.push(e.message))
    await p.route(/^https?:/, (r) => {
      const u = new URL(r.request().url())
      if (u.origin === url && !/gguf|\.wasm|\.bin$/.test(u.pathname))
        return r.continue()
      requests.push(u.origin)
      return r.abort()
    })
    await p.addInitScript({ path: 'node_modules/axe-core/axe.min.js' })
    p.setDefaultTimeout(8000)
    const open = async (data) =>
      p.setInputFiles('#projectFile', {
        name: 'queue.json',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(data)),
      })
    const stage = async (i) =>
      p.click('.rail a[href="#workshop-0-' + i + '-dispatch"]')
    const lab = (x) => p.click('[data-lab=' + x + ']')
    const inp = (x) => '[data-edit=' + x + ']'
    const tick = (x, n) => p.click('[data-list=' + x + '][value="' + n + '"]')
    const exportFile = async (x) => {
      const [file] = await Promise.all([p.waitForEvent('download'), lab(x)])
      return fs.readFileSync(await file.path(), 'utf8')
    }
    const snap = async (n) => {
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      )
      await p.screenshot({
        path: 'evidence/dispatch-' + engine.name() + n + '.png',
        fullPage: true,
      })
    }
    await p.goto(url + '/#workshop')
    await open({ ...call, rows: [...call.rows, call.rows[0]] })
    await p.waitForSelector('#restoreState:text("Could not")')
    await open(call)
    await p.waitForSelector('#restoreState + button:focus')
    await p.keyboard.press('Enter')
    assert(await p.locator('#activity:focus').count())
    for (const [x, v] of Object.entries({
      goal: 'Draft a read-only priority list for the call desk using register 8. Average open waits and escalate missing evidence.',
      title: 'Dispatch at shift change',
      audience: 'Dispatch lead',
    })) {
      assert.equal(await p.inputValue(inp(x)), '')
      await p.fill(inp(x), v)
    }
    await p.selectOption(inp('format'), { index: 1 })
    await stage(1)
    for (const i of [1, 2, 5]) await tick('sources', i)
    await stage(2)
    for (const v of ['identity', 'scope', 'fields']) await tick('checks', v)
    await p.selectOption(inp('retry'), '1')
    await p.selectOption(inp('test'), 'duplicate')
    assert.match(await p.innerText('#trace'), /Escalated/)
    await p.selectOption(inp('test'), 'clean')
    assert.match(await p.innerText('#trace'), /withheld/)
    await stage(3)
    for (const i of [2, 4]) await p.click('summary:has(#dep' + i + ')')
    await tick('dep2', 0)
    await tick('dep2', 1)
    await tick('dep4', 3)
    assert.match(await p.innerText('#trace'), /withheld/)
    await stage(4)
    await lab('render')
    assert.match(await p.innerText('#courseResult'), /Predict/)
    for (const [x, v] of Object.entries({
      threshold: '38',
      flags: 'ZH',
      guess: '39.5',
      reason:
        'Closed R would inflate the average. Close Z and predict 32.33 minutes, H only.',
    }))
      await p.fill(inp(x), v)
    await lab('render')
    await lab('check')
    assert.match(await p.innerText('#courseResult'), /Revise/)
    await p.selectOption(inp('formula'), 'right')
    assert(await p.isHidden('#artifact'))
    assert.equal(await p.locator('.brnums').count(), 0)
    await lab('render')
    await lab('check')
    assert.match(await p.innerText('#courseResult'), /checks passed/)
    assert.deepEqual(await p.locator('.brnums b').allTextContents(), [
      '39.5 minutes',
      '2',
      '5',
    ])
    const saved = JSON.parse(await exportFile('project'))
    assert.equal(saved.revision, 2)
    assert.equal(saved.verification.fixture, 'passed')
    assert.deepEqual(saved.s.queue, call)
    await snap('-verified')
    const violations = await p.evaluate(async () =>
      (
        await window.axe.run(document, {
          runOnly: {
            type: 'tag',
            values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],
          },
        })
      ).violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
    )
    assert.deepEqual(violations, [])

    const path = process.cwd() + '/evidence/dispatch-' + engine.name() + '.html'
    fs.writeFileSync(path, await exportFile('html'))
    await p.goto(pathToFileURL(path).href)
    await p.click('summary:text("Edit the working data")')
    const edited = structuredClone(call.rows)
    edited[2][3] = 'Closed'
    await p.fill('.sheetApp textarea', JSON.stringify(edited))
    await p.click('[data-board=apply]')
    assert.deepEqual(await p.locator('.brnums b').allTextContents(), [
      '32.33 minutes',
      '1',
      '5',
    ])
    await p.click('[data-board=queue]')
    assert.match(await p.innerText('.readout article'), /^H ·/)
    await p.goto(url + '/#workshop')
    await open(saved)
    await p.waitForSelector('#restoreState + button:focus')
    assert.match(await p.innerText('#fixtureState'), /unchecked/)
    await stage(3)
    assert.match(await p.innerText('#trace'), /39.5 minutes.*ZH/)
    await stage(4)
    await lab('render')
    await lab('check')
    assert.match(await p.innerText('#courseResult'), /checks passed/)
    assert.deepEqual(JSON.parse(await exportFile('project')).s, saved.s)
    assert.deepEqual(errors, [])
    assert.deepEqual(requests, [])
    results.push({
      engine: engine.name(),
      version: b.version(),
      assignment: call,
      observed: '39.5 ZH → 32.33 H → 39.5 ZH',
      errors,
      requests,
    })
    console.log(engine.name(), 'dispatch passed')
  } finally {
    await b.close()
  }
}
fs.writeFileSync('evidence/dispatch.json', JSON.stringify(results, null, 2))
