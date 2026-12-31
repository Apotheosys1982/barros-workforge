// Run against a local build only. A synthetic edit must round trip through
// independent file reads and a fresh browser context. Keep evidence private.
import { chromium, webkit } from 'playwright'
import assert from 'node:assert/strict'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import { macroLessons } from '../src/macro-lessons.js'
const root = new URL(process.env.WF_URL || 'http://127.0.0.1:4191/')
assert.equal(root.hostname, '127.0.0.1')
const out = process.env.WF_EVIDENCE
if (out) await mkdir(out, { recursive: true })
const { trigger, phrase } = macroLessons['WF-M04'].example
const today =
  'Keep the uncertainty visible. Café — field notes.\nAsk “what changed?” A 🧭 is optional.'
const outputs = {
  Trigger: trigger,
  Phrase: phrase,
  Current: today,
  Draft: phrase + '\n\n' + today,
}
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex')
for (const engine of [chromium, webkit]) {
  const mobile = engine === webkit
  const browser = await engine.launch(mobile ? {} : { channel: 'chrome' })
  const info = {
    engine: engine.name(),
    version: browser.version(),
    device: mobile ? '375 × 812 emulation' : 'desktop',
    clipboard: mobile ? 'unqualified' : 'write and independent readback',
    observations: {},
  }
  const open = async (route) => {
    const page = await browser.newPage({
      serviceWorkers: 'block',
      reducedMotion: 'reduce',
      ...(mobile
        ? {
            viewport: { width: 375, height: 812 },
            hasTouch: true,
            isMobile: true,
          }
        : { permissions: ['clipboard-write', 'clipboard-read'] }),
    })
    page.setDefaultTimeout(8500)
    await page.route('**/*', (r) =>
      new URL(r.request().url()).origin === root.origin
        ? r.continue()
        : r.abort(),
    )
    await page.goto(new URL('#' + route, root).href)
    return page
  }
  const act = (page, op) => page.locator('[data-studio="' + op + '"]')
  const download = async (page, key) => {
    const [file] = await Promise.all([
      page.waitForEvent('download'),
      act(page, key).click(),
    ])
    const bytes = await readFile(await file.path())
    info.observations[key] = {
      file: file.suggestedFilename(),
      sha256: digest(bytes),
      length: bytes.length,
    }
    return bytes
  }
  const exact = (received, expected) => {
    assert.deepEqual([...received], [...expected])
    assert.deepEqual(Buffer.from(received), Buffer.from(expected))
  }
  try {
    const page = await open('macro')
    await page.fill('#inputs [name=today]', today)
    exact(await page.inputValue('#inputs [name=phrase]'), phrase)
    exact(await page.textContent('#phone-preview'), outputs.Draft)
    for (const [key, expected] of Object.entries(outputs)) {
      const bytes = await download(page, 'download' + key)
      assert.deepEqual(bytes, Buffer.from(expected))
      exact(bytes.toString(), expected)
      if (!mobile) {
        await act(page, 'copy' + key).click()
        const copied = await page.evaluate(() => navigator.clipboard.readText())
        exact(copied, expected)
        info.observations['copy' + key] = { sha256: digest(copied) }
      }
    }
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth + 1,
      ),
    )
    await act(page, 'savePhrase').click()
    await page.goto(new URL('#vault', root).href)
    const body = await download(page, 'backup')
    const backup = JSON.parse(body.toString())
    assert.equal(backup.items.length, 1)
    const saved = JSON.parse(backup.items[0].body)
    assert.deepEqual(Object.keys(saved).sort(), ['phrase', 'schema', 'trigger'])
    exact(saved.phrase, phrase)
    exact(saved.trigger, trigger)
    const recovered = await open('vault')
    assert.equal(await recovered.locator('[data-studio="load:0"]').count(), 0)
    recovered.on('dialog', (d) => d.accept())
    await recovered.setInputFiles('#restore', {
      name: 'restore.json',
      mimeType: 'application/json',
      buffer: body,
    })
    const load = act(recovered, 'load:0')
    await load.locator('xpath=ancestor::details/summary').click()
    await load.click()
    exact(await recovered.inputValue('#inputs [name=phrase]'), phrase)
    exact(await recovered.inputValue('#inputs [name=trigger]'), trigger)
    assert.equal(await recovered.inputValue('#inputs [name=today]'), '')
    info.recovery =
      'fresh profile restored both fields, no current details saved'
    info.phraseCodePoints = [...phrase].length
    if (out)
      await writeFile(
        join(out, engine.name() + '-macro-roundtrip.json'),
        JSON.stringify(info, null, 2) + '\n',
      )
    console.log(info.engine, info.recovery, info.clipboard)
  } finally {
    await browser.close()
  }
}
