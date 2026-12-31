import { webkit } from 'playwright'
import assert from 'node:assert/strict'
const origin = process.env.WF_URL || 'https://barros-workforge.netlify.app'
const b = await webkit.launch()
try {
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  })
  const requests = []
  p.on('request', (r) => requests.push(r.url()))
  await p.goto(origin, { waitUntil: 'networkidle' })
  await p.tap('.hero .primary')
  await p.tap('main [href="#practice"].primary')
  await p.fill('[name=gap]', '2')
  await p.tap('footer [data-act=settings]')
  await p.tap('[data-act=save]')
  await p.keyboard.press('Escape')
  await p.context().setOffline(true)
  await assert.rejects(p.reload({ timeout: 5000 }))
  await p.context().setOffline(false)
  await p.goto(origin + '/#practice', { waitUntil: 'networkidle' })
  assert.equal(await p.inputValue('[name=gap]'), '2')
  assert(
    !requests.some((url) => /huggingface|hf\.co|\.wasm|worker\.js/.test(url)),
  )
  console.log(
    'Touch navigation and interrupted reload recovery passed, no model requests.',
  )
} finally {
  await b.close()
}
