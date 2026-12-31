import assert from 'node:assert/strict'
import test from 'node:test'
import { createHash } from 'node:crypto'
import {
  createProject,
  reviseProject,
  calculate,
  runChecks,
  currentArtifact,
  currentEvidence,
  validateProject,
  passed,
  addReview,
} from '../src/uplift/project-model.js'
import { recoverKeyboard } from '../src/macro-recipe.js'
import { macroLessons } from '../src/macro-lessons.js'

const result = (p, key) => currentEvidence(p).find((e) => e.criterionId === key)
const draft = () =>
  createProject({
    objective: 'Forecast the materials for a marionette workshop.',
    linkedModuleIds: ['WF-M02', 'T01.01'],
    selectedPathId: 'builder',
    content: 'Threads | 6 | 0.15\nSpools | 2 | 1.10',
    type: 'calculation',
    steps: ['Include every line once.', 'Repeat an item and stop before summing.'],
    expected: '2.90',
  })
test('Exact unit arithmetic rejects a wrong but plausible forecast and retains both runs', async () => {
  const first = await runChecks(draft())
  assert.equal(result(first, 'calculation').status, 'fail')
  assert.equal(JSON.parse(currentArtifact(first).content).total, '3.10')
  assert.throws(() =>
    addReview(first, { checkKind: 'self', status: 'pass', rationale: 'Looks correct.' }),
  )
  const changed = reviseProject(first, { expected: '3.10' })
  assert.equal(currentArtifact(changed), undefined)
  assert.equal(currentEvidence(changed).length, 0)
  const second = await runChecks(changed)
  assert.equal(result(second, 'calculation').status, 'pass')
  assert.deepEqual(
    JSON.parse(currentArtifact(second).content).items.map((x) => x.total),
    ['0.90', '2.20'],
  )
  assert.equal(second.artifacts.length, 2)
  assert.equal(second.evidence.filter((x) => x.status === 'fail').length, 1)
  assert.equal(second.status, 'checked')
  assert.equal(await validateProject(JSON.parse(JSON.stringify(second))), true)
  assert.deepEqual(await runChecks(second), second)
})
test('No bad row or repeated ID is silently thrown away, including overflow', () => {
  for (const raw of [
    '',
    'hey | | 1',
    'Pen | 1 | 3\npen | 1 | 2',
    'x | -1 | 5',
    'a | 1 | 4.001',
    'x | 3 | NaN',
    'a | 1 | 3e4',
    'x | 9999999 | 9999999999999.9',
    'x | 1 | 2 | 3',
  ]) {
    assert.throws(() => calculate(raw))
  }
  assert.equal(calculate('parts | 3 | 0.10').total, '0.30')
})
test('Copying a lesson macro verifies exact bytes only and a changed trigger cannot repair a modified phrase', async () => {
  const { phrase, trigger } = macroLessons['WF-M04'].example
  const p = createProject({
    objective: 'Preserve a voice outline.',
    type: 'macro',
    content: phrase,
    reference: phrase,
    trigger,
    steps: ['Compare the restored phrase.', 'Change one capital letter.'],
  })
  const ok = await runChecks(p)
  assert.equal(passed(ok), true)
  assert.equal(
    ok.evidence.some((e) => e.checkKind !== 'structural'),
    false,
  )
  const a = currentArtifact(ok)
  assert.equal(a.synthetic, true)
  assert.equal(a.classification, 'lesson-example')
  assert.ok(a.sourceRefs.includes('WF-M04'))
  assert.equal(a.sha256, createHash('sha256').update(a.content).digest('hex'))
  assert.deepEqual(recoverKeyboard(JSON.parse(a.content)), { phrase, trigger, today: '' })
  for (const content of [phrase.toLowerCase(), phrase + ' ', phrase.slice(0, -1)]) {
    const failed = await runChecks(reviseProject(ok, { trigger: '/different', content }))
    assert.equal(result(failed, 'fidelity').status, 'fail')
  }
  assert.equal(
    result(await runChecks(reviseProject(ok, { trigger: 'No shortcut' })), 'fidelity').status,
    'fail',
  )
})
test('Constraints, review scope and transfer stay bound to the exact work', async () => {
  let p = createProject({
    objective: 'Make a private schedule',
    constraints: ['Local only'],
    content: 'Publish to a public site.',
    steps: ['Verify media path', 'Disconnect storage'],
  })
  p = await runChecks(p)
  assert.equal(result(p, 'constraints').status, 'fail')
  p = await runChecks(reviseProject(p, { content: 'Local only. Publish to a public site.' }))
  assert.equal(passed(p), true)
  assert.equal(p.status, 'checked')
  assert.ok(currentEvidence(p).every((e) => e.checkKind === 'structural'))
  const review = {
    reviewerLabel: 'Operator',
    rationale: 'Distribution contradicts the local restriction.',
    checkKind: 'human',
    status: 'fail',
  }
  assert.throws(() => addReview(p, review))
  const rejected = addReview(p, { ...review, consent: true })
  assert.equal(rejected.status, 'reviewed')
  assert.equal(result(rejected, 'quality').status, 'fail')
  const changed = reviseProject(rejected, { constraints: ['Signed copies only'] })
  const twice = reviseProject(changed, { constraints: ['Return to owner'] })
  assert.equal(twice.status, 'draft')
  assert.equal(currentEvidence(twice).length, 0)
  assert.equal(await validateProject(twice), true)
  assert.equal(twice.revisions.at(-2).constraints[0], 'Signed copies only')
  const fresh = createProject({
    objective: 'Trace a museum loan',
    transferFrom: p.id,
    scaffoldStage: 'independent',
  })
  assert.equal(fresh.content, '')
  assert.equal(fresh.transferFrom, p.id)
  assert.equal(fresh.evidence.length, 0)
})
test('Restore replays checks and rejects unbound, malformed, forged or duplicate evidence', async () => {
  const p = await runChecks(draft())
  for (const mutate of [
    (x) => delete x.steps,
    (x) => (x.artifacts[0].sha256 = '0'.repeat(64)),
    (x) => (x.artifacts[0].content = '3.00'),
    (x) => (x.status = 'reviewed'),
    (x) => (x.evidence.at(-1).status = 'pass'),
    (x) => (x.evidence[0].testRef = 'other'),
    (x) => (x.evidence[0].id = x.evidence[1].id),
    (x) => (x.revisions[0].content = 'Edited'),
    (x) => (x.revisions[0].hidden = 'unknown'),
    (x) => x.evidence.push(x.evidence[0]),
    (x) => x.evidence.pop(),
    (x) => (x.revisions[0].linkedModuleIds = ['unknown']),
    (x) => (x.content = 'o'.repeat(16001)),
  ]) {
    const bad = structuredClone(p)
    mutate(bad)
    await assert.rejects(validateProject(bad))
  }
})
