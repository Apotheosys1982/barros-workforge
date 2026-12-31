import { chromium, webkit } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createHash } from 'node:crypto'
const base = new URL(process.env.WF_URL || 'http://127.0.0.1:4951').origin
assert.equal(new URL(base).hostname, '127.0.0.1')
const out = process.env.WF_EVIDENCE
if (out) fs.mkdirSync(out, { recursive: true })
const canary = 'ExampleCanary6147',
  body = ' Keep this exact. <b>Literal</b> @@Label;CheckCounts; ' + canary + '\nSecond line '
const digest = (text) => createHash('sha256').update(text).digest('hex')
for (const engine of [chromium, webkit]) {
  const browser = await engine.launch(engine === webkit ? {} : { channel: 'chrome' })
  const log = {
    engine: engine.name(),
    version: browser.version(),
    network: [],
    channels: [],
    errors: [],
    requests: 0,
  }
  let p
  const shot = async (name) => {
    if (out) await p.screenshot({ path: out + '/' + engine.name() + '-' + name + '.png' })
  }
  async function fresh() {
    const c = await browser.newContext({
      viewport: engine === webkit ? { width: 390, height: 844 } : { width: 1280, height: 860 },
      isMobile: engine === webkit,
      hasTouch: true,
      acceptDownloads: true,
      serviceWorkers: 'allow',
    })
    c.on('request', (r) => {
      ++log.requests
      const url = new URL(r.url())
      if (
        (url.protocol.startsWith('http') && url.origin !== base) ||
        [r.url(), r.postData() || '', JSON.stringify(r.headers())].join(' ').includes(canary) ||
        r.method() !== 'GET'
      )
        log.network.push([url.origin, url.pathname.slice(0, 18), r.resourceType()])
    })
    await c.addInitScript(() => {
      window.__signals = []
      const beacon = navigator.sendBeacon.bind(navigator)
      navigator.sendBeacon = (...args) => {
        window.__signals.push('beacon')
        return beacon(...args)
      }
      window.Worker = class {
        constructor() {
          throw Error('Unexpected inference worker')
        }
      }
    })
    p = await c.newPage()
    p.setDefaultTimeout(6500)
    p.on('pageerror', (e) => log.errors.push(e.message.slice(0, 100)))
    p.on('console', (m) => {
      if (m.text().includes(canary)) log.errors.push('canary in console')
    })
    p.on('websocket', () => log.channels.push('socket'))
    p.on('dialog', (d) => d.accept())
    await p.goto(base + '/#studio/home')
    await p.waitForSelector('.ul-hero')
    await p.waitForFunction(() => !!navigator.serviceWorker?.controller, null, { timeout: 24000 })
    await c.setOffline(true)
    await p.reload()
    await p.waitForSelector('.ul-hero')
    return c
  }
  const el = (s) => p.locator(s)
  const click = (s) => el(s).first().click()
  const fill = (key, value) =>
    el('[name=' + key + ']')
      .first()
      .fill(value)
  async function tab(k) {
    await click('.ul-tabs a[href="#studio/' + k + '"]')
    await p.waitForSelector('.ul-tabs [href="#studio/' + k + '"][aria-current]')
    await p.waitForFunction(
      () => !document.querySelector('#ul-body')?.textContent.includes('Opening local'),
    )
  }
  async function getFile(s) {
    const [file] = await Promise.all([p.waitForEvent('download'), click(s)])
    return fs.readFileSync(await file.path(), 'utf8')
  }
  try {
    const c = await fresh()
    await tab('paths')
    for (const role of ['owner', 'frontline', 'manager', 'builder', '', 'generalist']) {
      await click('[data-role-path="' + role + '"]')
      await p.waitForSelector('[data-role-path="' + role + '"][aria-pressed=true]')
    }
    await tab('project')
    await fill('objective', 'Estimate material costs for a handbound atlas workshop')
    await el('[data-pj-form=new] select').selectOption('calculation')
    await click('button[value=create]')
    await fill('constraints', 'Paper only')
    await click('[data-pj-form=edit] [value=save]')
    await p.waitForSelector('[data-pj-form=edit] [name=content]')
    await p.waitForTimeout(260)
    await fill('constraints', 'Cover cloth and paper only\nExclude donated supplies')
    await fill('content', 'Paper | 17 | 1.15\nCloth | 3 | 2.50')
    await fill('positive', 'Reconcile each line with the purchase card.')
    await fill('negative', 'Reject a duplicated material.')
    await fill('expected', '25.90')
    await click('[value=check]')
    await p.waitForSelector('#pj-results')
    assert.match(await el('#pj-results').innerText(), /27\.05/)
    await shot('failed')
    await fill('expected', '27.05')
    await click('[value=check]')
    await p.waitForTimeout(350)
    await el('[name=finding]').selectOption('pass')
    await fill('rationale', 'I checked 19.55 plus 7.50 against two purchase cards.')
    await click('[value=review]')
    await el('#pj-results')
      .getByText(/two purchase cards/)
      .waitFor()
    const artifact = await getFile('[data-project=file]')
    assert.equal(JSON.parse(artifact).total, '27.05')
    await shot('checked')
    await tab('tutor')
    await click('[data-add-note]')
    await fill('body', body)
    await fill('tags', 'materials, checks')
    await click('#learn-editor [type=submit]')
    await p.waitForTimeout(320)
    await tab('sim')
    await click('[data-case=claims]')
    await click('[data-choice=commit]')
    await p.waitForSelector('#ul-body .ul-card h3')
    await click('[data-choice=escalate]')
    await fill('answer', '85.50')
    await fill('reason', 'Check the signed purchase order. Purchasing decides.')
    await click('#source-check button')
    await el('#ul-body')
      .getByText(/source check matches/)
      .waitFor()
    await tab('plan')
    for (const [key, value] of Object.entries({
      workflow: 'Material estimates',
      pain: 'Corrections',
      data: 'Approved sample',
      baseline: '9 edits per 20 drafts',
      ownerRole: 'Workshop lead',
      tools: 'Calculator',
      desired: 'Catch repeat lines',
      measurementPlan: 'Compare correction counts and time',
      rationale: 'Start with known lines and stop on a wrong total.',
    }))
      await fill(key, value)
    await click('#plan-form button')
    await p.waitForSelector('[data-plan-text]')
    assert.match(await getFile('[data-plan-text]'), /9 edits per 20 drafts/)
    await tab('portfolio')
    await click('[data-all]')
    const text = await getFile('[data-portfolio=json]')
    const md = await getFile('[data-portfolio=md]')
    assert.ok(md.includes(body) && md.includes('19.55'))
    const file = JSON.parse(text),
      { personal } = file
    const project = personal.projects[0]
    assert.equal(personal.notes[0].body, body)
    assert.equal(personal.role, 'generalist')
    assert.equal(personal.scenarios[0].events.at(-1).state, 'checked')
    assert.equal(personal.plans.length, 1)
    assert.equal(project.artifacts.at(-1).content, artifact)
    assert.equal(project.artifacts.at(-1).sha256, digest(artifact))
    assert.equal(project.revisions.length, 4)
    assert(project.evidence.some((e) => e.checkKind === 'self'))
    assert(project.evidence.some((e) => e.status === 'fail'))
    assert(!project.evidence.some((e) => e.checkKind === 'human'))
    assert.equal(personal.team, undefined)
    for (const m of file.manifest)
      assert.equal(m.sha256, digest(JSON.stringify(personal[m.group].find((i) => i.id === m.id))))
    log.manifest = file.manifest.length
    log.revisions = project.revision
    log.artifacts = project.artifacts.length
    await shot('export')
    log.channels.push(...(await p.evaluate(() => window.__signals)))
    await c.close()
    const next = await fresh()
    await tab('portfolio')
    const load = async (val) =>
      el('#ul-restore').setInputFiles({
        name: canary + '.json',
        mimeType: 'application/json',
        buffer: Buffer.from(val),
      })
    await load(text.replace('atlas workshop', 'ledger workshop'))
    await el('#ul-flash')
      .getByText(/integrity/i)
      .waitFor()
    assert.equal(await el('#ul-preview button').count(), 0)
    await load(text)
    await click('#ul-preview button')
    await p.waitForSelector('[data-undo]')
    await p.reload()
    await p.waitForSelector('[data-undo]')
    await load(text)
    await el('#ul-flash')
      .getByText(/already contains/)
      .waitFor()
    await click('[data-all]')
    const restored = JSON.parse(await getFile('[data-portfolio=json]'))
    assert.deepEqual(restored.personal, personal)
    assert.deepEqual(restored.manifest, file.manifest)
    await tab('project')
    assert.equal(await getFile('[data-project=file]'), artifact)
    await tab('notes')
    assert((await el('#ul-body').innerText()).includes('<b>Literal</b>'))
    await shot('restore')
    log.channels.push(...(await p.evaluate(() => window.__signals)))
    await tab('portfolio')
    await click('[data-undo]')
    await p.waitForSelector('[data-all]', { state: 'detached' })
    assert.equal(await el('[name=include]').count(), 0)
    assert.deepEqual([log.errors, log.network, log.channels], [[], [], []])
    log.restored = true
    await next.close()
  } catch (e) {
    await shot('failure').catch(() => {})
    console.error(
      await el('#ul-flash')
        .textContent({ timeout: 300 })
        .catch(() => ''),
    )
    throw e
  } finally {
    console.log(JSON.stringify(log))
    await browser.close()
  }
}
