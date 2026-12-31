// Disposable browser, real bundled Fieldnote transport and OPFS. Synthetic
// bytes only, deliberately stop before Wasm. This cannot qualify inference.
import { chromium } from 'playwright'
import { build } from 'esbuild'
import { cpuAdapter } from '../src/cpu-worker-build.mjs'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'

const origin = 'http://127.0.0.1:4238'
const data = Buffer.from('0123456789abcdef'.repeat(65536))
const prefix = 8192
const pin = {
  file: 'fixture.bin',
  id: 'fixture',
  size: data.length,
  url: origin + '/fixture.bin',
  sha: createHash('sha256').update(data).digest('hex'),
}
const fixture = {
  name: 'inert-bytes',
  setup(b) {
    b.onLoad({ filter: /\/fieldnote\/src\/phone-model\.js$/ }, () => ({
      contents: 'export const phoneModel=' + JSON.stringify(pin),
    }))
  },
}
const bundle = async (entry) =>
  (
    await build({
      entryPoints: [entry],
      nodePaths: [resolve('node_modules')],
      write: false,
      bundle: true,
      plugins: [cpuAdapter, fixture],
      globalName: 'testing',
    })
  ).outputFiles[0].text
const worker = await bundle('../workforge-owners/fieldnote/src/phone-worker.js')
const session = await bundle('src/intelligence.js')
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const ctx = await browser.newContext({ serviceWorkers: 'block' })
  const page = await ctx.newPage()
  const requests = []
  let mode = 'quota'
  await ctx.route('**/*', async (r) => {
    const url = r.request().url()
    if (url === origin + '/')
      return r.fulfill({
        contentType: 'text/html',
        body: '<title>Disposable CPU storage test</title>',
      })
    if (url === origin + '/phone-worker.js') {
      // Halt on the worker's post-integrity-check initialization message.
      const inject = `
       const send=self.postMessage.bind(self)
       self.postMessage = value => {
         send(value)
         if(value.type==='init') throw Error('fixture stops before inference')
       }
       FileSystemSyncAccessHandle.prototype.write = () => { throw new DOMException('fixture full', 'QuotaExceededError') }
     `
      return r.fulfill({
        contentType: 'text/javascript',
        body: inject + worker,
      })
    }
    requests.push([url, r.request().headers().range])
    if (url !== pin.url || mode === 'offline') return r.abort()
    if (mode === 'cancel') return
    const body = Buffer.from(data.subarray(prefix))
    if (mode === 'damage') body[9]++
    return r.fulfill({
      status: 206,
      body,
      headers: {
        'Content-Range': `bytes ${prefix}-${pin.size - 1}/${pin.size}`,
      },
    })
  })
  await page.goto(origin)
  await page.addScriptTag({ content: session })
  await page.evaluate(
    async ({ file, text }) => {
      const dir = await (
        await navigator.storage.getDirectory()
      ).getDirectoryHandle('cache', { create: true })
      const writer = await (
        await dir.getFileHandle(file, { create: true })
      ).createWritable()
      await writer.write(text)
      await writer.close()
    },
    { file: pin.file, text: data.subarray(0, prefix).toString() },
  )
  const start = (action) =>
    page.evaluate((a) => testing.start('cpu', a), action)
  const wait = (phase) =>
    page.waitForFunction(
      (pattern) => new RegExp(pattern).test(testing.state.phase),
      phase,
      { timeout: 5000 },
    )
  await start('cache')
  await wait('Incomplete cache')
  assert.equal(requests.length, 0)
  await start('download')
  await wait('stopped during integrity check')
  const events = () => page.evaluate(() => testing.state.events)
  const event = (await events()).find(
    (e) => e.phase === 'Loading · session only',
  )
  assert.equal(event.prefix, prefix)
  assert.ok((await events()).some((e) => e.phase === 'Initializing'))
  assert.deepEqual(requests, [[pin.url, 'bytes=' + prefix + '-']])
  assert.equal(
    await page.evaluate(async () => (await testing.inventory()).cpu),
    prefix,
  )
  mode = 'damage'
  await start('download')
  await wait('stopped during integrity check')
  assert.equal(
    (await events()).filter((e) => e.phase === 'Initializing').length,
    1,
  )
  mode = 'offline'
  await start('download')
  await wait('stopped during download')
  assert.equal(requests.length, 3)
  mode = 'cancel'
  const pending = page.waitForRequest(pin.url)
  await start('download')
  await pending
  await page.evaluate(() => testing.stop())
  assert.equal(await page.evaluate(() => testing.state.phase), 'Off')
  assert.equal(await page.evaluate(() => testing.state.sessionOnly), false)
  assert.equal(requests.length, 4)
  console.log(
    'Synthetic 1 MiB CPU transport • verified fallback from OPFS prefix',
    event.prefix,
    '• invalid bytes rejected • offline stopped • canceled • no automatic retries. No model inference.',
  )
} finally {
  await browser.close()
}
