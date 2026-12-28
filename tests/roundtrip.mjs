import fs from 'node:fs'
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
const dir = 'evidence/roundtrip/'
mkdirSync(dir, { recursive: true })
const sha = (data) => createHash('sha256').update(data).digest('hex')
const artifacts = []
const save = (name, data) => {
  fs.writeFileSync(dir + name, data)
  assert(data.equals(readFileSync(dir + name)))
  artifacts.push({ name, bytes: data.length, sha256: sha(data) })
}
const getFile = async (selector, name) => {
  const pending = p.waitForEvent('download')
  await p.click(selector)
  const file = await pending
  const bytes = readFileSync(await file.path())
  save(name, bytes)
  return bytes
}
const cdp = await b.newBrowserCDPSession()
const usage = {}
let active = 'host',
  reading = false
const sampling = setInterval(async () => {
  if (reading) return
  reading = true
  const id = active
  try {
    const { processInfo } = await cdp.send('SystemInfo.getProcessInfo')
    const rss = execFileSync(
      'ps',
      ['-o', 'rss=', '-p', processInfo.map((x) => x.id).join(',')],
      { encoding: 'utf8' },
    )
      .trim()
      .split(/\s+/)
      .reduce((sum, n) => sum + Number(n), 0)
    const row = (usage[id] ??= { peakKiB: 0, samples: 0 })
    row.peakKiB = Math.max(row.peakKiB, rss)
    row.samples++
  } catch {
  } finally {
    reading = false
  }
}, 350)
const issues = [],
  blocked = []
p.setDefaultTimeout(18000)
await p.route('**/*', (route) => {
  const u = new URL(route.request().url())
  if (
    ['data:', 'blob:'].includes(u.protocol) ||
    [
      url,
      ...['fieldnote', 'claims', 'realty', 'lex'].map((id, i) =>
        url.startsWith('https')
          ? 'https://wf009c-' + id + '--barros-workforge.netlify.app'
          : 'http://127.0.0.1:' + (4841 + i),
      ),
    ].includes(u.origin)
  )
    return route.continue()
  blocked.push(u.origin)
  return route.abort()
})

p.setDefaultTimeout(12000)
try {
  for (const id of process.argv.length > 2
    ? process.argv.slice(2)
    : ['claims', 'lex', 'realty', 'fieldnote']) {
    active = id
    const started = Date.now()
    await p.goto(url + '/#play-' + id)
    await p.waitForSelector('#rubric button:enabled')
    const f = p.frames()[1],
      click = (name) =>
        f.getByRole('button', { name, exact: true }).first().click()
    const body = () => f.innerText('body')
    const btn = (name) => f.getByRole('button', { name, exact: true }).first()
    const upload = async (value) => {
      const pending = p.waitForEvent('filechooser')
      const input = f.locator('input[type=file]').first()
      if (await input.isVisible()) await input.click()
      else await input.evaluate((el) => el.click())
      await (await pending).setFiles(value)
    }
    const share = async (value, status) => {
      await p.fill('#rubric input', value)
      await p.click('#rubric button')
      await p.waitForSelector('#shareLab:enabled')
      await p.click('#shareLab')
      await p.click('[data-suggest="Explain my result"]')
      await p.getByText(/shared check was correct/).waitFor()
      const response = await p.innerText('[role=log]')
      assert(response.includes('sharing was ' + status))
      console.log(id, 'Mentor', response)
      await p.click('dialog [data-act=close]')
    }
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
      save(id + '.jpg', readFileSync(file))
      assert.equal(sha(await getFile('#getSource', id + '-retry.jpg')), hash)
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
      if (id === 'realty') {
        await upload([])
        assert.equal(await f.locator('[name=file]').inputValue(), '')
        await upload({
          name: 'invalid.jpg',
          mimeType: 'image/jpeg',
          buffer: Buffer.from('synthetic invalid input'),
        })
        await f.check('[name=rights]')
        await click('Read document')
        await f
          .getByText(/File signature does not match/)
          .first()
          .waitFor()
        console.log('Cancelled selection, invalid file refused')
      }
      const image = {
        name: 'case.jpg',
        mimeType: 'image/jpeg',
        buffer: readFileSync(file),
      }
      await upload(image)
      const clock = Date.now()
      if (id === 'claims') {
        await f.locator('.proof pre').waitFor({ timeout: 65000 })
        const qty = source.match(/Quantity: (\d+)/)[1]
        assert.equal(await f.getByLabel('Source Quantity').inputValue(), qty)
        assert.equal(
          await f.getByLabel('Source Unit price').inputValue(),
          '8.50',
        )
        assert.equal(
          await f.getByLabel('Source Product code').inputValue(),
          'XM-4',
        )
        const count = (await p.innerText('#task')).match(/quantity to (\d+)/)[1]
        await f.getByLabel('Entry Quantity').fill(count)
        await f.getByRole('checkbox', { name: /I checked/ }).check()
        await click('Add to sandbox')
        await click('Check order')
        answer = String(
          (Number(count) - Number(source.match(/Quantity: (\d+)/)[1])) * 8.5,
        )
        decision = 'hold'
        assert((await body()).includes('$' + (Number(qty) * 8.5).toFixed(2)))
        assert((await body()).includes('$' + (Number(count) * 8.5).toFixed(2)))
        assert((await body()).includes('Value difference\n$' + answer))
        assert.equal(await btn('Approve simulated order').count(), 0)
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
        await f.fill('textarea', 'Parcel delivered and signed.')
        await click('Verify quote')
        assert.doesNotMatch(await f.innerText('article'), /Exact match ·/)
        await f.fill('textarea', answer)
        await click('Verify quote')
        await f
          .getByText(/Exact match ·/)
          .first()
          .waitFor()
      }
    }
    console.log(id, 'through source check ms', Date.now() - started)
    if (id === 'lex') await p.click('#caseHint')
    console.log(id, answer, decision)
    assert.match(await check('wrong', 'wrong'), /Recheck/)
    assert.match(await check(answer, decision), /both fields match/)
    const saved = p.waitForEvent('download')
    await p.click('#report')
    const bytes = readFileSync(await (await saved).path())
    save(id + '-review.json', bytes)
    const record = JSON.parse(bytes)
    assert.deepEqual(record.checks, [true, true])
    assert.equal(record.app, id)
    assert.equal(record.finding, answer)
    assert.equal(record.decision, decision)
    assert.equal(record.revision, new URL(f.url()).hash.slice(1))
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
    if (id === 'claims') {
      await share('85.5', 'mismatch')
      await click('Use verified values')
      await click('Approve simulated order')
      await click('Confirm approval')
      await f
        .getByText(/Approved by Sandbox reviewer/)
        .first()
        .waitFor()
      await share('85.5', 'approved')
    } else if (id === 'realty') {
      const inspectDB = () =>
        f.evaluate(
          () =>
            new Promise((ok, no) => {
              const req = indexedDB.open('RealtyForge-evaluation-1')
              req.onsuccess = () => {
                const r = req.result
                  .transaction('workspaces')
                  .objectStore('workspaces')
                  .get(localStorage.getItem('rf-key') || 'active')
                r.onsuccess = () => {
                  req.result.close()
                  ok(r.result)
                }
              }
              req.onerror = no
            }),
        )

      const original = (await inspectDB()).deals[0].closing
      assert.equal(await btn('Approve local revision').count(), 0)
      assert((await body()).includes('Multiple values for closing'))
      await share('hold', 'unknown')
      await click('Reject document')
      await f.locator('dialog[open]').waitFor({ state: 'hidden' })
      const before = await inspectDB()
      assert.equal(before.deals[0].closing, original)
      const buffer = Buffer.from(
        await p.evaluate(() => {
          const c = document.createElement('canvas')
          c.width = 1300
          c.height = 1000
          const g = c.getContext('2d')
          g.fillStyle = 'white'
          g.fillRect(0, 0, 1300, 1000)
          g.fillStyle = 'black'
          g.font = '48px Arial'
          ;[
            'Synthetic amendment',
            '1840 Ridgeline Dr',
            'Closing date: 2027-04-28',
            'Signed by fictional parties',
          ].forEach((line, i) => g.fillText(line, 100, 140 + 110 * i))
          return c.toDataURL('image/jpeg', 0.98).split(',')[1]
        }),
        'base64',
      )
      await click('Import document')
      await f.selectOption('[name=kind]', 'Amendment')
      save('signed.jpg', buffer)
      await upload({ name: 'signed.jpg', mimeType: 'image/jpeg', buffer })
      await f.check('[name=rights]')
      await click('Read document')
      await btn('Approve local revision').waitFor({ timeout: 65000 })
      assert.equal(
        await f.locator('dialog [name=closing]').inputValue(),
        '2027-04-28',
      )
      await f.locator('dialog input[type=checkbox]').check()
      await click('Approve local revision')
      await f.fill(
        'dialog [name=reason]',
        'Reviewed signed replacement in synthetic register',
      )
      await click('Approve local revision')
      await f.locator('dialog[open]').waitFor({ state: 'hidden' })
      const after = await inspectDB()
      const d = after.deals[0]
      console.log(
        before.rev,
        after.rev,
        d.closing,
        d.closingSource,
        after.docs.slice(0, 2).map((x) => [x.hash, x.status]),
      )
      assert.equal(d.closing, '2027-04-28')
      assert.equal(after.rev, before.rev + 2)
      assert.equal(
        after.docs[0].hash,
        createHash('sha256').update(buffer).digest('hex'),
      )
      assert.equal(after.docs[1].hash, hash)
      assert.equal(d.versions[0].closing, d.closing)
      assert.match(d.closingSource, /signed.jpg/)

      assert.equal(after.docs[0].status, 'Approved')
      assert.equal(after.docs[1].status, 'Rejected')
      assert.equal(d.closingDoc, after.docs[0].id)
      save(
        'trail.json',
        Buffer.from(
          JSON.stringify(
            {
              original,
              closing: d.closing,
              source: d.closingSource,
              rev: after.rev,
              documents: after.docs
                .slice(0, 2)
                .map(({ hash, status }) => ({ hash, status })),
            },
            null,
            2,
          ),
        ),
      )
    } else if (id === 'lex') {
      await click('Cite in draft')
      await click('Save revision')
      await click('Review export')
      await f.getByAltText('Draft PDF page 1').waitFor()
      assert(await btn('Download draft PDF').isDisabled())
      await f.getByRole('checkbox').check()
      const dl = p.waitForEvent('download')
      await click('Download draft PDF')
      const data = readFileSync(await (await dl).path())
      save('review.pdf', data)
      const text = execFileSync('pdftotext', [
        '-f',
        '1',
        '-l',
        '1',
        dir + 'review.pdf',
        '-',
      ]).toString()
      assert(text.includes(answer + ' [' + hash.slice(0, 12) + '#1]'))
      assert(!text.includes('Parcel delivered and signed.'))
      assert((await body()).includes(sha(data)))
      console.log('Recovered PDF', sha(data), text)
    } else {
      await f.locator('#send[aria-label="Send"]').waitFor()
      await f.fill(
        'textarea',
        'Miramar PHYS 196. Can I take it if I have not completed the prerequisite?',
      )
      await f.click('#send')
      await f
        .getByText(/PHYS 195 and MATH 151/)
        .first()
        .waitFor()
    }
    await p.screenshot({ path: dir + id + '.png' })
    if (id !== 'fieldnote') {
      await p.click('#newCase')
      assert.match(await check(answer, decision), /not observed/)
    }
    await p.click('#resetLab')
    assert(await p.isHidden('#report'))
    await p.reload()
    await p.waitForSelector('#rubric button:enabled')
    assert(await p.isHidden('#report'))
    await p.goto(url + '/#playground')
    await p.waitForSelector('iframe', { state: 'detached' })
    await p.waitForTimeout(750)
    console.log(
      id,
      'worker targets after exit',
      (await cdp.send('Target.getTargets')).targetInfos.filter((x) =>
        x.type.includes('worker'),
      ).length,
    )
  }
  assert.deepEqual(blocked, [])
} catch (err) {
  console.error((await p.frames().at(-1).innerText('body')).slice(-940))
  throw err
} finally {
  clearInterval(sampling)
  console.log('artifacts', artifacts, 'blocked', blocked, 'RSS KiB', usage)
  fs.writeFileSync(
    dir + 'run-' + process.argv.slice(2).join('-') + '.json',
    JSON.stringify({ artifacts, blocked, usage }, null, 2),
  )
  await b.close()
}
