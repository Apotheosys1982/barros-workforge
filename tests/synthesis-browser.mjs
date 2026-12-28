import { chromium, webkit } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { begin, advance } from '../src/synthesis.js'
import { answers } from './synthesis-input.mjs'
const origin = process.env.WF_URL || 'http://127.0.0.1:4297',
  dir = 'evidence/synthesis/'
fs.mkdirSync(dir, { recursive: true })
for (const engine of [chromium, webkit]) {
  const mobile = engine === webkit,
    name = engine.name()
  const b = await engine.launch(mobile ? {} : { channel: 'chrome' })
  const p = await b.newPage({
    viewport: { width: mobile ? 390 : 1440, height: 920 },
    isMobile: mobile,
    hasTouch: mobile,
    reducedMotion: 'reduce',
  })
  try {
    p.setDefaultTimeout(4500)
    const unexpected = [],
      errors = []
    p.on('dialog', (d) => d.accept())
    p.on('pageerror', (err) => errors.push(err.message))
    await p.addInitScript({ path: 'node_modules/axe-core/axe.min.js' })
    await p.route(/^https?:/, (r) => {
      const u = new URL(r.request().url())
      if (u.origin !== origin || /worker|wasm|gguf/.test(u.pathname)) {
        unexpected.push(u.origin)
        return r.abort()
      }
      return r.continue()
    })
    const click = (key) => p.click('[data-syn=' + key + ']')
    async function download(key) {
      const [dl] = await Promise.all([p.waitForEvent('download'), click(key)])
      return fs.readFileSync(await dl.path(), 'utf8')
    }
    const open = async (label) => {
      const t = p.locator('#syn details').filter({ hasText: label }).last()
      if (!(await t.evaluate((x) => x.open)))
        await t.locator('summary').first().click()
    }
    const upload = (id, text) =>
      p.setInputFiles('#syn-' + id, {
        name: 'draft.txt',
        mimeType: 'text/plain',
        buffer: Buffer.from(text),
      })
    await p.goto(origin + '/#studios', { waitUntil: 'networkidle' })
    await p.locator('main [href="#synthesis"]').first().focus()
    await p.keyboard.press('Enter')
    await p.waitForSelector('#syn-form')
    const check = async () => {
      const result = await p.evaluate(async () =>
        (await axe.run('#syn')).violations.map((v) => [
          v.id,
          v.nodes.slice(0, 2).map((n) => n.target),
        ]),
      )
      console.log(name, 'axe', JSON.stringify(result))
      assert.deepEqual(result, [])
    }
    await check()
    if (!mobile) {
      await p.click('header [data-act=theme]')
      await check()
      await p.evaluate(() => (document.documentElement.style.fontSize = '200%'))
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      )
      await p.evaluate(() => (document.documentElement.style.fontSize = ''))
    }
    await p.screenshot({ path: dir + name + '.png' })
    for (const width of [320, 360, 390, 650, 768, 1024, 1081, 1440]) {
      await p.setViewportSize({ width, height: 830 })
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        String(width),
      )
    }
    await p.setViewportSize({ width: mobile ? 390 : 1440, height: 920 })
    await open('Optional local assistance')
    await p.fill('#syn-excerpt', 'How do I distinguish advice from permission?')
    await click('help')
    assert.match(await p.innerText('#syn-tip'), /Offline guide/)
    await click('reject')
    for (const i of [0, 1]) {
      await p.selectOption('#syn-case', String(i))
      await p.context().setOffline(true)
      let s = begin(i, 'guided')
      for (let j = 0; j < 9; j++) {
        const values = answers(s)
        if (j === 3) {
          const copies = []
          for (let n = 0; n < 3; n++) copies.push(await download('packet'))
          assert.equal(new Set(copies).size, 1)
          assert.equal(copies[0], s.packet)
          if (i === 0) {
            await click('compare')
            await p.waitForSelector('[name=b]')
            assert.equal(await p.inputValue('[name=b]'), s.packet)
            await p.goBack()
            await p.waitForSelector('#syn-form')
          }
        }
        if (j === 4) {
          await p.screenshot({ path: dir + name + '-case' + i + '.png' })
          await check()
        }
        if (j === 8) {
          if (i === 0) {
            await click('orchestration')
            await p.waitForSelector('[name=permission]')
            assert.equal(await p.inputValue('[name=permission]'), 'Hold')
            await p.goBack()
            await p.waitForSelector('#syn-form')
          }
          const yaml = await download('order')
          assert(
            yaml.includes(values.revision.split('/')[0]) &&
              yaml.includes('effects: []'),
          )
          await upload('verify', yaml + 'x')
        }
        for (const [key, v] of Object.entries(values)) {
          const t = p.locator('#syn-form [name="' + key + '"]')
          if (['revision', 'fingerprint'].includes(key)) continue
          if (await t.evaluate((n) => n.tagName === 'SELECT'))
            await t.selectOption(v)
          else await t.fill(v)
        }
        const submit = () => p.click('#syn-form .primary')
        if (j === 8) {
          await submit()
          await p.getByText(/File differs/).waitFor()
          await upload('verify', await download('order'))
          values.fileHash = s.manifest.sha256
        }
        await submit()
        try {
          await p.waitForFunction(
            (n) =>
              document
                .querySelector('.syn-strip strong')
                .innerText.startsWith(n + ' of'),
            j + 1,
            { timeout: 2000 },
          )
        } catch (err) {
          console.log(j, await p.innerText('#syn-status'))
          throw err
        }
        s = await advance(s, values)
      }
      await open('Save or recover')
      const raw = await download('save')
      fs.writeFileSync(dir + name + i + '.json', raw)
      await p.context().setOffline(false)
      await p.reload({ waitUntil: 'networkidle' })
      await open('Save or recover')
      await upload('restore', raw)
      await click('restore')
      await p.getByText('Review your evidence', { exact: true }).waitFor()
      await open('Save or recover')
      await upload('restore', raw + ' ')
      await click('restore')
      await p.getByText(/Checkpoint bytes changed/).waitFor()
      assert.equal(raw, await download('save'))
      await open('History and revisions')
      await click('edit1')
      await p.getByText('2 / Context', { exact: true }).waitFor()
      assert.equal(await p.locator('[data-syn=order]').count(), 0)
      console.log(
        name,
        'S' + (i + 1),
        'PASS offline, three packets, changed YAML refusal, download, reload, restore, tamper and revise',
      )
    }
    await p.selectOption('#syn-mode', '1')
    let manual = begin(1, 'byom')
    for (let j = 0; j < 3; j++) {
      const values = answers(manual)
      for (const [k, v] of Object.entries(values)) {
        const input = p.locator('#syn-form [name=' + k + ']')
        if (await input.evaluate((n) => n.tagName === 'SELECT'))
          await input.selectOption(v)
        else await input.fill(v)
      }
      await p.click('#syn-form .primary')
      manual = await advance(manual, values)
    }
    await p.waitForSelector('#syn-response')
    await upload('response', '<script>bad</script>')
    await p.getByText(/Use plain fictional text/).waitFor()
    assert.equal(await p.inputValue('[name=text]'), '')
    for (let n = 0; n < 2; n++) {
      await p.fill('[name=provider]', 'Shared provider')
      await p.fill('[name=model]', 'Engine ' + n)
      await p.fill('[name=assumptions]', 'One registry')
      await p.fill('[name=packet]', manual.hash)
      await p.selectOption('[name=attest]', 'I attest to separate receipt')
      await upload(
        'response',
        JSON.stringify({
          text: 'Request a separate review of device results.',
        }),
      )
      await p.waitForFunction(() =>
        document.querySelector('[name=text]').value.startsWith('Request'),
      )
      await p.click('#syn-form .primary')
      await p.waitForFunction(
        (n) =>
          document
            .querySelector('.syn-strip')
            .innerText.includes(n + '/3 replies'),
        n + 1,
      )
      assert.equal(await p.locator('.syn-replies').count(), 0)
    }
    await p.selectOption('[name=status]', 'Unavailable')
    await p.click('#syn-form .primary')
    await p.getByText(/Repeated content/).waitFor()
    assert.match(await p.innerText('.syn-strip'), /2\/3 replies · partial/)
    console.log(
      name,
      'manual PASS hidden replies, markup rejection, JSON, same provider, duplicate and missing slot',
    )
    assert.deepEqual(errors, [])
    assert.deepEqual(unexpected, [])
  } finally {
    await b.close()
  }
}
