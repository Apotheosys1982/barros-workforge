import { chromium, webkit } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { controls, path } from './operations-fixtures.mjs'
const root = process.env.WF_URL || 'http://127.0.0.1:4191',
  log = []
for (const engine of [chromium, webkit]) {
  const phone = engine === webkit,
    b = await engine.launch(phone ? {} : { channel: 'chrome' })
  try {
    const p = await b.newPage({
      viewport: { width: phone ? 390 : 1440, height: 900 },
      isMobile: phone,
      hasTouch: phone,
      serviceWorkers: 'block',
    })
    await p.addInitScript({ path: 'node_modules/axe-core/axe.min.js' })
    p.setDefaultTimeout(8000)
    const hostFindings = []
    const errors = [],
      requests = [],
      snapshots = []
    p.on('pageerror', (err) => {
      console.log(err.message)
      errors.push(err.message)
    })
    p.on('dialog', (d) => d.accept())
    p.on('request', (r) => {
      if (
        /^https?:/.test(r.url()) &&
        (!r.url().startsWith(root + '/') ||
          /gguf|\.wasm|worker\.js/.test(r.url()))
      )
        requests.push(r.url())
    })
    const op = (id) => p.click('[data-ops="' + id + '"]')
    const input = (k) => '#op-step [name="' + k + '"]'
    const shot = async (name) => {
      await p.evaluate(() => window.scrollTo(0, 0))
      await p.screenshot({
        path: 'evidence/ops-' + name + (phone ? '-mobile' : '') + '.png',
        fullPage: true,
      })
    }
    async function scan(name) {
      for (const w of phone ? [320, 390] : [768, 1440]) {
        await p.setViewportSize({ width: w, height: 900 })
        assert(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          name + ' overflow ' + w,
        )
      }
      const violations = await p.evaluate(async () =>
        (
          await window.axe.run(document, {
            runOnly: {
              type: 'tag',
              values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],
            },
          })
        ).violations.flatMap((v) =>
          v.nodes.map((n) => ({
            rule: v.id,
            target: n.target,
            summary: n.failureSummary,
          })),
        ),
      )
      for (const finding of violations) {
        if (
          root === 'https://barros-workforge.netlify.app' &&
          finding.target[0] === '#nl-badge-frame' &&
          finding.rule === 'color-contrast'
        ) {
          hostFindings.push({ name, ...finding })
          console.warn('HOST CONTRAST FINDING', name, JSON.stringify(finding))
        } else assert.fail(name + JSON.stringify(finding))
      }
      snapshots.push(name)
    }
    const save = async (x) => {
      const [d] = await Promise.all([p.waitForEvent('download'), op(x)])
      return JSON.parse(fs.readFileSync(await d.path(), 'utf8'))
    }
    const load = (x) =>
      p.setInputFiles('#op-file', {
        name: 'case.json',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(x)),
      })
    await p.goto(root + '/#library', { waitUntil: 'networkidle' })
    await p.click('main a[href="#executive"]')
    await p.waitForSelector('#op-step')
    await shot('start')
    await scan('brief')
    await op('case')
    await op('caseYes')
    assert.match(await p.innerText('.op-story'), /Correct\./)
    await scan('case')
    await op('lessons')
    for (let i = 0; i < 14; i++) {
      await op('lesson' + i)
      await p.fill('#op-pad', 'Proposed review ' + i)
      await op('answer0')
      await op('answer1')
      assert.equal(await p.inputValue('#op-pad'), 'Proposed review ' + i)
    }
    assert.equal((await save('notes')).length, 14)
    await scan('lesson')
    await shot('lesson')
    await op('lab')
    for (let n = 0; n < 3; n++) {
      await op('switch' + n)
      for (const [i, answers] of path(n).entries()) {
        for (const [k, v] of Object.entries(answers)) {
          const sel = input(k)
          if (await p.locator(sel).evaluate((e) => e.tagName === 'SELECT'))
            await p.selectOption(sel, v)
          else await p.fill(sel, v)
        }
        if (n === 0 && i === 2) {
          await p.selectOption(input('plan'), '1')
          await p.click('#op-step [type=submit]')
          await p.waitForSelector('#op-status:text("Cycle")')
          await p.selectOption(input('plan'), '0')
        }
        if (n === 0 && i !== 0) await scan('stage' + i)
        if (i === 3 && n === 0) await shot('receipt')
        await p.focus('#op-step [type=submit]')
        await p.keyboard.press('Enter')
        await p.waitForFunction(
          (i) => document.querySelectorAll('.op-log li').length === i,
          i + 1 + (n === 0 && i >= 2 ? 1 : 0),
        )
        assert.equal(await p.locator('#op-status:focus').count(), 1)
      }
      const handoff = await save('package'),
        full = await save('export')
      assert.equal(full.stage, 7)
      assert.deepEqual(handoff, full.handoff)
      assert.equal(full.repair.artifact.join(','), controls[n][3])
      if (!n) {
        await shot('history')
        await scan('history')
      }
      await op('reset')
      await load({ ...full, stage: 5 })
      await p.waitForSelector('#op-status:text("blocked")')
      await load(full)
      await p.waitForSelector('#op-status:text("Recovered")')
      assert.deepEqual(await save('export'), full)
      console.log(engine.name(), 'transfer', n, 'passed')
    }
    await p.click('[data-act=theme]')
    await scan('dark')
    await shot('night')
    await op('macro')
    await p.waitForSelector('[name=lines]')
    assert((await p.inputValue('[name=lines]')).includes('SOP'))
    await p.click('main a[href="#executive"]')
    await op('council')
    await p.waitForSelector('[name=objective]')
    assert.equal(await p.inputValue('[name=objective]'), controls[2][4])
    await p.click('main a[href="#executive"]')
    await op('orchestration')
    await p.waitForSelector('[name=permission]')
    assert.equal(await p.inputValue('[name=permission]'), 'Hold')
    await p.selectOption('[name=permission]', 'Draft only')
    await p.click('[data-studio=assign]')
    await p.click('[data-studio=pack]')
    await p.click('[data-studio=verify]')
    await p.waitForSelector('#message:text("Mechanical checks passed")')
    assert.deepEqual(requests, [])
    assert.deepEqual(errors, [])
    log.push({
      engine: engine.name(),
      version: b.version(),
      transfers: 3,
      lessons: 14,
      snapshots,
      hostFindings,
      errors,
      requests,
    })
  } finally {
    await b.close()
  }
}
fs.writeFileSync('evidence/ops.json', JSON.stringify(log, null, 2))

if (log.some((run) => run.hostFindings.length)) {
  console.error(
    'Live accessibility check incomplete. Netlify badge contrast failed. See evidence/ops.json.',
  )
  process.exitCode = 2
}
