import { chromium, webkit } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { parse } from 'yaml'
const base = process.env.WF_URL || 'http://127.0.0.1:4840'
const folder = path.resolve(process.env.WF_EVIDENCE || 'evidence/packets')
fs.mkdirSync(folder, { recursive: true })
for (const engine of [chromium, webkit]) {
  const phone = engine === webkit,
    b = await engine.launch(phone ? {} : { channel: 'chrome' })
  try {
    const p = await b.newPage({
      viewport: phone
        ? { width: 390, height: 844 }
        : { width: 1250, height: 860 },
      isMobile: phone,
      hasTouch: phone,
      reducedMotion: 'reduce',
    })
    const prefix = path.join(folder, engine.name() + '-')
    const errors = []
    p.setDefaultTimeout(7000)
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('request', (r) => {
      if (
        r.method() !== 'GET' ||
        /gguf|huggingface|params_shard|wllama|webllm/i.test(r.url())
      )
        errors.push(r.url())
    })
    await p.goto(base + '/#structured')
    await p.waitForSelector('#machine-yaml')
    await p.screenshot({ path: prefix + 'structured.png' })
    const save = async (selector, file) => {
      const [d] = await Promise.all([
        p.waitForEvent('download'),
        p.locator(selector).last().click(),
      ])
      await d.saveAs(prefix + file)
      return fs.readFileSync(prefix + file, 'utf8')
    }
    const original = await save(
      '[data-save-packet=machine-yaml]',
      'original.yaml',
    )
    await p.click('[data-packet-example]')
    await p.click('#send')
    await p.waitForSelector('#reply-0')
    const own = await save('[data-file]', 'from-conversation.yaml')
    assert.equal(original, own)
    const yaml = parse(own)
    assert.equal(yaml.authority.execution, false)
    assert.match(yaml.source.chapter, /WF-M12/)
    assert.equal(yaml.version, 1)
    await p.click('#fresh')
    await p.setInputFiles('#open-packet', prefix + 'original.yaml')
    await p.waitForSelector('#reply-0')
    await p.click('[data-packet-revision]')
    await p.click('#send')
    await p.waitForSelector('#reply-1')
    const changed = await save('[data-file]', 'revision.yaml')
    assert.equal(
      changed,
      await save('[data-save-packet=machine-revision]', 'lesson-revision.yaml'),
    )
    const after = parse(changed)
    assert.equal(after.version, 2)
    assert.equal(after.context.request, yaml.context.request)
    assert.match(after.objective.amendments[0], /r4.*21/)
    await p.screenshot({ path: prefix + 'packet-revision.png' })
    await p.setInputFiles('#open-packet', {
      name: 'changed.yaml',
      buffer: Buffer.from(
        changed.replace('execution: false', 'execution: true'),
      ),
      mimeType: 'text/plain',
    })
    await p.waitForFunction(() =>
      document.querySelector('#packet-status').innerText.includes('Could not'),
    )
    assert.equal(await p.locator('.from').count(), 2)
    await p.goto(base + '/#WF-M01')
    await p.waitForSelector('[data-reader="WF-M01"]')
    await p.click('#prefs')
    await p.setInputFiles('#load-packet', prefix + 'revision.yaml')
    await p.waitForFunction(() =>
      document.querySelector('#chat-note').innerText.includes('Could not'),
    )
    assert.equal(await p.locator('.from').count(), 0)
    assert.deepEqual(errors, [])
    console.log(
      engine.name(),
      'two lesson versions matched live exports, reopened v1, preserved r3 and r4, refused authority and chapter substitution',
    )
  } finally {
    await b.close()
  }
}
