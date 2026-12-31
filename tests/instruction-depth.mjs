// End-to-end engineering observations only. No assertion of learner acceptance.
import { chromium, webkit } from 'playwright'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
const root = process.env.WF_URL || 'http://127.0.0.1:4191'
const out = process.env.WF_EVIDENCE || 'evidence/depth'
mkdirSync(out, { recursive: true })
for (const engine of [chromium, webkit]) {
  const mobile = engine === webkit
  const browser = await engine.launch(mobile ? {} : { channel: 'chrome' })
  const collected = {
    root,
    engine: engine.name(),
    turns: [],
    samples: [],
    errors: [],
    outbound: [],
  }
  const prefix = out + '/' + engine.name()
  try {
    const p = await browser.newPage({
      serviceWorkers: 'block',
      hasTouch: mobile,
      isMobile: mobile,
      viewport: mobile
        ? { width: 375, height: 812 }
        : { width: 1280, height: 860 },
      reducedMotion: 'reduce',
      ...(mobile ? {} : { permissions: ['clipboard-read', 'clipboard-write'] }),
    })
    p.setDefaultTimeout(8500)
    p.on('pageerror', (e) => collected.errors.push(e.message))
    p.on('request', (r) => {
      if (
        !r.url().startsWith('data:') &&
        !r.url().startsWith('blob:') &&
        (new URL(r.url()).origin !== new URL(root).origin ||
          r.method() !== 'GET')
      )
        collected.outbound.push(r.method() + ' ' + new URL(r.url()).origin)
    })
    const shot = (key) => p.screenshot({ path: prefix + '-' + key + '.png' })
    const download = async (locator) => {
      const [file] = await Promise.all([
        p.waitForEvent('download'),
        locator.click(),
      ])
      return readFileSync(await file.path(), 'utf8')
    }
    const ask = async (q, i) => {
      await p.fill('#question', q)
      await p.click('#send')
      const answer = p.locator('#reply-' + i)
      await answer.waitFor()
      await p.waitForFunction(
        () => document.querySelector('#cancel')?.hidden !== false,
      )
      const text = await answer.innerText()
      const extra = p.locator('#portable-' + i)
      const draft = (await extra.count()) ? await extra.textContent() : ''
      collected.turns.push({ q, text, draft })
      return { text, draft }
    }
    for (const id of ['WF-M06', 'WF-M39', 'WF-M04', 'WF-M05']) {
      await p.goto(new URL('/#module/' + id, root).href)
      await p.waitForSelector('[data-reader="' + id + '"] #essay-full-macro')
      const sample = p.locator('#essay-full-macro')
      const clip = async (label) => {
        const btn = sample.getByRole('button', {
          name: 'Copy ' + label,
          exact: true,
        })
        const block = await p
          .locator('#' + (await btn.getAttribute('data-copy')))
          .textContent()
        if (!mobile) {
          await btn.click()
          assert.equal(
            await p.evaluate(() => navigator.clipboard.readText()),
            block,
          )
        }
        return block
      }
      const trigger = await clip('Shortcut')
      const phrase = await clip('Phrase')
      assert.match(trigger, /^(?:@@|\/)\w{2,24}$/)
      assert.ok(phrase.length >= 1100 && phrase.length <= 1500)
      assert.ok(!/\s/.test(phrase) && !phrase.includes(trigger))
      assert.ok(phrase.split(';').length > 8)
      assert.ok(
        await sample.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      )
      const guide = await download(p.locator('.lesson-download'))
      assert.ok(guide.includes(phrase))
      collected.samples.push({ id, trigger, chars: phrase.length })
      if (id === 'WF-M04') {
        await p.locator('[data-to="essay-full-macro"]').click()
        await shot('fields')
      }
    }
    await p.goto(new URL('/#module/WF-M04', root).href)
    await p.waitForSelector('[data-reader="WF-M04"]')
    await p.click('#reader-launch')
    const intro = await ask(
      'What the heck is PascalCase? I have never heard of it.',
      0,
    )
    assert.match(intro.text, /capital/i)
    assert.match(intro.text, /without spaces/i)
    await shot('explanation')
    const first = await ask(
      'What if I want a podcast one? Never include real names.',
      1,
    )
    assert.match(first.draft, /podcast/i)
    assert.match(first.draft, /\[topic\]/)
    assert.match(first.draft, /\[audience\]/)
    const second = await ask(
      'Keep that rule but make it a two-person interview.',
      2,
    )
    assert.match(second.draft, /two-person interview/i)
    assert.match(second.draft, /never include real names/i)
    assert.equal(await download(p.locator('[data-request="2"]')), second.draft)
    if (!mobile) {
      await p.locator('[data-copy="portable-2"]').click()
      assert.equal(
        await p.evaluate(() => navigator.clipboard.readText()),
        second.draft,
      )
    }
    await shot('handoff')
    await p.locator('[data-adapt="2"]').click()
    const field = p.locator('#thread-transfer')
    assert.equal(await field.inputValue(), second.draft)
    const edit = second.draft.replace('[topic]', 'home recording')
    await field.fill(edit)
    assert.equal(await download(p.locator('#save-transfer')), edit)
    await shot('edit')
    await p.goto(new URL('/#prompts', root).href)
    await p.waitForSelector('[data-copy^="template-"]')
    const cards = p.locator('.practice-guide section')
    assert.equal(await cards.count(), 15)
    for (const card of await cards.all()) {
      assert.equal(await card.locator('blockquote').count(), 3)
      assert.equal(await card.locator('[data-copy]').count(), 3)
      const template = await card.locator('[id^="template-"]').innerText()
      assert.match(template, /\[.+?\]/)
    }
    await shot('shelf')
    await p.goto(new URL('/#coordinator', root).href)
    const guide = await ask(
      'Can you give me a dashboard prompt with blanks for my preferred AI?',
      0,
    )
    assert.match(guide.draft, /dashboard/i)
    assert.doesNotMatch(guide.draft, /podcast/i)
    assert.deepEqual(collected.errors, [])
    assert.deepEqual(collected.outbound, [])
    console.log(
      engine.name(),
      collected.samples,
      'editor, downloads and style checks passed',
    )
  } catch (e) {
    collected.errors.push(e.message)
    await browser
      .contexts()[0]
      ?.pages()[0]
      ?.screenshot({ path: prefix + '-error.png' })
    throw e
  } finally {
    writeFileSync(prefix + '.json', JSON.stringify(collected, null, 2))
    await browser.close()
  }
}
