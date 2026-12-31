// A facilitator receives one learner-selected project summary per file. Only
// the allowlisted fields below cross this boundary, never a stored project.
import { uid, now, hash, validId, validDate, schema as version } from './shared.js'
import { roles } from './learn-paths.js'

const scope = 'facilitator/project-summary'
export const maxSummaryBytes = 24000
export const periodDays = 90
const maxProjects = 100
export const roleLabels = Object.fromEntries([['', 'Independent'], ...roles.map((r) => [r.id, r.title])])
export const skills = {
  instruction: 'Direct a task',
  calculation: 'Check a calculation',
  macro: 'Preserve a macro',
}
const requireThat = (condition, message = 'Invalid summary. Export the current project again.') => {
  if (!condition) throw Error(message)
}
function shape(value, keys) {
  requireThat(
    value &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      Object.keys(value).length === keys.length &&
      keys.every((k) => Object.hasOwn(value, k)),
    'Unexpected or missing fields. Use a facilitator summary, never a full portfolio.',
  )
}
function label(value, limit, required = true) {
  requireThat(
    typeof value === 'string' &&
      value.length <= limit &&
      value === value.trim() &&
      (!required || value.trim()) &&
      !/[\ud800-\udfff\u0000-\u001F\u007F<>\u202A-\u202E\u2066-\u2069]/u.test(value),
    'Use short plain-text labels without markup or control characters.',
  )
}
const unique = (values) => new Set(values).size === values.length
const validHash = (h) => typeof h === 'string' && /^[0-9a-f]{64}$/.test(h)
const before = (a, b) => validDate(a) && Date.parse(a) <= Date.parse(b)

export function criteria(type) {
  const core = ['brief', 'content', 'constraints', 'integrity']
  return type === 'calculation'
    ? [...core, 'calculation']
    : type === 'macro'
      ? [...core, 'fidelity']
      : core
}

export function teamInitial() {
  return { learnKey: uid(), handout: '', records: [], revoked: [] }
}
function validatePayload(b, consent = true) {
  shape(b, [
    'schemaVersion',
    'consentScope',
    'explicitShareConsent',
    'demoFlag',
    'learnerAlias',
    'learnerId',
    'exportedAt',
    'manifest',
    'evidenceRefs',
  ])
  requireThat(
    b.schemaVersion === version &&
      b.consentScope === scope &&
      b.explicitShareConsent === consent &&
      b.demoFlag === false,
    'Import only a non-demo facilitator summary with explicit sharing consent.',
  )
  requireThat(
    validId(b.learnerId) && validDate(b.exportedAt) && Date.parse(b.exportedAt) <= Date.now() + 300000,
  )
  label(b.learnerAlias, 36)
  requireThat(
    Array.isArray(b.manifest) &&
      b.manifest.length === 1 &&
      Array.isArray(b.evidenceRefs) &&
      b.evidenceRefs.length <= 7,
  )
  const [p] = b.manifest
  shape(p, [
    'projectId',
    'revision',
    'updatedAt',
    'role',
    'useCase',
    'blocker',
    'status',
    'artifactId',
    'artifactType',
    'artifactHash',
  ])
  label(p.useCase, 120)
  label(p.blocker, 140, false)
  requireThat(
    validId(p.projectId) &&
      Number.isSafeInteger(p.revision) &&
      p.revision > 0 &&
      before(p.updatedAt, b.exportedAt),
  )
  requireThat(typeof p.role === 'string' && Object.hasOwn(roleLabels, p.role))
  requireThat(p.projectId !== b.learnerId && p.revision <= 40)
  if (p.status === 'draft') {
    requireThat(
      !b.evidenceRefs.length && p.artifactId === '' && p.artifactType === '' && p.artifactHash === '',
      'Drafts cannot claim evidence for a checked revision.',
    )
    return
  }
  requireThat(
    ['checked', 'reviewed'].includes(p.status) &&
      validId(p.artifactId) &&
      validHash(p.artifactHash) &&
      typeof p.artifactType === 'string' &&
      Object.hasOwn(skills, p.artifactType),
  )
  const expected = criteria(p.artifactType)
  const keys = []
  for (const e of b.evidenceRefs) {
    shape(e, ['id', 'checkKind', 'criterionId', 'status', 'timestamp'])
    requireThat(validId(e.id) && before(e.timestamp, b.exportedAt))
    if (e.checkKind === 'structural')
      requireThat(expected.includes(e.criterionId) && ['pass', 'fail'].includes(e.status))
    else
      requireThat(
        ['human', 'self'].includes(e.checkKind) &&
          e.criterionId === 'quality' &&
          ['pass', 'fail', 'review-needed'].includes(e.status),
      )
    keys.push(e.checkKind + '/' + e.criterionId)
  }
  requireThat(
    unique(keys) &&
      unique(b.evidenceRefs.map((e) => e.id)) &&
      expected.every((k) => keys.includes('structural/' + k)),
    'Missing checks or duplicate evidence.',
  )
  const structural = b.evidenceRefs.filter((e) => e.checkKind === 'structural')
  const reviews = b.evidenceRefs.filter((e) => e.checkKind !== 'structural')
  requireThat(
    unique([b.learnerId, p.projectId, p.artifactId, ...b.evidenceRefs.map((e) => e.id)]) &&
      structural.every(
        (e) => e.timestamp === structural[0].timestamp && before(p.updatedAt, e.timestamp),
      ) &&
      reviews.every((e) => before(structural[0].timestamp, e.timestamp)),
    'Conflicting timestamps or identifiers.',
  )
  requireThat(
    !structural.some((e) => e.status === 'fail') || !reviews.some((e) => e.status === 'pass'),
    'A failed check conflicts with a positive review.',
  )
  requireThat(
    (p.status === 'reviewed') === keys.includes('human/quality'),
    'Reported review and evidence disagree.',
  )
}
function parts(record) {
  const { checksums, ...payload } = record
  validatePayload(payload)
  requireThat(
    Array.isArray(checksums) && checksums.length === 1 && validHash(checksums[0]),
    'Missing summary checksum.',
  )
  return payload
}
export function validateTeam(team) {
  shape(team, ['learnKey', 'handout', 'records', 'revoked'])
  requireThat(validId(team.learnKey) && typeof team.handout === 'string' && team.handout.length <= 24000)
  requireThat(
    Array.isArray(team.records) &&
      team.records.length <= maxProjects &&
      Array.isArray(team.revoked) &&
      team.revoked.length <= 1000 &&
      team.revoked.every((id) => validId(id)),
    'Facilitator storage limit reached or invalid records.',
  )
  const ids = [...team.revoked]
  for (const row of team.records) ids.push(parts(row).manifest[0].projectId)
  requireThat(unique(ids), 'This project has been revoked or already imported.')
  const contentIds = team.records
    .flatMap((r) => [r.manifest[0].artifactId, ...r.evidenceRefs.map((e) => e.id)])
    .filter(Boolean)
  requireThat(
    unique([...ids, ...contentIds, ...new Set(team.records.map((r) => r.learnerId))]),
    'Evidence already belongs to another record.',
  )
  return true
}
async function verify(record) {
  requireThat(
    (await hash(JSON.stringify(parts(record)))) === record.checksums[0],
    'File changed. Request a fresh summary.',
  )
}
export async function checkTeam(team) {
  validateTeam(team)
  for (const record of team.records) await verify(record)
  return true
}

// No write, until a consent action confirms these exact fields.
export function prepareSummary(project, learnerId, fields) {
  const a =
    project.status === 'draft'
      ? null
      : project.artifacts.find((a) => a.id === project.artifactIds.at(-1))
  requireThat(
    !a?.synthetic,
    'Keep the lesson example for practice. Create and check your own artifact before sharing a summary.',
  )
  const latest = new Map()
  if (a)
    for (const e of project.evidence) {
      if (e.artifactId !== a.id || e.projectId !== project.id || e.checkKind === 'model-advisory')
        continue
      const { id, checkKind, criterionId, status, timestamp } = e
      const key = checkKind + '/' + criterionId
      if (!latest.has(key) || Date.parse(timestamp) >= Date.parse(latest.get(key).timestamp))
        latest.set(key, { id, checkKind, criterionId, status, timestamp })
    }
  const payload = {
    schemaVersion: version,
    consentScope: scope,
    explicitShareConsent: false,
    demoFlag: false,
    learnerAlias: fields.alias.trim(),
    learnerId,
    exportedAt: now(),
    manifest: [
      {
        projectId: project.id,
        revision: project.revision,
        updatedAt: project.updatedAt,
        role: project.selectedPathId || '',
        useCase: fields.useCase.trim(),
        blocker: fields.blocker.trim(),
        status: project.status,
        artifactId: a?.id || '',
        artifactType: a?.type || '',
        artifactHash: a?.sha256 || '',
      },
    ],
    evidenceRefs: [...latest.values()],
  }
  validatePayload(payload, false)
  return payload
}
export async function consentedFile(payload, consent) {
  requireThat(consent === true, 'Review the summary and consent before downloading.')
  const confirmed = { ...payload, explicitShareConsent: true }
  validatePayload(confirmed)
  return JSON.stringify({ ...confirmed, checksums: [await hash(JSON.stringify(confirmed))] }, null, 2)
}

function hasNewEvidence(previous, row) {
  const [a] = previous.manifest,
    [b] = row.manifest
  if (b.revision !== a.revision) {
    const oldEvidence = new Set(previous.evidenceRefs.map((e) => e.id))
    return (
      b.revision > a.revision &&
      before(a.updatedAt, b.updatedAt) &&
      (!b.artifactId || b.artifactId !== a.artifactId) &&
      row.evidenceRefs.every((e) => !oldEvidence.has(e.id))
    )
  }
  // Checking a draft or reviewing an existing artifact adds evidence without
  // revising the brief. A file re-export alone must not refresh that evidence.
  if (a.updatedAt !== b.updatedAt || a.role !== b.role) return false
  if (a.status === 'draft') return b.status !== 'draft'
  if (
    a.artifactHash !== b.artifactHash ||
    a.artifactType !== b.artifactType ||
    a.artifactId !== b.artifactId
  )
    return false
  let changed = row.evidenceRefs.length > previous.evidenceRefs.length
  for (const e of previous.evidenceRefs) {
    const replacement = row.evidenceRefs.find(
      (r) => r.checkKind === e.checkKind && r.criterionId === e.criterionId,
    )
    if (!replacement) return false
    if (e.id === replacement.id) {
      if (e.status !== replacement.status || e.timestamp !== replacement.timestamp) return false
    } else {
      if (e.checkKind === 'structural' || !before(e.timestamp, replacement.timestamp)) return false
      changed = true
    }
  }
  return changed
}
export async function importSummary(team, text) {
  requireThat(
    typeof text === 'string' && new TextEncoder().encode(text).length <= maxSummaryBytes,
    'Use a smaller summary file.',
  )
  const row = JSON.parse(text)
  await verify(row)
  const p = row.manifest[0]
  requireThat(!team.revoked.includes(p.projectId), 'This share was revoked here.')
  const previous = team.records.find((r) => r.manifest[0].projectId === p.projectId)
  if (previous) {
    requireThat(
      previous.learnerId === row.learnerId &&
        hasNewEvidence(previous, row) &&
        before(previous.exportedAt, row.exportedAt),
      'Duplicate, conflicting or older revision. Keep the current record.',
    )
  }
  const next = { ...team, records: [...team.records.filter((r) => r !== previous), row] }
  validateTeam(next)
  return next
}

export function forgetSummary(team, id, revoke) {
  requireThat(
    team.records.some((r) => r.manifest[0].projectId === id),
    'Missing summary.',
  )
  const next = {
    ...team,
    records: team.records.filter((r) => r.manifest[0].projectId !== id),
    revoked: revoke ? [...team.revoked, id] : team.revoked,
  }
  validateTeam(next)
  return next
}

function line(b, time) {
  const [p] = b.manifest
  // Re-exporting old evidence or changing a label cannot refresh old checks.
  const structural = b.evidenceRefs.filter((e) => e.checkKind === 'structural')
  const date = structural.length
    ? Math.min(...structural.map((e) => Date.parse(e.timestamp)))
    : Date.parse(p.updatedAt)
  const stale = time - date > periodDays * 86400000
  const checked = structural.length > 0
  const failed = structural.filter((e) => e.status === 'fail').map((e) => e.criterionId)
  const clear = checked && !failed.length
  const self = b.evidenceRefs.find((e) => e.checkKind === 'self')?.status
  const human = b.evidenceRefs.find((e) => e.checkKind === 'human')?.status
  let next
  if (stale) next = 'Revisit the task and run fresh checks.'
  else if (!checked) next = 'Finish an output and check it.'
  else if (failed.length) next = 'Repair and retest ' + failed.join(', ') + '.'
  else if ((self && self !== 'pass') || (human && human !== 'pass'))
    next = 'Resolve review feedback, then repeat the trial.'
  else if (!human) next = 'Ask a person to try a changed input.'
  else next = 'Repeat the task in another setting.'
  return {
    ...p,
    checks: b.evidenceRefs,
    alias: b.learnerAlias,
    learnerId: b.learnerId,
    checked,
    clear,
    stale,
    self,
    human,
    next,
    failed,
    latest: date,
  }
}
export function report(records, time = Date.now()) {
  const rows = records.map((b) => line(b, time))
  const active = rows.filter((r) => !r.stale)
  const groups = [...new Set(active.map((r) => r.role))].map((role) => {
    const projects = active.filter((r) => r.role === role)
    return {
      role,
      count: projects.length,
      skills: Object.keys(skills).map((type) => {
        const samples = projects.filter((p) => p.artifactType === type)
        return {
          type,
          count: samples.length,
          clear: samples.filter((p) => p.clear).length,
          reviewed: samples.filter((p) => p.human).length,
        }
      }),
    }
  })
  return {
    rows,
    groups,
    projects: rows.length,
    people: new Set(rows.map((r) => r.learnerId)).size,
    current: active.length,
    checked: active.filter((r) => r.checked).length,
    clear: active.filter((r) => r.clear).length,
    reviewed: active.filter((r) => r.human).length,
    self: active.filter((r) => r.self).length,
  }
}
