import field from './reference.json' with { type: 'json' }
// A revision freezes the learner's own inputs. A run belongs to exactly one
// revision and a review belongs to that run. All are local records.
import { uid, now, hash, validId, validDate, plain as text } from './shared.js'
import { keyboardRecipe } from '../macro-recipe.js'
import { macroLessons } from '../macro-lessons.js'
import { findModule } from '../module-guide.js'
import { roles } from './learn-paths.js'

const types = ['instruction', 'calculation', 'macro']
const modes = ['worked', 'partial', 'independent']
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const keys = (obj, template) =>
  !!obj &&
  typeof obj === 'object' &&
  !Array.isArray(obj) &&
  same(Object.keys(obj).sort(), Object.keys(template).sort())
const fields = {
  objective: '',
  constraints: [],
  linkedModuleIds: [],
  selectedPathId: '',
  scaffoldStage: 'partial',
  steps: ['', ''],
  type: 'instruction',
  content: '',
  expected: '',
  trigger: '',
  reference: '',
}
const pick = (p) =>
  Object.fromEntries(Object.keys(fields).map((k) => [k, p[k] ?? structuredClone(fields[k])]))
function requireThat(
  condition,
  message = 'This project has invalid fields. Keep the original file and check the schema.',
) {
  if (!condition) throw Error(message)
}
function briefValid(b) {
  requireThat(
    text(b.objective, 1000) && b.objective.trim(),
    'Describe the problem in up to 1,000 characters.',
  )
  requireThat(
    Array.isArray(b.constraints) &&
      b.constraints.length <= 30 &&
      b.constraints.every((x) => text(x, 500) && x.trim()),
    'Use up to 30 limits, each on a separate line of up to 500 characters.',
  )
  requireThat(
    Array.isArray(b.steps) && b.steps.length === 2 && b.steps.every((x) => text(x, 2000)),
    'Keep each verification step under 2,000 characters.',
  )
  requireThat(
    Array.isArray(b.linkedModuleIds) &&
      b.linkedModuleIds.length <= 60 &&
      b.linkedModuleIds.every((x) => typeof x === 'string' && findModule(x)) &&
      new Set(b.linkedModuleIds).size === b.linkedModuleIds.length,
    'Choose an existing lesson.',
  )
  requireThat(
    (b.selectedPathId === '' || roles.some((role) => role.id === b.selectedPathId)) &&
      types.includes(b.type) &&
      modes.includes(b.scaffoldStage) &&
      text(b.expected, 100) &&
      text(b.content, 16000) &&
      text(b.trigger, 100) &&
      text(b.reference, 6000),
  )
  requireThat(
    (b.type === 'macro' || (!b.trigger && !b.reference)) && (b.type === 'calculation' || !b.expected),
  )
}
export function createProject(values) {
  const brief = pick(values),
    stamp = now(),
    transferFrom = values.transferFrom ?? ''
  briefValid(brief)
  requireThat(!transferFrom || validId(transferFrom))
  return {
    id: uid(),
    createdAt: stamp,
    authorLabel: 'Learner',
    transferFrom,
    ...brief,
    revision: 1,
    updatedAt: stamp,
    status: 'draft',
    revisions: [structuredClone({ ...brief, revision: 1, updatedAt: stamp })],
    artifacts: [],
    artifactIds: [],
    evidence: [],
  }
}
export function reviseProject(p, changes) {
  const next = pick({ ...p, ...changes })
  briefValid(next)
  if (same(next, pick(p))) return p
  requireThat(
    p.revision < 40,
    'This project holds 40 revisions. Save a portfolio copy and begin a new project.',
  )
  const item = { ...next, revision: p.revision + 1, updatedAt: now() }
  return { ...p, ...item, status: 'draft', revisions: [...p.revisions, structuredClone(item)] }
}

// Arithmetic uses integer hundredths throughout. A malformed or duplicate row
// invalidates the entire total rather than silently changing its denominator.
function amount(raw) {
  requireThat(
    /^(0|[1-9]\d{0,12})(\.\d{1,2})?$/.test(raw),
    'Use a nonnegative number with up to two decimal places, without units or commas.',
  )
  const [units, fraction = ''] = raw.split('.')
  return Number(units) * 100 + Number(fraction.padEnd(2, '0'))
}
function display(n) {
  return Math.floor(n / 100) + '.' + String(n % 100).padStart(2, '0')
}
export function calculate(content) {
  const rows = content.trim().split(/\r?\n/),
    ids = new Set()
  requireThat(rows.length <= 200, 'Use at most 200 rows.')
  let sum = 0
  const items = rows.map((line, i) => {
    const cells = line.split('|').map((x) => x.trim())
    const [item, count, price] = cells
    requireThat(
      cells.length === 3 && item && /^[1-9]\d{0,6}$/.test(count),
      'Row ' + (i + 1) + ' needs a name, positive whole count and unit value separated by |.',
    )
    requireThat(
      !ids.has(item.toLowerCase()),
      'Row ' + (i + 1) + ' repeats an item. Combine it or use a distinct label.',
    )
    ids.add(item.toLowerCase())
    const unit = amount(price),
      total = unit * Number(count)
    sum += total
    requireThat(
      Number.isSafeInteger(sum) && sum < 1e15,
      'Use smaller quantities and values to preserve exact cents.',
    )
    return { item, count: Number(count), unit: display(unit), total: display(total) }
  })
  return { items, total: display(sum) }
}
function build(b) {
  if (b.type === 'instruction') return b.content
  try {
    if (b.type === 'macro')
      return JSON.stringify(keyboardRecipe({ trigger: b.trigger, phrase: b.content }), null, 2)
    return JSON.stringify(
      { objective: b.objective, constraints: b.constraints, ...calculate(b.content) },
      null,
      2,
    )
  } catch {
    // Preserve evidence of the raw failed input. Never download it as a
    // working macro or a computed total.
    return b.content
  }
}
function checks(b, body) {
  const rows = []
  function check(criterionId, pass, rationale) {
    rows.push({ criterionId, status: pass ? 'pass' : 'fail', rationale })
  }
  const complete = b.steps.every((s) => s.trim()) && b.steps[0].trim() !== b.steps[1].trim()
  check(
    'brief',
    complete,
    complete
      ? 'Both test cases are present. Run them independently to assess the outcome.'
      : 'State the expected result and a different case that should fail.',
  )
  const filled = b.content.trim()
  check(
    'content',
    filled,
    filled
      ? 'The draft contains text. Meaning still needs review.'
      : 'Add your actual work before running the checks again.',
  )
  const missing = b.type === 'instruction' ? b.constraints.filter((c) => !body.includes(c)) : []
  check(
    'constraints',
    !missing.length,
    missing.length
      ? 'Include the exact wording of each required limit. Missing — ' + missing.join(' · ')
      : b.type === 'macro'
        ? 'Limits travel in the brief. Check their meaning manually in the expanded text.'
        : b.constraints.length
          ? 'Recorded limits are present as text. A reviewer must check compliance.'
          : 'No required wording supplied.',
  )
  check(
    'integrity',
    body === build(b),
    'The stored file was compared with the saved draft and its SHA-256 digest.',
  )
  if (b.type === 'calculation') {
    try {
      const { items, total } = calculate(b.content)
      let expected
      try {
        expected = display(amount(b.expected.trim()))
      } catch {
        throw Error(
          'Computed ' + total + '. Enter a separate expected total using up to two decimal places.',
        )
      }
      check(
        'calculation',
        total === expected,
        items.length +
          ' line items · sum of count × unit value = ' +
          total +
          '. Expected ' +
          expected +
          '.' +
          (total !== expected ? ' Recheck each line against your source.' : ''),
      )
    } catch (e) {
      check('calculation', false, e.message)
    }
  }
  if (b.type === 'macro') {
    try {
      const recipe = keyboardRecipe({ trigger: b.trigger, phrase: b.content })
      requireThat(b.reference.trim(), 'Enter the approved expansion to compare.')
      const equal = recipe.phrase === b.reference
      check(
        'fidelity',
        equal,
        equal
          ? recipe.trigger +
              ' restores all ' +
              Array.from(b.content).length +
              ' characters exactly. Test actual device expansion separately.'
          : 'Expansion differs from the reference. Check case, whitespace and punctuation.',
      )
    } catch (e) {
      check('fidelity', false, e.message)
    }
  }
  return rows
}
export function currentArtifact(p) {
  return p?.artifacts.at(-1)?.version === p?.revision ? p?.artifacts.at(-1) : undefined
}
export function currentEvidence(p) {
  const id = currentArtifact(p)?.id
  return p.evidence.filter((e) => e.artifactId === id)
}
export function passed(p) {
  const checks = currentEvidence(p).filter((e) => e.checkKind === 'structural')
  return !!checks.length && checks.every((e) => e.status === 'pass')
}
// Do not credit an unaltered teaching asset as an original learner macro.
function sourceOf(b) {
  const id =
    b.type === 'macro' &&
    (b.content === field.phrase
      ? 'Smartish-4.1'
      : Object.keys(macroLessons).find((k) => macroLessons[k].example.phrase === b.content))
  return id
    ? {
        sourceRefs: [...new Set([...b.linkedModuleIds, id])],
        synthetic: true,
        classification: 'lesson-example',
      }
    : { sourceRefs: [...b.linkedModuleIds], synthetic: false, classification: 'learner-supplied' }
}
const identity = (p, a) => ({ projectId: p.id, artifactId: a.id, testRef: a.sha256 })
function structural(p, a) {
  return checks(p.revisions[a.version - 1], a.content).map((result) => ({
    ...identity(p, a),
    ...result,
    checkKind: 'structural',
    reviewerLabel: 'WorkForge',
    timestamp: a.timestamp,
  }))
}
export async function runChecks(p) {
  const previous = currentArtifact(p),
    content = build(p),
    sha256 = await hash(content)
  if (previous) {
    requireThat(
      previous.content === content && previous.sha256 === sha256,
      'The stored file changed. Restore a trusted copy.',
    )
    await validateProject(p)
    return p
  }
  const id = uid(),
    a = {
      id,
      projectId: p.id,
      type: p.type,
      version: p.revision,
      contentRef: p.id + '/' + p.revision,
      content,
      sha256,
      ...sourceOf(p),
      timestamp: now(),
    }
  const result = {
    ...p,
    artifacts: [...p.artifacts, a],
    artifactIds: [...p.artifactIds, a.id],
    evidence: [...p.evidence, ...structural(p, a).map((row) => ({ id: uid(), ...row }))],
    status: 'checked',
  }
  await validateProject(result)
  return result
}
export function addReview(p, { checkKind, status, rationale, reviewerLabel, consent }) {
  const a = currentArtifact(p)
  requireThat(a, 'Run the checks on this revision before adding a review.')
  requireThat(
    checkKind === 'self' ||
      (checkKind === 'human' && consent === true && text(reviewerLabel, 80) && reviewerLabel.trim()),
    'A human reviewer must agree and supply a role or alias.',
  )
  requireThat(
    ['pass', 'fail', 'review-needed'].includes(status) && text(rationale, 2000) && rationale.trim(),
    'Choose a finding and explain the test and result.',
  )
  requireThat(
    status !== 'pass' || passed(p),
    'Resolve failed checks before recording a positive finding.',
  )
  requireThat(p.evidence.length < 400, 'Export this project before extending it.')
  const row = {
    id: uid(),
    ...identity(p, a),
    criterionId: 'quality',
    checkKind,
    status,
    rationale,
    reviewerLabel: checkKind === 'human' ? reviewerLabel : 'Learner',
    timestamp: now(),
  }
  return { ...p, status: checkKind === 'human' ? 'reviewed' : p.status, evidence: [...p.evidence, row] }
}

export async function validateProject(p) {
  requireThat(
    keys(p, {
      ...fields,
      id: 0,
      revision: 0,
      createdAt: 0,
      updatedAt: 0,
      authorLabel: 0,
      transferFrom: 0,
      status: 0,
      revisions: 0,
      artifacts: 0,
      artifactIds: 0,
      evidence: 0,
    }),
  )
  requireThat(
    validId(p.id) &&
      p.authorLabel === 'Learner' &&
      (p.transferFrom === '' || (validId(p.transferFrom) && p.transferFrom !== p.id)),
  )
  requireThat(
    Array.isArray(p.revisions) &&
      p.revisions.length >= 1 &&
      p.revisions.length <= 40 &&
      p.revisions.length === p.revision,
  )
  for (const [i, b] of p.revisions.entries()) {
    requireThat(
      keys(b, { ...fields, revision: 0, updatedAt: 0 }) &&
        b.revision === i + 1 &&
        validDate(b.updatedAt) &&
        (!i || b.updatedAt >= p.revisions[i - 1].updatedAt),
    )
    briefValid(b)
  }
  requireThat(
    p.createdAt === p.revisions[0].updatedAt &&
      p.updatedAt === p.revisions.at(-1).updatedAt &&
      same(pick(p), pick(p.revisions.at(-1))),
  )
  briefValid(p)
  requireThat(
    Array.isArray(p.artifacts) &&
      p.artifacts.length <= p.revision &&
      Array.isArray(p.artifactIds) &&
      same(
        p.artifactIds,
        p.artifacts.map((a) => a.id),
      ),
  )
  const ids = new Set([p.id, p.transferFrom])
  let version = 0
  for (const a of p.artifacts) {
    requireThat(
      keys(a, {
        id: 0,
        projectId: 0,
        type: 0,
        version: 0,
        contentRef: 0,
        content: 0,
        sha256: 0,
        sourceRefs: 0,
        synthetic: 0,
        classification: 0,
        timestamp: 0,
      }),
    )
    requireThat(
      validId(a.id) &&
        !ids.has(a.id) &&
        validDate(a.timestamp) &&
        a.projectId === p.id &&
        Number.isInteger(a.version) &&
        a.version > version &&
        a.version <= p.revision,
    )
    ids.add(a.id)
    version = a.version
    const b = p.revisions[version - 1]
    requireThat(
      a.timestamp >= b.updatedAt &&
        (!p.revisions[version] || a.timestamp <= p.revisions[version].updatedAt),
    )
    const source = sourceOf(b)
    requireThat(
      a.type === b.type &&
        a.contentRef === p.id + '/' + version &&
        same(a.sourceRefs, source.sourceRefs) &&
        a.synthetic === source.synthetic &&
        a.classification === source.classification,
    )
    requireThat(
      a.content === build(b) && a.sha256 === (await hash(a.content)),
      'The file or its digest differs from this project revision.',
    )
  }
  requireThat(Array.isArray(p.evidence) && p.evidence.length <= 400)
  let i = 0,
    expectedState = 'draft'
  for (const a of p.artifacts) {
    if (a.version === p.revision) expectedState = 'checked'
    for (const required of structural(p, a)) {
      const row = p.evidence[i++]
      requireThat(
        keys(row, { id: 0, ...required }) &&
          validId(row.id) &&
          !ids.has(row.id) &&
          Object.entries(required).every(([k, v]) => row[k] === v),
        'Recorded checks disagree with the replay. Restore the original export.',
      )
      ids.add(row.id)
    }
    while (i < p.evidence.length && p.evidence[i].artifactId === a.id) {
      const row = p.evidence[i++]
      requireThat(
        keys(row, {
          ...identity(p, a),
          id: 0,
          criterionId: 0,
          checkKind: 0,
          status: 0,
          rationale: 0,
          reviewerLabel: 0,
          timestamp: 0,
        }),
      )
      requireThat(
        validId(row.id) &&
          !ids.has(row.id) &&
          validDate(row.timestamp) &&
          row.timestamp >= a.timestamp &&
          (!p.revisions[a.version] || row.timestamp <= p.revisions[a.version].updatedAt) &&
          row.projectId === p.id &&
          row.testRef === a.sha256 &&
          row.criterionId === 'quality',
      )
      ids.add(row.id)
      requireThat(
        ['self', 'human'].includes(row.checkKind) &&
          ['pass', 'fail', 'review-needed'].includes(row.status) &&
          text(row.rationale, 2000) &&
          row.rationale.trim() &&
          text(row.reviewerLabel, 80) &&
          row.reviewerLabel.trim(),
      )
      requireThat(row.checkKind === 'human' || row.reviewerLabel === 'Learner')
      if (row.status === 'pass') requireThat(structural(p, a).every((e) => e.status === 'pass'))
      if (a.version === p.revision && row.checkKind === 'human') expectedState = 'reviewed'
    }
  }
  requireThat(i === p.evidence.length && p.status === expectedState)
  return true
}
