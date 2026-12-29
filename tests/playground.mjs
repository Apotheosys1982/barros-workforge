import { chromium, webkit } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { randomInt } from 'node:crypto'
const url = process.env.WF_PREVIEW || 'http://127.0.0.1:4840',
  out = 'evidence/playground/'
fs.mkdirSync(out, { recursive: true })
for (const engine of [chromium, webkit]) {
  const mobile = engine === webkit,
    kind = mobile ? 'mobile' : 'desktop'
  const b = await engine.launch(mobile ? {} : { channel: 'chrome' })
  const results = [],
    errors = [],
    external = [],
    warnings = []
  try {
    const p = await b.newPage({
      viewport: mobile
        ? { width: 390, height: 844 }
        : { width: 1440, height: 950 },
      isMobile: mobile,
      hasTouch: mobile,
    })
    await p.addInitScript({ path: 'node_modules/axe-core/axe.min.js' })
    p.setDefaultTimeout(6000)
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('console', (e) => {
      if (e.type() === 'error') warnings.push(e.text().slice(0, 120))
    })
    await p.route(/^https?:/, (r) => {
      const u = new URL(r.request().url())
      if (
        (url.startsWith('https')
          ? !/^https:\/\/(review009d|wf009d-(fieldnote|realty|claims|lex))--barros-workforge\.netlify\.app$/.test(
              u.origin,
            )
          : u.hostname !== '127.0.0.1' || !/^484[0-4]$/.test(u.port)) ||
        /gguf|open-worker|phone-worker|\/worker\.js/.test(u.pathname)
      ) {
        external.push(u.origin)
        return r.abort()
      }
      return r.continue()
    })
    const shot = async (name) => {
      await p.screenshot({ path: out + kind + '-' + name + '.png' })
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      )
    }
    const metrics = async (f) =>
      f.evaluate(() => ({
        loadMs: Math.round(
          performance.getEntriesByType('navigation')[0].loadEventEnd,
        ),
        heap: performance.memory?.usedJSHeapSize ?? null,
        bytes: performance
          .getEntriesByType('resource')
          .reduce((n, e) => n + e.transferSize, 0),
        overflow: document.documentElement.scrollWidth - innerWidth,
      }))
    const axe = async () =>
      p.evaluate(async () =>
        (
          await axe.run(
            { include: [['body']], exclude: [['iframe']] },
            { iframes: false, runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] },
          )
        ).violations.map((x) => [x.id, x.nodes[0].target]),
      )
    await p.goto(url + '/#chat')
    await p.waitForTimeout(350)
    await shot('start')
    await p.click('#chooseTopic')
    await p.selectOption('#chatLesson', 'WF-M03')
    await p.fill('#mentor textarea', 'Show an example')
    await p.keyboard.press('Enter')
    await p.locator('#send[aria-label="Send message"]').waitFor()
    await p.click('#chatPrefs')
    await p.check('#keep')
    await p.keyboard.press('Escape')
    await p.reload()
    await p.click('#chooseTopic')
    await p.selectOption('#chatLesson', 'WF-M03')
    assert.match(await p.innerText('[role=log]'), /Synthetic example/)
    await p.fill('#mentor textarea', 'Draft work order')
    await p.click('#send')
    await p.locator('#send[aria-label="Send message"]').waitFor()
    await p.fill('#mentor textarea', 'Sources')
    await p.click('#send')
    await p.locator('#send[aria-label="Send message"]').waitFor()
    await shot('chat')
    results.push({ id: 'chat', ...(await metrics(p)), axe: await axe() })
    await p.click('#chooseTopic')
    await p.selectOption('#chatLesson', 'WF-M16')
    assert.equal(await p.innerText('[role=log]'), '')
    await p.click('#chatPrefs')
    await p.uncheck('#keep')
    await p.keyboard.press('Escape')
    for (const [id, answer, next] of [
      ['fieldnote', 'Math 151', 'phys 195'],
      ['claims', '85.5', '3'],
      ['realty', 'hold', 'retain'],
      ['lex', 'unsupported', 'pickup scheduled'],
    ]) {
      const start = performance.now()
      await p.goto(url + '/#play-' + id)
      await p.waitForSelector('#rubric button:enabled', { timeout: 17000 })
      const f = p.frames()[1],
        btn = (name) => f.getByRole('button', { name, exact: true }).first(),
        click = (name) => btn(name).click()
      const row = {
        id,
        readyMs: Math.round(performance.now() - start),
        ...(await metrics(f)),
        axe: await axe(),
      }
      results.push(row)
      console.log(kind, id, row)
      assert.equal(p.frames().length, 2)
      const prior = errors.length
      assert.equal(
        await p.evaluate(
          () => document.querySelector('iframe').contentDocument,
        ),
        null,
      )
      await p.waitForTimeout(75)
      if (mobile && errors.length > prior) {
        const denial = errors[prior]
        assert(
          denial.includes('from accessing a frame with origin') &&
            denial.includes(new URL(f.url()).origin),
        )
        row.expectedReadDenial = errors.splice(prior, 1)[0]
      }
      await shot(id)
      if (id === 'fieldnote') {
        await f.click('#accept')
        await f.fill('textarea', 'Miramar PHYS 196')
        await f.click('#send')
        await f
          .getByText(/PHYS 195 and MATH 151/i)
          .first()
          .waitFor()
      }
      if (id === 'claims') {
        await click('Review order')
        await click('Check order')
        await f.getByText('Mismatch', { exact: true }).first().waitFor()
      }
      if (id === 'lex') {
        await click('Analysis')
        assert.match(await f.innerText('article'), /08:00/)
        await click('Timeline')
        assert.match(await f.innerText('article'), /2026-05-14/)
      }
      if (id === 'realty') {
        await click('New transaction')
        const lot = 'Lot ' + randomInt(10000, 90000)
        await f.fill('[name=name]', lot)
        await f.fill('[name=city]', 'Sample City, CA')
        await click('Create transaction')
        await f.getByText(lot, { exact: false }).first().waitFor()
      }
      const check = async (value) => {
        await p.fill('#rubric input', value)
        await p.click('#rubric button')
      }
      await check('999')
      await p.getByText(/Review the source and try/).waitFor()
      await check(answer)
      await p.waitForSelector('#transfer:visible')
      row.check = await p.innerText('#judgment')
      await p.click('#shareLab')
      await p.click('[data-suggest="Explain my result"]')
      await p.getByText(/shared check was correct/).waitFor()
      await p.click('dialog [data-act=close]')
      await p.click('#transfer')
      await check(next)
      await p.getByText(/Explain which assumption/).waitFor()
      await p.click('#toggleLab')
      if (!mobile && id !== 'fieldnote') {
        const qty = randomInt(30, 90),
          order = String(randomInt(500000, 900000))
        const lines =
          id === 'claims'
            ? [
                'PURCHASE ORDER',
                'Order ID: ' + order,
                'Customer: Lake Trading',
                'SKU: XR-98',
                'Quantity: ' + qty,
                'Unit price: 4.75',
              ]
            : id === 'realty'
              ? ['UNSIGNED DRAFT', 'Closing date: 2027-06-' + randomInt(12, 26)]
              : [
                  'Dispatch note ' + order,
                  'delivery requested',
                  'receipt pending',
                ]
        const buffer = Buffer.from(
          await p.evaluate((lines) => {
            const c = document.createElement('canvas')
            c.width = 1300
            c.height = 1000
            const g = c.getContext('2d')
            g.fillStyle = 'white'
            g.fillRect(0, 0, 1300, 1000)
            g.fillStyle = 'black'
            g.font = '48px Arial'
            lines.forEach((x, i) => g.fillText(x, 100, 140 + 110 * i))
            return c.toDataURL('image/jpeg', 0.98).split(',')[1]
          }, lines),
          'base64',
        )
        await click(
          id === 'claims'
            ? 'Upload document'
            : id === 'realty'
              ? 'Import document'
              : 'Add evidence',
        )
        if (id === 'realty') await f.selectOption('[name=kind]', 'Amendment')
        const clock = performance.now()
        await f
          .locator('input[type=file]')
          .first()
          .setInputFiles({
            name: 'Practice.jpg',
            mimeType: 'image/jpeg',
            buffer,
          })
        if (id === 'claims') {
          await f.locator('.proof pre').waitFor({ timeout: 75000 })
          row.ocrMs = Math.round(performance.now() - clock)
          assert.equal(
            await f.getByLabel('Source Quantity').inputValue(),
            String(qty),
          )
          assert.equal(
            await f.getByLabel('Order ID', { exact: true }).inputValue(),
            order,
          )
          await f.getByLabel('Entry Quantity').fill(String(qty + 7))
          await f.getByRole('checkbox', { name: /I checked/ }).check()
          await click('Add to sandbox')
          await click('Check order')
          await f.getByText('Mismatch', { exact: true }).first().waitFor()
          assert.equal(await btn('Approve simulated order').count(), 0)
          await click('Use verified values')
          await click('Approve simulated order')
          await click('Confirm approval')
          await f
            .getByText(/Approved by Sandbox reviewer/)
            .first()
            .waitFor()
        } else if (id === 'realty') {
          await f.check('[name=rights]')
          await click('Read document')
          await btn('Reject document').waitFor({ timeout: 65000 })
          row.ocrMs = Math.round(performance.now() - clock)
          assert.equal(await btn('Approve local revision').count(), 0)
          await click('Reject document')
          await click('Prepare draft')
          await f.selectOption('[name=type]', 'Missing records')
          await click('Save for review')
        } else {
          await btn('OCR text').waitFor({ timeout: 75000 })
          row.ocrMs = Math.round(performance.now() - clock)
          await click('OCR text')
          assert.match(await f.innerText('aside'), /delivery requested/i)
          await f.fill('textarea', 'delivery confirmed')
          await click('Verify quote')
          assert.doesNotMatch(await f.innerText('article'), /Exact match ·/)
          await f.fill('textarea', 'delivery requested')
          await click('Verify quote')
          await f
            .getByText(/Exact match ·/)
            .first()
            .waitFor()
          await click('Cite in draft')
          await click('Save revision')
          await click('Review export')
          await f.getByAltText('Draft PDF page 1').waitFor()
          await f.getByRole('checkbox').check()
          const dl = p.waitForEvent('download')
          await click('Download draft PDF')
          assert(fs.statSync(await (await dl).path()).size > 500)
        }
        await shot(id + '-review')
      }
      const before = f.url(),
        t = performance.now()
      await p.click('#resetLab')
      await p.waitForFunction(
        (old) =>
          document.querySelector('iframe').src.split('#')[1] !==
            old.split('#')[1] &&
          !document.querySelector('#rubric button').disabled,
        before,
      )
      row.restartMs = Math.round(performance.now() - t)
      assert(await p.isDisabled('#shareLab'))
    }
    assert.deepEqual(external, [])
    assert.deepEqual(errors, [])
  } catch (e) {
    const p = b.contexts()[0].pages()[0]
    console.log(
      'failure',
      (await p.frames().at(-1).locator('body').innerText()).slice(-580),
      warnings.slice(-3),
    )
    await p.screenshot({ path: out + 'failed.png' })
    throw e
  } finally {
    fs.writeFileSync(
      out + kind + '.json',
      JSON.stringify({ results, external, errors, warnings }, null, 2),
    )
    await b.close()
  }
}
