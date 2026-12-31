// Disclosed engineering test for scoped production and recovery.
// These cases are never a substitute for independently chosen objectives.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { chromium, webkit } from 'playwright'
const url = process.env.WF_URL || 'http://127.0.0.1:4840'
const dir = process.env.WF_EVIDENCE || 'evidence/workspace'
fs.mkdirSync(dir, { recursive: true })
for (const engine of [chromium, webkit]) {
  const phone = engine === webkit
  const b = await engine.launch(phone ? {} : { channel: 'chrome' })
  try {
    const p = await b.newPage({
      viewport: phone
        ? { width: 390, height: 844 }
        : { width: 1440, height: 900 },
      hasTouch: phone,
      isMobile: phone,
      colorScheme: phone ? 'dark' : 'light',
      reducedMotion: 'reduce',
    })
    p.setDefaultTimeout(6500)
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('request', (r) => {
      if (r.method() !== 'GET' || !r.url().startsWith(url))
        errors.push(r.method() + ' outside scope')
    })
    const shot = async (name) => {
      await p.evaluate(() => document.fonts.ready)
      await p.screenshot({
        path: dir + '/' + engine.name() + '-' + name + '.png',
      })
    }
    const type = async (q) => {
      const i = await p.locator('.from').count()
      await p.fill('#question', q)
      await p.click('#send')
      return p.innerText('#reply-' + i)
    }
    await p.goto(url + '/')
    await p.waitForSelector('#intro')
    await shot('workspace')
    await p.click('#intro a[href="#method"]')
    await p.waitForSelector('#guide-output')
    await shot('field-guide')
    await p.click('main a[href="#chat"]')
    await p.waitForSelector('#intro')
    const goal =
      'I have a rough idea for a podcast with my brother. Ask me one question first.'
    await type(goal)
    await type('We only have a phone between us. What are the tradeoffs?')
    await type('I choose short voice memos.')
    await type('Change phone to recorder.')
    await p.click('#work-jump')
    await shot('decision')
    const records = {}
    for (const action of [
      'review',
      'work-order',
      'skill',
      'check',
      'context',
      'resume',
    ]) {
      const i = await p.locator('.from').count()
      await p.click('[data-produce="' + action + '"]')
      const section = p.locator('#reply-' + i).locator('..')
      const [file] = await Promise.all([
        p.waitForEvent('download'),
        section.locator('[data-file]').click(),
      ])
      const body = fs.readFileSync(await file.path(), 'utf8')
      assert.match(body, /recorder/i)
      assert.doesNotMatch(body, /\bphone\b/i)
      assert.match(body, /voice memos/i)
      records[action] = { name: file.suggestedFilename(), body }
      if (action === 'skill') {
        await section.locator('[data-edit-work]').click()
        await p.fill('#thread-transfer', body + '\nUse a pseudonym.')
        const [edited] = await Promise.all([
          p.waitForEvent('download'),
          p.click('#save-transfer'),
        ])
        assert.equal(
          fs.readFileSync(await edited.path(), 'utf8'),
          body + '\nUse a pseudonym.',
        )
        await p.keyboard.press('Escape')
      }
    }
    assert.equal(new Set(Object.values(records).map((x) => x.body)).size, 6)
    await p.locator('.from').last().scrollIntoViewIfNeeded()
    await shot('resume')
    await p.click('#prefs')
    const [copy] = await Promise.all([
      p.waitForEvent('download'),
      p.click('#archive'),
    ])
    const recovered = fs.readFileSync(await copy.path())
    await p.keyboard.press('Escape')
    await p.click('#fresh')
    assert.equal(await p.locator('[data-produce]').count(), 0)
    await p.click('#prefs')
    p.once('dialog', (d) => d.accept())
    await p.setInputFiles('#load-chat', {
      name: 'restore.json',
      mimeType: 'application/json',
      buffer: recovered,
    })
    await p.waitForSelector('#reply-9')
    assert.match(await p.innerText('#reply-9'), /recorder/)
    assert.deepEqual(errors, [])
    fs.writeFileSync(
      dir + '/' + engine.name() + '-handoffs.json',
      JSON.stringify(records, null, 2),
    )
    console.log(
      engine.name(),
      b.version(),
      Object.keys(records).length,
      'distinct files, edit, reset and replay',
    )
  } finally {
    await b.close()
  }
}
