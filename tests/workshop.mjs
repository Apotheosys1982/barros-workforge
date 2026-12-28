import { chromium, webkit } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
const origin = process.env.WF_URL || 'http://127.0.0.1:4191'
const cases = [
  [0, false, '30', 'DE', '30', '39', 'North', '21'],
  [1, false, '66.67', 'BF', '14', '25', 'West', '100'],
  [2, false, '12.5', 'ABCDF', '', '7.5', 'East', '11'],
  [0, true, '45', 'CE', '45', '72', 'Studio', '49.5'],
  [1, true, '25', 'D', '21', '16.67', 'Monthly', '33.33'],
  [2, true, '14', 'BCDE', '', '-4', 'Tools', '14'],
]
const results = []
for (const engine of [chromium, webkit]) {
  const desk = engine === chromium
  const b = await engine.launch(desk ? { channel: 'chrome' } : {})
  try {
    const p = await b.newPage({
      viewport: { width: desk ? 1440 : 390, height: 900 },
      isMobile: !desk,
      hasTouch: !desk,
    })
    p.setDefaultTimeout(4000)
    const errors = [],
      remote = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('request', (r) => {
      if (/^https?:/.test(r.url()) && !r.url().startsWith(origin + '/'))
        remote.push(new URL(r.url()).origin)
    })
    const click = (x) => p.click('[data-lab="' + x + '"]')
    const fill = (x, y) => p.fill('[data-edit="' + x + '"]', y)
    const select = (x, y) => p.selectOption('[data-edit="' + x + '"]', y)
    const check = (x, n) =>
      p.click('[data-list="' + x + '"][value="' + n + '"]')
    const download = async (sel) => {
      const [d] = await Promise.all([p.waitForEvent('download'), p.click(sel)])
      return fs.readFileSync(await d.path(), 'utf8')
    }
    const shot = async (n) => {
      await p.evaluate(() => window.scrollTo(0, 0))
      await p.screenshot({
        path: 'evidence/' + n + (desk ? '' : '-phone') + '.png',
        fullPage: true,
      })
    }
    const fit = async () =>
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        p.url(),
      )
    await p.goto(origin, { waitUntil: 'networkidle' })
    await p.click('.buildlink')
    await p.waitForSelector('#course')
    await shot('workshop')
    for (const [j, t, num, ids, limit, bad, team, partial] of cases) {
      const go = async (k) => {
        await p.goto(
          origin + '/#workshop-' + j + '-' + k + (t ? '-transfer' : ''),
        )
        await p.waitForSelector('#mark' + k)
        await fit()
      }
      await go(0)
      if (!t) await click('drill')
      await click('check')
      assert.match(await p.innerText('#courseResult'), /Revise/)
      await fill('goal', 'Review this batch')
      await click('freeze')
      await fill(
        'goal',
        'List discrepancies by ID, quote each value and stop for review.',
      )
      await fill(
        'title',
        ['Handover priorities', 'Sales decision review', 'Invoice exceptions'][
          j
        ],
      )
      await fill('audience', 'Operations desk')
      await select('format', { index: 1 })
      await go(1)
      for (const i of [0, 1, 2, 5]) await check('sources', i)
      await click('check')
      assert.match(await p.innerText('#courseResult'), /older policy/)
      await check('sources', 0)
      await go(2)
      await select('test', 'write')
      assert.match(await p.innerText('#trace'), /blocked/)
      for (const k of ['scope', 'fields', 'identity']) await check('checks', k)
      await select('retry', '1')
      await select('test', 'missing')
      assert.match(await p.innerText('#trace'), /Escalated/)
      await select('test', 'repair')
      await go(3)
      for (const n of [1, 2, 4]) await p.click('summary:has(#dep' + n + ')')
      await check('dep1', 3)
      assert.match(await p.innerText('#waves'), /Cycle/)
      await check('dep1', 3)
      await check('dep2', 0)
      await check('dep2', 1)
      await check('dep4', 3)
      assert.match(await p.innerText('#trace'), /Calculate/)
      if (!j && !t) await shot('dependencies')
      await go(4)
      if (limit) await fill('threshold', limit)
      await fill('guess', num)
      await fill('flags', ids)
      await fill('reason', 'Test an empty register and withhold totals.')
      const headline = () => p.locator('.brnums b').first().innerText()
      await click('render')
      assert.equal((await headline()).split(' ')[0], bad)
      await click('check')
      assert.match(await p.innerText('#courseResult'), /Revise/)
      await select('formula', 'right')
      await click('render')
      assert.equal((await headline()).split(' ')[0], num)
      await click('check')
      assert.match(
        await p.innerText('#courseResult'),
        /configuration checks passed/,
      )
      await fit()
      const data = await download('[data-lab=project]')
      const html = await download('[data-lab=html]')
      const file = 'evidence/sample-' + engine.name() + '.html'
      fs.writeFileSync(file, html)
      await p.goto(pathToFileURL(process.cwd() + '/' + file).href)
      await p.waitForSelector('.brnums')
      await fit()
      assert.equal((await headline()).split(' ')[0], num)
      if (!t) await shot('artifact-' + j)
      await p.selectOption('[name=team]', team)
      assert.equal((await headline()).split(' ')[0], partial)
      await p.click('summary:text("Change a record")')
      await p.fill('[data-cell="4"]', '-9')
      await p.click('[data-board=rowedit]')
      assert.match(await p.innerText('[data-row-message]'), /rejected/)
      await p.fill('[data-cell="4"]', '61')
      await p.click('[data-board=rowedit]')
      assert.match(await p.innerText('[data-row-message]'), /recalculated/)
      await p.click('summary:text("Edit the working data")')
      const raw = JSON.parse(await p.inputValue('.sheetApp textarea'))
      await p.fill('.sheetApp textarea', JSON.stringify([...raw, raw[0]]))
      await p.click('[data-board=apply]')
      assert.match(await p.innerText('.readout'), /Duplicate/)
      await p.fill('.sheetApp textarea', '[]')
      await p.click('[data-board=apply]')
      assert.match(await headline(), /—/)
      await p.click('[data-board=restore]')
      assert.equal((await headline()).split(' ')[0], num)
      await p.goto(origin + '/#workshop')
      const load = (x) =>
        p.setInputFiles('#projectFile', {
          name: 'resume.json',
          mimeType: 'application/json',
          buffer: Buffer.from(x),
        })
      await load(data.replace('"revision": 1', '"revision": 9'))
      await p.waitForSelector('#restoreState:text("Could not")')
      await load(data)
      await p.waitForSelector('[data-edit=title]')
      await p.waitForFunction(
        () => document.querySelector('[data-edit=title]')?.value.length > 0,
      )
      console.log(engine.name(), j, t, num, 'passed')
    }
    for (let i = 1; i <= 40; i++) {
      const id = 'WF-M' + String(i).padStart(2, '0')
      await p.goto(origin + '/#' + id)
      await p.waitForSelector('[data-case="' + id + '"]')
      for (const n of [0, 1, 2])
        await p.fill('[data-pad="' + n + '"]', 'Draft ' + id + ' phase ' + n)
      await p.click('.fieldwork summary')
      await fit()
      if (i === 3) await shot('case')
      if ([1, 20, 40].includes(i))
        assert(
          (await download('[data-case-save]')).includes(
            'Draft ' + id + ' phase 2',
          ),
        )
    }
    assert.deepEqual(errors, [])
    assert.deepEqual(remote, [])
    results.push({
      engine: engine.name(),
      version: b.version(),
      scenarios: 6,
      offlineFiles: 6,
      cases: 40,
      errors,
      remote,
    })
  } finally {
    await b.close()
  }
}
fs.writeFileSync('evidence/workshop.json', JSON.stringify(results, null, 2))
