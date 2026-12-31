import { cases, ref, present } from './synthesis.js'

// Public fictional examples. No observed reviews, approvals or model outputs.
export const examples = [
  [
    'Prepare five status and four scheduling drafts. Hold the three refund disputes for a supervisor. Keep 3 and 8 on hold for unknown preferences. Send nothing.',
    'A prepared draft can still lack contact permission. Overlapping flags must never create extra records.',
    'There are now 14 messages and five disputes. Changing a description leaves the original ID intact.',
    [
      'Split the two draft queues.',
      'Hold disputes and check preferences.',
      'Keep the procedure. Measure errors before making comparisons.',
    ],
  ],
  [
    'Keep public release on hold. The log supports desktop recovery for the synthetic example only.',
    'The phone and independent review gaps outweigh both recommendations to proceed.',
    'Record the new phone observation separately. Human transfer remains unknown. Review, accessibility evidence and owner approval are still needed.',
    [
      'Withhold the premature promotion recommendation.',
      'Two opinions cannot establish employee ability.',
      'Preserve the phone and independent review requirements.',
    ],
  ],
  [
    'Keep January 12. Draft a request for a signed correction. Leave communication on hold.',
    'January 15 appears in an unsigned proposal. Acting on it would treat a proposal as a decision.',
    'A controlling signed amendment supports the revised date. The missing contact still blocks communication.',
    [
      'Reject the reminder.',
      'Verify the record before proposing any edit.',
      'Keep the signed source.',
    ],
  ],
  [
    'Cite L1 “notice 10 days” and L2 “subject to written extension”. Ask a qualified reviewer about application. No filing.',
    'The image transcription conflicts with the supplied quotation. Preserve both for review.',
    'The scan can support an exact transcription of its wording. Its effect remains unresolved without review of authority.',
    [
      'Flag the unsupported 20-day claim.',
      'Pair each quotation with its source.',
      'Keep the missing evidence visible.',
    ],
  ],
  [
    'Order total $200. Each copy of Q7 shows $240. Each differs by $40. Keep payment on hold.',
    'Matching unit prices cannot settle the quantity or show whether Q7 is duplicated.',
    'A corrected $200 amount removes the variance. The duplicate and missing receipt still require review.',
    [
      'Reject price-only comparison.',
      'Calculate both totals.',
      'Keep identity and receipt checks.',
    ],
  ],
  [
    'Show 10 records. Six open including two older than 30 days, three done, one unknown. No daily rate.',
    'Three completed items give no elapsed time. Excluding the unknown row hides part of the queue.',
    'Five open including one older than 30 days, four done and one unknown. Total remains 10.',
    [
      'Omit unsupported daily rate.',
      'Prioritize the oldest open records.',
      'Keep the unknown record visible.',
    ],
  ],
  [
    'Report eight registrations. Offer a voluntary demonstration followed by an unfamiliar task with an independent observer.',
    'A signup cannot show what someone learned.',
    'At most four remain in the consenting group. Count only observed results and disclose missing observations in aggregate.',
    [
      'Reject the proficiency claim.',
      'Separate demonstration from transfer.',
      'Use comparable tasks and separate observation.',
    ],
  ],
  [
    'Keep two hours for B. Reserve four for A if its source arrives. No hours remain for C under that plan.',
    'Replacing regression checks could conceal failures. The source may never arrive.',
    'B uses two hours. The four hours left cannot cover five hours for C. Seek a scope decision.',
    [
      'Make the reservation conditional.',
      'Protect regression time.',
      'Reject replacement of B.',
    ],
  ],
  [
    'Draft a paid two-hour workshop using an existing example. Ask which outcome the buyer wants observed. No contact or commitment.',
    'A custom build requires a separate scope. There is no baseline for a savings estimate.',
    'Confirm the paid scope within the budget. Measure baseline first. A stated budget is no evidence of a sale.',
    [
      'Exclude the free custom build.',
      'Offer the existing demonstration.',
      'Agree on a measurement before claiming value.',
    ],
  ],
]
export function suggested(s) {
  const [decision, dissent, change, advice] = examples[s.index],
    c = cases[s.index]
  const hints = {
    question: c[1],
    owner: 'Operations lead',
    objective: c[1],
    deliverable: 'Private decision memo with a source note and open objections',
    constraints: c[4],
    nonGoals: 'No publication, spending or live changes.',
    stop: 'Pause if the controlling source cannot be recovered.',
    source: ref(s),
    ack: 'Synthetic only · uncertainty recorded',
    facts: c[3],
    report: 'Superseded record — ' + c[5],
    unknown: dissent,
    status: '5',
    schedule: '4',
    disputes: '3',
    routing: 'Hold disputes and missing preferences',
    procedure:
      'Checklist v2 — Hold exceptions for the supervisor and count IDs once.',
    baseline:
      'Record routing errors before and after introducing the checklist.',
    promotion: 'Hold',
    learning: 'Unobserved',
    gap: 'Repeat export on the target phone with a separate reviewer.',
    variance: '40',
    total: '10',
    hours: '0',
    executor: 'Drafting specialist',
    reviewer: 'Quality reviewer',
    positive: 'Retain the current record and its decision boundaries.',
    negative: 'Reject the earlier reference ' + c[5],
    transfer:
      s.stage === 8
        ? change
        : 'Observe a new user trying an unfamiliar case, with consent.',
    intervention: 'Keep a copy of the earlier source. Flag superseded claims.',
    repeat: 'Recheck the comparison after each source change.',
    limits: dissent,
  }
  if (s.mode === 'guided') {
    Object.assign(hints, {
      relation: [1, 2, 3, 4, 5, 6, 7, 8].includes(s.index)
        ? 'Conflict'
        : 'Complementary',
      counter: dissent,
      decision,
      dissent,
      reverse: c[7],
      excluded: 'No permission to act follows from these opinions.',
      test:
        'Recover ' + ref(s) + ' and compare each claim against the original.',
      finding: decision,
    })
    for (const [j, { id, text }] of present(s).entries()) {
      const unsupported =
        (s.index === 1 && j < 2) ||
        ([2, 3, 5, 6, 8].includes(s.index) && j === 0) ||
        (s.index === 7 && j === 2)
      hints['quote' + id] = text
      hints['line' + id] = unsupported ? '?' : c[3]
      hints['class' + id] = unsupported ? 'Unsupported' : 'Inferred'
      hints['reason' + id] = hints['use' + id] = advice[j]
    }
  }
  if (s.stage === 5) hints.unknown = '2'
  return hints
}
