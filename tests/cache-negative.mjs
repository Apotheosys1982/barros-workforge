import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { profiles } from '../src/intelligence.js'
import files from '../../workforge-owners/fieldnote/src/qwen-assets.json' with { type: 'json' }
const b = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-webgpu'],
})
const p = await b.newPage({ serviceWorkers: 'block' }),
  origin = 'http://127.0.0.1:4840',
  blocked = []
try {
  await p.route(/^https?:/, (r) => {
    const u = new URL(r.request().url())
    if (u.origin === origin) return r.continue()
    blocked.push(u.origin)
    return r.abort()
  })
  await p.goto(origin + '/#chat')
  await p.evaluate(async ({ gpu, cpu }) => {
    const folder = await (
      await navigator.storage.getDirectory()
    ).getDirectoryHandle('cache', { create: true })
    const w = await (
      await folder.getFileHandle(cpu.file, { create: true })
    ).createWritable()
    await w.write('interrupted')
    await w.close()
    await (
      await caches.open(gpu.caches[0])
    ).put(gpu.base + 'mlc-chat-config.json', new Response('damaged'))
  }, profiles)
  const panel = async () => {
    await p.click('#setup')
    await p.waitForSelector('#available h3')
  }
  await panel()
  assert.equal(await p.locator('[data-model=cache]').count(), 0)
  console.log(
    'Incomplete CPU/GPU caches require consent',
    await p.innerText('#available'),
  )
  p.on('dialog', (d) => d.accept())
  async function remove(id) {
    await p.click('[data-model=remove][data-profile=' + id + ']')
    await p.waitForFunction(() =>
      document.querySelector('#model-status').textContent.includes('Removed'),
    )
    await p.keyboard.press('Escape')
  }
  await remove('cpu')
  await p.evaluate(
    async ({ files, gpu }) => {
      for (const [name, [size]] of Object.entries(files)) {
        const store = await caches.open(
          gpu.caches[
            name === 'wasm' ? 1 : name === 'mlc-chat-config.json' ? 0 : 2
          ],
        )
        await store.put(
          name === 'wasm' ? gpu.lib : gpu.base + name,
          new Response(new Uint8Array(size < 5000 ? size : 1)),
        )
      }
    },
    { files, gpu: profiles.gpu },
  )
  await panel()
  await p.click('[data-model=cache][data-profile=gpu]', { timeout: 5000 })
  await p.waitForTimeout(2500)
  console.log('After verification', await p.innerText('#model-status'))
  await p.waitForFunction(
    () =>
      document
        .querySelector('#model-status')
        .textContent.includes('The guide is available'),
    null,
    { timeout: 15000 },
  )
  console.log(await p.innerText('#model-status'))
  await p.keyboard.press('Escape')
  await panel()
  assert.equal(await p.locator('[data-model=cache]').count(), 0)
  await remove('gpu')
  assert.equal(
    await p.evaluate(
      async (gpu) => (await caches.keys()).some((k) => gpu.caches.includes(k)),
      profiles.gpu,
    ),
    false,
  )
  assert.deepEqual(blocked, [])
  console.log('Disposable cache removal verified. No external requests.')
} finally {
  await b.close()
}
