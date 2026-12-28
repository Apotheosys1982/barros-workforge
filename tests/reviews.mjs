import { chromium, webkit } from 'playwright'
import assert from 'node:assert/strict'
import { readFileSync, mkdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
const phone = process.env.WF_PHONE === '1'
const url = process.env.WF_PREVIEW || 'http://127.0.0.1:4840',
  b = phone
    ? await webkit.launch()
    : await chromium.launch({ channel: 'chrome' }),
  p = await b.newPage(
    phone
      ? {
          isMobile: true,
          hasTouch: true,
          viewport: { width: 390, height: 844 },
        }
      : {},
  )
mkdirSync('evidence/closure', { recursive: true })
p.setDefaultTimeout(12000)
try {
  for (const id of process.argv.length > 2
    ? process.argv.slice(2)
    : ['claims', 'lex', 'realty', 'fieldnote']) {
    await p.goto(url + '/#play-' + id)
    await p.waitForSelector('#rubric button:enabled')
    const f = p.frames()[1],
      click = (name) =>
        f.getByRole('button', { name, exact: true }).first().click()
    await p.click('#casework summary')
    await p.click('#newCase')
    const check = async (a, d) => {
      await p.fill('[name=finding]', a)
      await p.fill('[name=decision]', d)
      await p.fill(
        '#caseForm textarea',
        'Synthetic reviewer trial. Verify the source and check for superseding evidence.',
      )
      await p.click('#caseForm button.primary')
      await p.waitForFunction(
        () => document.getElementById('verdict').textContent !== '',
      )
      return p.innerText('#verdict')
    }
    assert.match(await check('wrong', 'wrong'), /not observed/)
    let answer,
      decision,
      hash = 'catalog'
    if (id === 'fieldnote') {
      await f.click('#accept')
      await f.fill('textarea', 'Miramar MATH 151 prerequisite?')
      await f.click('#send')
      await f
        .getByText(/Prerequisite MATH 150/)
        .first()
        .waitFor()
      answer = 'MATH 150'
      decision = 'unverified'
    } else {
      const dl = p.waitForEvent('download')
      await p.click('#getSource')
      const file = await (await dl).path()
      hash = createHash('sha256').update(readFileSync(file)).digest('hex')
      const source = execFileSync('tesseract', [file, 'stdout'], {
        encoding: 'utf8',
      })
      console.log(source)
      if (id === 'realty')
        await f
          .getByText(/1840 Ridgeline/)
          .first()
          .click()
      await click(
        {
          claims: 'Upload document',
          realty: 'Import document',
          lex: 'Add evidence',
        }[id],
      )
      if (id === 'realty') await f.selectOption('[name=kind]', 'Amendment')
      await f
        .locator('input[type=file]')
        .first()
        .setInputFiles({
          name: 'case.jpg',
          mimeType: 'image/jpeg',
          buffer: readFileSync(file),
        })
      if (id === 'claims') {
        await f.locator('.proof pre').waitFor({ timeout: 65000 })
        const count = (await p.innerText('#task')).match(/quantity to (\d+)/)[1]
        await f.getByLabel('Entry Quantity').fill(count)
        await f.getByRole('checkbox', { name: /I checked/ }).check()
        await click('Add to sandbox')
        await click('Check order')
        answer = String(
          (Number(count) - Number(source.match(/Quantity: (\d+)/)[1])) * 8.5,
        )
        decision = 'hold'
      } else if (id === 'realty') {
        await f.check('[name=rights]')
        await click('Read document')
        await f
          .getByText(/Unsigned draft held/)
          .first()
          .waitFor({ timeout: 65000 })
        answer = source.match(/2027-03-\d+/g).join(', ')
        decision = 'retain'
      } else {
        await f
          .getByRole('button', { name: 'OCR text' })
          .first()
          .waitFor({ timeout: 65000 })
        await click('OCR text')
        answer = source.match(/Pickup scheduled for .+\./)[0]
        decision = 'unsupported'
        await f.fill('textarea', answer)
        await click('Verify quote')
        await f
          .getByText(/Exact match ·/)
          .first()
          .waitFor()
      }
    }
    if (id === 'lex') await p.click('#caseHint')
    console.log(id, answer, decision)
    assert.match(await check('wrong', 'wrong'), /Recheck/)
    assert.match(await check(answer, decision), /both fields match/)
    const saved = p.waitForEvent('download')
    await p.click('#report')
    const record = JSON.parse(readFileSync(await (await saved).path()))
    assert.equal(record.source, hash)
    assert.equal(record.hintRequested, id === 'lex')
    assert.equal(record.humanAssessment, 'pending')
    console.log(record)
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    )
    await p.screenshot({
      path: 'evidence/closure/' + (phone ? 'mobile-' : '') + id + '-case.png',
    })
    if (id !== 'fieldnote') {
      await p.click('#newCase')
      assert.match(await check(answer, decision), /not observed/)
    }
    await p.click('#resetLab')
    assert(await p.isHidden('#report'))
  }
} finally {
  await b.close()
}
