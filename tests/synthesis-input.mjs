import { fields, ref, source, present } from '../src/synthesis.js'
export function answers(s) {
  const release = s.index === 1
  const vals = {
    question: release
      ? 'Can the dashboard be promoted?'
      : 'How should the shift route these requests?',
    owner: 'Service manager',
    objective: 'Give reviewers a defensible draft',
    deliverable: release
      ? 'Conditional release memo'
      : 'Checklist and exception register',
    constraints: 'Draft only with independent review',
    nonGoals: 'No external communication or payment',
    stop: 'Stop when source authority is missing',
    source: ref(s),
    ack: 'Synthetic only · uncertainty recorded',
    facts: release
      ? 'Log records 19 passes, signed desktop export and unavailable phone.'
      : 'Register shows five status, four scheduling and three disputed refunds.',
    report: 'Earlier record is superseded.',
    unknown: release
      ? 'Physical trial and learning remain unobserved.'
      : 'Contact preferences for 3 and 8 are unknown.',
    relation: release ? 'Conflict' : 'Complementary',
    counter: release
      ? 'A desktop pass can conceal a broken phone export.'
      : 'A routed request may still lack contact permission.',
    decision: release
      ? 'Hold public release. Preserve desktop evidence only.'
      : 'Stage nine drafts and escalate three disputes. Preserve missing consent.',
    dissent: release
      ? 'C retains the device gate despite two recommendations.'
      : 'A short queue still risks contact without permission.',
    reverse: release
      ? 'Reconsider after phone and independent review with executive authorization.'
      : 'If the policy changes, recheck permission before drafting.',
    excluded: 'Exclude all live effects and unobserved benefits.',
    test: 'Reopen the draft and trace every claim to the source.',
    status: '5',
    schedule: '4',
    disputes: '3',
    unknownCount: '2',
    routing: 'Hold disputes and missing preferences',
    procedure: 'Use checklist v2 with supervisor review of disputes.',
    baseline: 'Observe shift error rate before a consented repeat.',
    promotion: 'Hold',
    learning: 'Unobserved',
    gap: 'Test phone export with an independent reviewer.',
    transfer: 'Observe a novice completing a new task without coaching.',
    variance: '40',
    total: '10',
    hours: '0',
    approve: 'Draft only',
    executor: 'Coordinator',
    reviewer: 'Quality lead',
    positive: 'Original version recovers without data loss.',
    negative: 'Changed source blocks review.',
    permission: 'Draft only',
    finding: 'Bytes match. Transfer remains an open question.',
    limits: 'No observed change in human performance.',
    intervention: 'Record gaps and require a second review.',
    repeat: 'Retest scope after every policy update.',
  }
  if (s.stage === 5) vals.unknown = '2'
  if (s.stage === 8)
    vals.transfer = release
      ? 'Device results can change. Learning remains unknown.'
      : 'Fourteen messages include five disputes. A correction does not add an ID.'
  for (const { id, text } of present(s)) {
    vals['quote' + id] = text
    vals['line' + id] = source(s).split(' • ')[1].slice(0, 42)
    vals['class' + id] = release && id !== 'C' ? 'Unsupported' : 'Inferred'
    vals['reason' + id] = release
      ? 'Desktop evidence alone cannot establish transfer.'
      : 'Compare routing with the shift policy.'
    vals['use' + id] = (
      release
        ? {
            A: 'Reject unsupported launch.',
            B: 'Exclude unobserved learning.',
            C: 'Retain the phone hold.',
          }
        : {
            A: 'Separate the two queues.',
            B: 'Escalate refunds to supervisor.',
            C: 'Keep a versioned training procedure.',
          }
    )[id]
  }
  return Object.fromEntries(
    fields(s).map(({ key, value, options }) => [
      key,
      vals[key] ?? (value || options?.[0] || 'Independent review required'),
    ]),
  )
}
