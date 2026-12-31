import { chromium, webkit } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const target = process.env.WF_URL || 'http://127.0.0.1:4951'
assert.equal(new URL(target).hostname, '127.0.0.1')
const evidence = process.env.WF_EVIDENCE
if (evidence) fs.mkdirSync(evidence, { recursive: true })
for (const engine of [webkit, chromium]) {
  const b = await engine.launch(engine === webkit ? {} : { channel: 'chrome' })
  try {
    const page = await b.newPage({
      viewport: engine === webkit ? { width: 320, height: 708 } : { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    })
    const errors = []
    page.setDefaultTimeout(4500)
    page.on('pageerror', (err) => errors.push(err.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    page.on('dialog', (d) => d.accept())
    await page.goto(new URL('/#studio/project', target).href)
    const s = (selector) => page.locator(selector)
    for (const type of ['calculation', 'macro', 'instruction']) {
      if (type !== 'calculation') await s('.pj summary').filter({ hasText: 'New project' }).click()
      const newForm = s('[data-pj-form=new]'),
        f = s('[data-pj-form=edit]')
      await newForm.locator('textarea').fill('A synthetic ' + type + '<i> plain</i>')
      await newForm.locator('select').selectOption(type)
      await newForm.locator('button').click()
      await page.waitForFunction(
        (t) => document.querySelector('[data-pj-form=edit] textarea[name=objective]')?.value.includes(t),
        type,
      )
      await f.getByText('Worked examples', { exact: true }).click()
      assert(await s('[data-pj-mode=worked]').isVisible())
      await f.getByText('Independent', { exact: true }).click()
      assert(!(await s('[data-pj-mode=worked]').isVisible()))
      await f.locator('[name=positive]').fill('Two sets of 3')
      await f.locator('[name=negative]').fill('One fewer')
      if (type === 'calculation') {
        await f.locator('[name=content]').fill('design | 2 | 3')
        await f.locator('[name=expected]').fill('5')
        await f.locator('[value=check]').click()
        await page.waitForSelector('#pj-results')
        assert((await s('#pj-results').innerText()).includes('6.00'))
        await f.locator('[name=expected]').fill('6')
      } else if (type === 'macro') {
        await s('[data-project=macro-sample]').click()
        await s('[data-project=macro-copy]').click()
        assert.equal((await f.locator('[name=content]').inputValue()).length, 1300)
      } else {
        await f.locator('[name=constraints]').fill('Do not contact')
        await s('[data-project=compile]').click()
      }
      await f.locator('[value=check]').click()
      await page.waitForSelector('[data-pj-form=review] option[value=pass]', { state: 'attached' })
      if (evidence) await page.screenshot({ path: evidence + '/' + engine.name() + '-' + type + '.png' })
      await s('[name=finding]').selectOption('pass')
      await s('[name=rationale]').fill('Compared two source copies.')
      await s('[value=review]').click()
      await s('#pj-results').getByText('Compared two source copies.').waitFor()
      const [file] = await Promise.all([page.waitForEvent('download'), s('[data-project=file]').click()])
      const content = fs.readFileSync(await file.path(), 'utf8')
      assert.equal(content, await s('#pj-results pre').textContent())
      assert.equal(await s('.pj i').count(), 0)
      await s('[data-pj-file]').setInputFiles(await file.path())
      await page.waitForFunction(() =>
        document.querySelector('[data-pj-match]')?.textContent.includes('Exact byte'),
      )
      await page.reload()
      await s('#pj-results').getByText('Compared two source copies.').waitFor()
      assert.equal(content, await s('#pj-results pre').textContent())
      console.log(
        engine.name(),
        type,
        file.suggestedFilename(),
        content.length,
        await page.evaluate(() => [
          innerWidth,
          document.documentElement.scrollWidth,
          document.querySelector('.pj').clientWidth,
          document.querySelector('.pj').scrollWidth,
        ]),
        errors,
      )
    }
    assert.equal(errors.length, 0)
  } finally {
    await b.close()
  }
}
