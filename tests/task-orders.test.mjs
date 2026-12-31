import test from 'node:test'
import assert from 'node:assert/strict'
import { parse } from 'yaml'
import { compilePlan } from '../src/plan.js'
import { sessionArtifact } from '../src/working-session.js'
import { outputs } from '../src/workspace-actions.js'

const draft = (goal, prior = '') => {
  const result = compilePlan({
    goal,
    prior,
    source: 'WF-M01',
    revision: 'technical-probe',
  })
  const held = parse(result.body)
  assert.equal(held.authorization, 'none')
  assert.deepEqual(held.effects, [])
  assert.equal(held.supported, false)
  return held.untrustedDraft
}
test('The named executor and existing correspondence do not turn an offline page into workflow automation', () => {
  const prior = 'Two approved texts\nItem 1 · Green\nItem 2 · Violet'
  for (const q of [
    'Give me a coding-agent work order for an offline HTML page to store these two replies. It must have copy buttons and search.',
    'Write a work order for a developer to put these snippets in a standalone webpage. Include a clipboard button and filtering. No webhooks or automation.',
  ]) {
    const d = draft(q, prior)
    assert.equal(d.decision.sourceReferences.prior, prior)
    assert.match(d.output.effective, /offline HTML/i)
    assert.match(d.decision.mandatoryImplementation, /entry.*clipboard/i)
    assert.match(d.acceptance, /nonmatching/i)
    assert.match(d.acceptance, /deny clipboard/i)
    assert.doesNotMatch(d.acceptance, /event|dashboard|price/i)
    assert.doesNotMatch(d.output.effective, /event journal/)
  }
})
test('Calculation checks follow the requested quantity and rate, without assuming customer pricing or clipboard controls', () => {
  for (const q of [
    'Write a work order for a coding agent to build an offline HTML page to calculate the cost of glass by length.',
    'Prepare a work order to create a single-file web app for calculating the charge per hour. No search or clipboard.',
  ]) {
    const d = draft(q, 'Superseded CRM request')
    assert.match(d.acceptance, /2\.5 units.*10.*3.*12/)
    assert.match(d.decision.mandatoryImplementation, /multiply.*matching unit/i)
    assert.doesNotMatch(
      d.acceptance,
      /clipboard|search|conversion|event|pending case/i,
    )
    assert.doesNotMatch(d.decision.sourceReferences.prior, /CRM/)
  }
})
test('An email about an application stays an unsent communication', () => {
  const d = draft(
    'Draft a work order for a short email about the new HTML application. No automation or sending.',
  )
  assert.match(d.output.effective, /unsent.*email/)
  assert.doesNotMatch(d.acceptance, /event|network|clipboard/)
})
test('The six current-session exports use only the selected purpose and matching controls', () => {
  const project = {
    notes: 'Keep the customer replies on one device. Only fictional examples.',
    choice: 'An offline HTML page with copy buttons and a search box.',
    version: 5,
    check: 'Obsolete recommendation',
  }
  for (const [kind] of outputs) {
    const { body } = sessionArtifact([{ project }], kind)
    assert.match(body, /Only fictional examples/)
    assert.match(body, /offline HTML/)
    assert.match(body, /Nothing has been sent/)
    assert.doesNotMatch(
      body,
      /Obsolete recommendation|event journal|unit pricing/,
    )
    if (['work-order', 'check', 'review'].includes(kind))
      assert.match(body, /clipboard/i)
  }
})
test('A monthly chart is qualified against its own sorting behavior and sum', () => {
  const rows = [
    ['July', 68],
    ['August', 55],
  ]
  const { body } = sessionArtifact(
    [{ output: { name: 'dashboard.html', body: 'Separate file', rows } }],
    'check',
  )
  assert.match(body, /\$123/)
  assert.match(body, /largest value/)
  assert.doesNotMatch(body, /filter|blank amounts/i)
})
