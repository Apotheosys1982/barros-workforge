import test from 'node:test'
import assert from 'node:assert/strict'
import { createProject, runChecks, addReview, reviseProject } from '../src/uplift/project-model.js'
import { macroLessons } from '../src/macro-lessons.js'
import { uid, hash } from '../src/uplift/shared.js'
import {
  prepareSummary,
  consentedFile,
  importSummary,
  forgetSummary,
  report,
  checkTeam,
  teamInitial,
  maxSummaryBytes,
} from '../src/uplift/team-data.js'
import { illustrations } from '../src/uplift/team-kit.js'
import { render } from '../src/uplift/team.js'

const fields = { alias: 'Learner 9', useCase: 'Exhibit labels', blocker: 'No second count' }
function draft(role = 'owner') {
  return createProject({
    objective: 'Private objective 2x7',
    constraints: ['Do not send.'],
    content: 'Private exhibit labels 2x7. Do not send.',
    steps: ['Check a known pair', 'Omit one item in a second run'],
    selectedPathId: role,
  })
}
const review = (p, kind = 'human', status = 'pass') =>
  addReview(p, {
    checkKind: kind,
    status,
    rationale: 'Private finding 2x7',
    reviewerLabel: 'Private reviewer 2x7',
    consent: true,
  })
async function file(p, id = uid(), options = fields) {
  return consentedFile(prepareSummary(p, id, options), true)
}
async function rehash(body) {
  const { checksums, ...payload } = body
  return JSON.stringify({ ...payload, checksums: [await hash(JSON.stringify(payload))] })
}

test('an unchanged lesson macro remains practice, outside the cohort', async () => {
  const { phrase } = Object.values(macroLessons)[0].example
  const p = await runChecks(
    createProject({
      objective: 'Try a reference',
      type: 'macro',
      content: phrase,
      reference: phrase,
      trigger: '@@review',
      steps: ['Check every letter', 'Change one character'],
    }),
  )
  assert.equal(p.artifacts[0].synthetic, true)
  assert.throws(() => prepareSummary(p, uid(), fields), /lesson example/)
})

test('one chosen project exports only a pseudonymous summary after explicit consent', async () => {
  const p = review(await runChecks(draft()))
  const learnerId = uid()
  const preview = prepareSummary(p, learnerId, fields)
  assert.equal(preview.explicitShareConsent, false)
  await assert.rejects(consentedFile(preview, false))
  await assert.rejects(consentedFile(preview, 'yes'))
  const actual = await consentedFile(preview, true)
  assert.doesNotMatch(actual, /private|2x7|do not send/i)
  assert.equal(JSON.parse(actual).explicitShareConsent, true)
  assert.equal(preview.explicitShareConsent, false)
  const next = await importSummary(teamInitial(), actual)
  assert.equal(next.records[0].learnerId, learnerId)
  assert.equal(next.records[0].manifest[0].artifactHash, p.artifacts[0].sha256)
  assert.equal(next.records[0].evidenceRefs.length, 5)
  assert.equal(await checkTeam(next), true)
  next.records[0].learnerAlias = 'Silently altered'
  await assert.rejects(checkTeam(next), /changed/i)
})

test('three independent summaries, not the example roster, drive counts even when names repeat', async () => {
  let team = teamInitial()
  assert.equal(report(team.records).projects, 0)
  const sample = report(illustrations(new Date().toISOString()))
  assert.deepEqual(
    [sample.projects, sample.people, sample.checked, sample.clear, sample.reviewed],
    [3, 3, 2, 1, 1],
  )
  assert.equal(team.records.length, 0)
  const failed = await runChecks(
    reviseProject(draft('builder'), { type: 'calculation', expected: '49', content: 'Ribbon | 6 | 8' }),
  )
  for (const p of [review(review(await runChecks(draft()), 'self')), failed, draft('frontline')]) {
    team = await importSummary(team, await file(p))
  }
  const result = report(team.records)
  assert.deepEqual(
    [result.people, result.projects, result.checked, result.clear, result.self, result.reviewed],
    [3, 3, 2, 1, 1, 1],
  )
  assert.deepEqual(result.rows[1].failed, ['calculation'])
  assert.equal(
    result.groups.find((g) => g.role === 'builder').skills.find((s) => s.type === 'calculation').clear,
    0,
  )
  assert.match(result.rows[1].next, /calculation/)
  const future = report(team.records, Date.now() + 91 * 86400000)
  assert.deepEqual(
    [future.projects, future.current, future.checked, future.clear, future.reviewed],
    [3, 0, 0, 0, 0],
  )
  assert.deepEqual(future.groups, [])
  assert.match(render({ data: { projects: [], team } }), /2 \/ 3/)
})

test('draft → run → review → correction replaces one record without leaving historical approval active', async () => {
  const id = uid()
  const p = draft()
  const run = await runChecks(p)
  const reviewed = review(run)
  let team = teamInitial()
  for (const current of [p, run, reviewed]) {
    const raw = await file(current, id)
    team = await importSummary(team, raw)
    assert.equal(team.records.length, 1)
    await assert.rejects(importSummary(team, raw), /Duplicate/)
    await assert.rejects(importSummary(team, await file(current, id)), /Duplicate/)
  }
  const withdrawn = reviseProject(reviewed, { objective: 'Choose a new label' })
  assert.equal(report(team.records).reviewed, 1)
  team = await importSummary(team, await file(withdrawn, id))
  const result = report(team.records)
  assert.equal(result.checked, 0)
  assert.equal(result.reviewed, 0)
  await assert.rejects(importSummary(team, await file(reviewed, id)), /older/)
  await assert.rejects(importSummary(team, await file(await runChecks(withdrawn))), /conflicting/)
  team = await importSummary(team, await file(draft(), id))
  assert.equal(report(team.records).projects, 2)
  assert.equal(report(team.records).people, 1)
})

test('delete removes summary, revoke also retains a local replay block', async () => {
  const learner = uid()
  const p = draft()
  const raw = await file(p, learner)
  let team = await importSummary(teamInitial(), raw)
  team = forgetSummary(team, p.id, false)
  assert.deepEqual(team.records, [])
  assert.deepEqual(team.revoked, [])
  team = await importSummary(team, raw)
  team = forgetSummary(team, p.id, true)
  assert.deepEqual(team.revoked, [p.id])
  assert.doesNotMatch(JSON.stringify(team), /Learner 9|Exhibit/)
  await assert.rejects(importSummary(team, raw), /revoked/)
  await assert.rejects(
    importSummary(team, await file(reviseProject(p, { objective: 'New' }), learner)),
    /revoked/,
  )
})

test('malformed, unconsented, synthetic, oversized and contradictory records fail closed even with recalculated hashes', async () => {
  const team = teamInitial()
  const raw = await file(review(await runChecks(draft())))
  for (const invalid of [
    null,
    '{',
    '[]',
    ' '.repeat(maxSummaryBytes + 1),
    raw.replace('Learner 9', 'Other'),
  ]) {
    await assert.rejects(importSummary(team, invalid))
  }
  for (const mutate of [
    (x) => {
      delete x.learnerId
    },
    (x) => {
      x.explicitShareConsent = false
    },
    (x) => {
      x.demoFlag = true
    },
    (x) => {
      x.learnerAlias = '<script>'
    },
    (x) => {
      x.consentScope = 'public'
    },
    (x) => {
      x.fullText = 'secret'
    },
    (x) => {
      x.manifest[0].status = 'draft'
    },
    (x) => {
      x.manifest[0].role = 'unknown'
    },
    (x) => {
      x.evidenceRefs.pop()
    },
    (x) => {
      x.evidenceRefs.shift()
    },
    (x) => {
      x.evidenceRefs[0].status = 'fail'
    },
    (x) => {
      x.evidenceRefs.push(x.evidenceRefs[0])
    },
    (x) => {
      x.evidenceRefs[0].timestamp = 'not-a-date'
    },
    (x) => {
      x.manifest[0].artifactType = 'calculation'
    },
    (x) => {
      x.manifest[0].revision = -1
    },
  ]) {
    const unsafe = JSON.parse(raw)
    mutate(unsafe)
    await assert.rejects(importSummary(team, await rehash(unsafe)))
  }
  assert.equal(team.records.length, 0)
})

// Optional end-to-end run against the loopback review build only.
// WF_TEAM_URL=http://127.0.0.1:4930/ node --test tests/uplift-team.test.mjs
if (process.env.WF_TEAM_URL) {
  const { chromium, webkit } = await import('playwright')
  const { readFile } = await import('node:fs/promises')
  const base = new URL(process.env.WF_TEAM_URL)
  assert.equal(base.hostname, '127.0.0.1')
  for (const engine of [chromium, webkit]) {
    test(
      engine.name() + ' · three fresh profiles share scoped files with a fourth, local facilitator',
      async () => {
        const browser = await engine.launch(engine === chromium ? { channel: 'chrome' } : {})
        const errors = []
        const open = async (tab) => {
          const p = await browser.newPage({
            isMobile: true,
            hasTouch: true,
            viewport: { width: engine === webkit ? 320 : 390, height: 760 },
          })
          p.setDefaultTimeout(9000)
          p.on('pageerror', (e) => errors.push(e.message))
          p.on('dialog', (d) => d.accept())
          await p.goto(new URL('#studio/' + tab, base).href)
          return p
        }
        try {
          const files = []
          for (const [i, label] of ['Materials check', 'Quote review', 'Procedure draft'].entries()) {
            const p = await open('project')
            await p.fill('[data-pj-form="new"] [name="objective"]', 'PRIVATE-EXERCISE-' + i)
            await p.selectOption('[data-pj-form="new"] [name="type"]', 'calculation')
            await p.click('button[value="create"]')
            await p.waitForSelector('[data-pj-form="edit"]')
            if (i < 2) {
              await p.fill('[name="content"]', 'Folio | 4 | 6.25')
              await p.fill('[name="expected"]', i === 0 ? '25' : '29')
              await p.fill('[name="positive"]', 'Check four matching units')
              await p.fill('[name="negative"]', 'Replace one unit, hold the total fixed')
              await p.click('button[value="check"]')
              await p.waitForSelector('#pj-results')
            }
            await p.click('.ul-tabs [href="#studio/team"]')
            await p.getByText('Share a project with a facilitator').click()
            await p.fill('#team-alias', 'Example ' + i)
            await p.fill('#team-label', label)
            await p.click('#team-preview button')
            await p.waitForSelector('#team-download')
            assert.equal(await p.isDisabled('#team-download'), true)
            await p.check('#team-consent')
            await p.fill('#team-blocker', 'Test data for local use')
            assert.equal(await p.locator('#team-download').count(), 0)
            await p.click('#team-preview button')
            await p.check('#team-consent')
            const [file] = await Promise.all([p.waitForEvent('download'), p.click('#team-download')])
            const buffer = await readFile(await file.path())
            assert.doesNotMatch(buffer.toString(), /PRIVATE-EXERCISE|Folio/)
            const payload = JSON.parse(buffer)
            assert.equal(payload.explicitShareConsent, true)
            files.push({ name: file.suggestedFilename(), mimeType: 'application/json', buffer })
            await p.context().close()
          }
          const p = await open('team')
          await p.waitForSelector('#team-report')
          assert.match(await p.innerText('#team-report'), /No summaries yet/)
          await p.click('#team-samples summary')
          assert.equal(await p.locator('#team-samples article').count(), 3)
          assert.equal(await p.locator('#team-report article').count(), 0)
          for (const [i, file] of files.entries()) {
            await p.setInputFiles('#team-file', file)
            await p.waitForSelector('#team-add')
            assert.equal(await p.locator('#team-report article').count(), i)
            await p.click('#team-add')
            await p.waitForFunction(
              (n) => document.querySelectorAll('#team-report article').length === n,
              i + 1,
            )
          }
          await p.reload()
          await p.waitForSelector('#team-report article')
          assert.equal(await p.locator('#team-report article').count(), 3)
          assert.deepEqual(await p.locator('#team-report dd').allTextContents(), [
            '2 / 3',
            '1 / 3',
            '0 / 3',
            '0 / 3',
          ])
          assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
          if (process.env.WF_TEAM_SHOTS) {
            await p.locator('#team-report').evaluate((node) => node.scrollIntoView())
            await p.screenshot({ path: process.env.WF_TEAM_SHOTS + '/' + engine.name() + '-report.png' })
          }
          await p.setInputFiles('#team-file', files[0])
          await p.waitForFunction(() =>
            document.querySelector('#ul-flash').textContent.includes('Duplicate'),
          )
          await p.locator('#team-report article summary').first().click()
          await p.locator('[data-team-remove="revoke"]').first().click()
          await p.waitForFunction(() => document.querySelectorAll('#team-report article').length === 2)
          await p.setInputFiles('#team-file', files[0])
          await p.waitForFunction(() =>
            document.querySelector('#ul-flash').textContent.includes('revoked here'),
          )
          await p.getByText('Workshop kit · 35 minutes').click()
          await p.fill('#team-kit', 'Independent worksheet with revised quantities.')
          await p.click('#team-store')
          await p.waitForFunction(() =>
            document.querySelector('#ul-flash').textContent.includes('Handout saved'),
          )
          await p.reload()
          await p.getByText('Workshop kit · 35 minutes').click()
          const [out] = await Promise.all([p.waitForEvent('download'), p.click('#team-print')])
          assert.equal(
            await readFile(await out.path(), 'utf8'),
            'Independent worksheet with revised quantities.',
          )
          assert.deepEqual(errors, [])
        } finally {
          await browser.close()
        }
      },
    )
  }
}
