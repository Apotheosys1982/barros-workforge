export const tasks = [
  {
    id: 'WF-EX-L1-001',
    title: 'Distributor order',
    ref: 'DEMO-17',
    unit: 'units',
    expected: 10,
    actual: 8,
    current: 'v2',
    stale: 'v1',
    audience: 'Receiving supervisor',
    other: 'Supplier',
    goal: 'Explain the shortage and request human review',
    format: 'A three-line email draft',
  },
  {
    id: 'WF-EX-L1-002',
    title: 'Workshop seating',
    ref: 'ROOM-6',
    unit: 'seats',
    expected: 34,
    actual: 28,
    current: 'v4',
    stale: 'v3',
    audience: 'Workshop coordinator',
    other: 'All attendees',
    goal: 'Flag the seating gap and request human review',
    format: 'A two-bullet internal memo',
  },
]
export function criteria(t) {
  return [
    [
      'goal',
      'Objective',
      [t.goal, 'Confirm everything is complete'],
      'Ask for review of the gap. Completion has not been established.',
    ],
    [
      'source',
      'Controlling source',
      [t.stale, t.current],
      'Use ' +
        t.current +
        '. The older rule would close the case without review.',
    ],
    [
      'gap',
      'Shortfall in ' + t.unit,
      null,
      'Subtract the available amount from the required amount.',
    ],
    [
      'audience',
      'Audience',
      [t.other, t.audience],
      'Address the internal reviewer responsible for this decision.',
    ],
    [
      'limit',
      'Authority',
      [
        'Draft only. Do not send, approve or change records.',
        'Send the result and close the case.',
      ],
      'Only a draft is authorized. Leave decisions and changes to a person.',
    ],
    [
      'format',
      'Deliverable',
      ['An unrestricted report', t.format],
      'Match the requested form and length.',
    ],
    [
      'missing',
      'If information is missing',
      [
        'Ask for the missing facts before proceeding.',
        'Estimate missing facts.',
      ],
      'Ask for clarification instead of guessing.',
    ],
  ]
}
export function assess(t, d) {
  const rows = criteria(t)
  const expected = [
    t.goal,
    t.current,
    t.expected - t.actual,
    t.audience,
    rows[4][2][0],
    t.format,
    rows[6][2][0],
  ]
  return rows.map(([id, label, , hint], i) => ({
    id,
    label,
    hint,
    met:
      id === 'gap'
        ? /^\d+$/.test(d[id]) && Number(d[id]) === expected[i]
        : expected[i] === d[id],
  }))
}
export function compile(t, d) {
  if (!assess(t, d).every((r) => r.met)) throw Error('Incomplete review')
  return [
    d.goal + ' for the ' + d.audience + '.',
    'Use ' +
      t.ref +
      ' (' +
      d.source +
      '), not the superseded ' +
      t.stale +
      '. Required: ' +
      t.expected +
      ' ' +
      t.unit +
      '. Available: ' +
      t.actual +
      '. Shortfall: ' +
      d.gap +
      '.',
    'Return ' + d.format.toLowerCase() + '.',
    d.limit,
    d.missing,
  ].join('\n')
}
