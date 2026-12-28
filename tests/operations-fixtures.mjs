// Hand-calculated controls. No imports from the grading implementation.
export const controls = [
  [
    'r8',
    'B4',
    'B2',
    'B2,B4',
    'List active files lacking signed disclosures for the branch manager.',
    'Linked B2 has unknown signature status.',
    'Hold open files until the broker can confirm the signature.',
  ],
  [
    'r5',
    'D3',
    'D2',
    'D2,D3',
    'Give receiving a report of unreadable or inconsistent scans.',
    'D2 has no scanned quantity and must be held.',
    'Quarantine missing scans before calculating differences.',
  ],
  [
    'r3',
    'P2',
    'P3',
    'P2,P3',
    'Tell training leads which staff need a demonstration or SOP renewal.',
    'P3 has no current acknowledgment despite passing.',
    'Recheck procedure expiry before any pilot access.',
  ],
]
export function path(n) {
  const [revision, , , forecast, objective, why, policy] = controls[n]
  return [
    { org: 'Fir & Grove', objective, analysis: '0', action: '1', source: '1' },
    Object.assign(
      {},
      ...['Larch', 'Cedar', 'Willow', 'Oak'].map((v, i) => ({
        ['agent' + i]: v,
        ['dept' + i]: ['Strategy', 'Operations', 'Technical', 'Assurance'][i],
        ['cap' + i]: String(i),
        ['scope' + i]: String(i),
      })),
    ),
    {
      challenge: '1',
      advice: '0',
      approval: '1',
      data: '1',
      plan: '0',
      operator: '1',
    },
    { forecast, claim: '1', why },
    {
      memory: '1',
      transfer: '0',
      revision,
      engineer: '2',
      ticket: 'QA-' + (30 + n),
    },
    { reviewer: '3', review: '0', prevention: '1', policy, check: '0' },
    {
      changed: ['B1,B2,B4', 'D2,D3,D4', 'P1,P2,P3'][n],
      decision: '0',
      next: 'Independent reviewer to reproduce the boundary on fresh records.',
    },
  ]
}
