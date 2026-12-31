// Run against a loopback review build only. Fresh isolated browser profiles.
import assert from 'node:assert/strict'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { chromium, webkit } from 'playwright'
import { macroLessons } from '../src/macro-lessons.js'
import { material } from '../src/uplift/learn.js'
const base = new URL(process.env.WF_URL || 'http://127.0.0.1:4951').origin
assert.equal(new URL(base).hostname, '127.0.0.1')
const out = process.env.WF_EVIDENCE
if (out) await mkdir(out, { recursive: true })
for (const engine of [chromium, webkit]) {
  const b = await engine.launch(engine === chromium ? { channel: 'chrome' } : {})
  const mobile = engine === webkit
  const p = await b.newPage({
    viewport: mobile ? { width: 320, height: 760 } : { width: 1280, height: 860 },
    hasTouch: mobile,
    isMobile: mobile,
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
  })
  const errors = []
  const log = []
  const click = (q) => (mobile ? p.tap(q) : p.click(q))
  const inspect = async (tag) => {
    const gap = await p.evaluate(() =>
      Math.max(
        document.documentElement.scrollWidth - innerWidth,
        ...Array.from(document.querySelectorAll('#scroll,.uplift,#ul-body')).map(
          (node) => node.scrollWidth - node.clientWidth,
        ),
      ),
    )
    assert.ok(gap < 2, tag + ' overflow ' + gap)
    if (out) await p.screenshot({ path: out + '/' + engine.name() + '-' + tag + '.png' })
    log.push(tag)
    console.log(engine.name(), tag)
  }
  p.on('pageerror', (e) => errors.push(e.message))
  p.setDefaultTimeout(7000)
  try {
    await p.goto(base + '/#studio/paths')
    for (let role of ['owner', 'frontline', 'builder', 'manager', 'generalist', 'facilitator', '']) {
      const selector = '[data-role-path="' + role + '"]'
      await click(selector)
      await p.waitForSelector(selector + '[aria-pressed=true]')
      if (role === 'owner') await inspect('owner')
    }
    await p.goto(base + '/#WF-M04')
    await click('.ul-lesson a[href="#studio/tutor/WF-M04"]')
    await p.waitForSelector('#learn-id')
    assert.equal(await p.inputValue('#learn-id'), 'WF-M04')
    await inspect('tutor')
    await click('summary:text("Exact macro and shortcut")')
    await click('[data-save-text=macro]')
    const expected = macroLessons['WF-M04'].example
    const draft = await p.inputValue('#learn-editor textarea')
    assert.equal(draft, expected.trigger + '\n' + expected.phrase)
    await p.fill('#learn-editor [name=tags]', 'Café, Macro')
    await click('#learn-editor [type=submit]')
    await p.waitForSelector('#learn-editor', { state: 'detached' })
    await click('.ul-tabs a[href="#studio/notes"]')
    await p.waitForSelector('[data-note-id]')
    await p.reload()
    await p.waitForSelector('[data-note-id]')
    await p.fill('#learn-search', 'caFE')
    assert.equal(await p.locator('[data-note-id]').count(), 1)
    await inspect('search')
    for (const type of ['md', 'json']) {
      const [dl] = await Promise.all([
        p.waitForEvent('download'),
        click('[data-note-file=' + type + ']'),
      ])
      const x = await readFile(await dl.path(), 'utf8')
      if (type === 'md') assert(x.includes(draft))
      else assert.equal(JSON.parse(x).notes[0].body, draft)
    }
    await click('[data-note-action=edit]')
    await p.fill('#learn-editor [name=tags]', 'Editing')
    await click('#learn-editor [type=submit]')
    await p.waitForSelector('[data-note-id] :text("Revision 2")')
    await click('[data-note-action=source]')
    await p.waitForSelector('#learn-section')
    assert.equal(await p.inputValue('#learn-section'), 'full-macro-p4')
    await p.selectOption('#learn-section', 'pascalcase')
    await p.waitForSelector('.ul-section h2:text("' + material('WF-M04', 'pascalcase').item.title + '")')
    await click('.uplift [data-discuss]')
    await p.waitForSelector('#reader-source')
    assert.equal(await p.locator('#conversation .me').count(), 0)
    assert.ok((await p.inputValue('#question')).length)
    const title = material('WF-M04', 'pascalcase').item.title
    assert.ok((await p.innerText('#reader-source')).includes(title), 'Passage missing from draft')
    await click('#send')
    await p.waitForSelector('#reply-0')
    await p.waitForSelector('#cancel', { state: 'hidden' })
    const reply = await p.innerText('#reply-0')
    assert.ok(reply.includes(title), 'Passage missing from reply')
    await inspect('discussion')
    await click('#reader-close')
    await p.waitForSelector('#reader-close', { state: 'hidden' })
    await click('.ul-lesson a[href="#studio/notes/WF-M04"]')
    p.once('dialog', (d) => d.accept())
    await click('[data-note-action=delete]')
    await p.waitForSelector('[data-note-id]', { state: 'detached' })
    assert.deepEqual(errors, [])
    console.log(engine.name(), 'paths, tutor, exact macro, downloads, scoped draft, deletion passed')
  } catch (e) {
    if (out) await p.screenshot({ path: out + '/' + engine.name() + '-failure.png' })
    console.error(errors)
    throw e
  } finally {
    if (out) await writeFile(out + '/' + engine.name() + '.json', JSON.stringify({ log, errors }))
    await b.close()
  }
}
