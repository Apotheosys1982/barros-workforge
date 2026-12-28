import registry from '../curriculum/academy.json' with { type: 'json' }
import exercises from '../curriculum/exercises.json' with { type: 'json' }
import market from '../curriculum/demand.json' with { type: 'json' }
export const { paths, sequence } = registry
export const source = (p) => market.entries.find((d) => d.id === p.demand)
export const scenario = (p, t) => exercises[p.kind]?.[+t]
export function records(p, t) {
  const rows = scenario(p, t)?.rows || p.values
  return rows.map((v, i) => {
    const r = {
      id: 'ABCDE'[i],
      item: (t ? ['Orchid', 'Willow', 'Elm', 'Rose', 'Mint'] : p.items)[i],
      day: i < 2 ? '28' : '27',
      owner: ['West', 'East', 'South'][i % 3],
    }
    if (p.kind === 'operations') return { ...r, status: v[0], value: v[1] }
    if (p.kind === 'crm')
      return {
        ...r,
        status: v[0],
        contact: v[1],
        idle: v[2],
        due: v[3],
        value: p.values[i] ?? 700,
      }
    if (p.kind === 'transactions')
      return {
        ...r,
        source: 'PO-' + (i + 1),
        value: v[0],
        cents: v[1],
        qty: v[2],
        price: v[3],
      }
    return { ...r, value: v }
  })
}
export function analyze(p, rows, limits = {}) {
  const seen = new Set()
  return rows.map((r, i) => {
    if (
      !r ||
      !['id', 'item', 'day', 'owner'].every(
        (k) => typeof r[k] === 'string' && r[k].trim(),
      ) ||
      !['27', '28'].includes(r.day) ||
      !Number.isSafeInteger(r.value) ||
      r.value < 0
    )
      throw Error('Missing or invalid field on row ' + (i + 1))
    if (seen.has(r.id)) throw Error('Duplicate ID ' + r.id)
    seen.add(r.id)
    let status = r.status,
      issues = []
    if (p.kind === 'crm') {
      if (
        !['New', 'Won', 'Lost', 'Proposal'].includes(status) ||
        !r.contact?.trim() ||
        ![r.idle, r.due].every(Number.isInteger) ||
        r.idle < 0 ||
        r.due < 1 ||
        r.due > 31
      )
        throw Error('Invalid pipeline fields')
      if (
        rows.filter(
          (x) =>
            x?.contact?.trim().toLowerCase() === r.contact.trim().toLowerCase(),
        ).length > 1
      )
        issues.push('Repeated contact')
      if (['Proposal', 'New'].includes(status)) {
        if (r.idle > (limits.stale ?? 14)) issues.push('Stale')
        if (r.due < 28) issues.push('Overdue')
      }
    } else if (p.kind === 'transactions') {
      if (r.source !== 'PO-' + (r.id.charCodeAt(0) - 64))
        throw Error('Source mismatch')
      if (
        !Number.isSafeInteger(r.cents) ||
        r.cents < 0 ||
        ![r.qty, r.price].every(
          (x) => x === null || (Number.isSafeInteger(x) && x >= 0),
        )
      )
        throw Error('Invalid quantity or price')
      if ([r.qty, r.price].includes(null)) issues.push('Missing')
      if (r.qty !== null && r.qty !== r.value) issues.push('Quantity')
      if (r.price !== null && r.price !== r.cents) issues.push('Price')
      status = issues.length ? 'Review' : 'Matched'
    } else if (p.kind === 'operations') {
      if (!['Open', 'Closed'].includes(status))
        throw Error('Invalid order status')
      if (status === 'Open' && r.value > (limits.late ?? 30)) issues.push('Late')
    } else {
      const flag =
        p.direction === 'below' ? r.value < p.target : r.value > p.target
      status = flag ? 'Review' : 'On track'
      if (flag) issues.push('Threshold')
    }
    return { ...r, status, issues }
  })
}
export const filterRows = (a, s) =>
  a.filter(
    (r) =>
      (!s.status || s.status === r.status) &&
      (!s.day || s.day === r.day) &&
      (!s.queue || r.issues.length),
  )
export function metrics(p, a) {
  const n = a.length,
    count = (x) => a.filter((r) => r.issues.includes(x)).length
  const avg = n ? +(a.reduce((sum, r) => sum + r.value, 0) / n).toFixed(2) : '—'
  const common = { Records: n }
  if (p.kind === 'crm')
    return {
      ...common,
      'Won %': n
        ? +((100 * a.filter((r) => r.status === 'Won').length) / n).toFixed(2)
        : '—',
      Stale: count('Stale'),
      Overdue: count('Overdue'),
    }
  if (p.kind === 'transactions')
    return {
      ...common,
      Incomplete: count('Missing'),
      Quantity: count('Quantity'),
      Price: count('Price'),
    }
  if (p.kind === 'operations')
    return {
      ...common,
      'Mean min': avg,
      Open: a.filter((r) => r.status === 'Open').length,
      Late: count('Late'),
    }
  return { ...common, ['Mean · ' + p.measure]: avg, Review: count('Threshold') }
}
export const lessons = [
  [
    'Prompt engineering',
    'Name a decision, an audience and an output. “Build a dashboard” leaves the reader guessing what to do next.',
    'What should the agent deliver?',
    ['A polished screen', 'A filtered queue with reasons for each flag'],
    1,
    'A queue gives the reader an observable next action.',
    'WF-M02',
  ],
  [
    'Context engineering',
    'Select evidence and define its limits. Freeze the date so that a late item means the same thing tomorrow.',
    'What can count as evidence?',
    [
      'The supplied revision and its field definitions',
      'A plausible replacement for each missing value',
    ],
    0,
    'Invented values hide gaps. Keep missing fields visible.',
    'WF-M03',
  ],
  [
    'Harness engineering',
    'A harness surrounds the model with inputs, allowed tools, checks and a stopping rule. Simulate a record that fails validation.',
    'What should the harness do?',
    [
      'Repair and publish automatically',
      'Stop, explain the error and ask a reviewer',
    ],
    1,
    'A failed check must close the write path. A prompt alone cannot enforce permissions.',
    'WF-M29',
  ],
  [
    'Graph engineering',
    'Draw the work as nodes (tasks) and edges (dependencies). A branch sends failed checks to review. A corrected record must pass validation again.',
    'Where does a correction go?',
    ['Review → validate → calculate', 'Review → calculate → validate'],
    0,
    'Validate before counting. Limit retries and escalate a repeated failure.',
    'WF-M23',
  ],
]
export const delivery = [
  'Local file',
  'Local server',
  'Private hosting',
  'Public sandbox',
]
export const notes = [
  'Bundle inline assets for offline use. Test without network access.',
  'Serve modules over loopback HTTP. Opening a file may block module imports.',
  'Require sign-in and check access with an unauthorized account.',
  'Use synthetic data only. Test anonymous access, link previews and recovery before sharing.',
]
export function initial(p, t = false) {
  const f = scenario(p, t)
  return {
    version: 1,
    id: p.id,
    t,
    objective: p.decision,
    context: f?.title || p.name,
    limit: 'No external actions',
    host: 0,
    style: 'System theme',
    choices: [],
    history: [],
    status: '',
    day: '',
    queue: false,
    answer: '',
    ids: '',
    scale: '',
    policy: '',
    checked: false,
  }
}
export function contract(p, s) {
  const fixture = records(p, s.t)
  return {
    role: 'Frontend engineer assisting ' + p.users,
    objective: s.objective,
    context: s.context + ' • 28 Dec 2026 snapshot',
    inputs: p.id + '-' + Number(s.t) + '-v1 synthetic records only',
    data:
      Object.keys(fixture[0]).join(', ') +
      ' • unique IDs, required fields, reject invalid values. ' +
      rule(p),
    technical:
      'Semantic HTML, responsive CSS, JavaScript and validated JSON. Explain dependencies.',
    visual:
      s.style +
      '. ' +
      p.visual +
      '. Zero baseline, labeled units and keyboard controls.',
    functions:
      'Filter by date and status, inspect records and show empty states. ' +
      lessons
        .map((l, i) => (l[3][s.choices[i]] === l[3][l[4]] ? l[3][l[4]] : ''))
        .filter(Boolean)
        .join('. '),
    authority: 'Read only. Simulate human review only. ' + s.limit,
    deployment: delivery[s.host] + '. ' + notes[s.host],
    acceptance:
      'Compare ' +
      Object.keys(metrics(p, [])).join(', ') +
      ' with independent fixtures. Test duplicates, missing data and mobile layout. ' +
      p.failure +
      '.',
    recovery:
      'Return runnable source, tests, defects, hashes and restore steps. No publishing.',
  }
}
export function rule(p) {
  return (
    {
      operations:
        'Mean = total minutes ÷ visible orders. Only open orders over 30 minutes are late.',
      crm: 'Won % = 100 × won ÷ visible opportunities. Normalize contact case and spaces. New and Proposal are open. Flag idle > 14 days and follow-up due before 28 Dec independently.',
      transactions:
        'Compare source units and cents to proposed units and cents. Count each incomplete line once. Route blanks and mismatches for correction. Only exact matches can be approved.',
    }[p.kind] ||
    `Review ${p.measure} ${p.direction} ${p.target}. Divide the visible sum by its record count.`
  )
}
export function grade(p, s) {
  const f = scenario(p, s.t)
  const [status, day, value, ids] = f.expected
  const feedback = []
  const visible = filterRows(analyze(p, records(p, s.t)), s)
  const measure = metrics(p, visible)
  const actual = measure['Mean min'] ?? measure['Won %'] ?? measure.Incomplete
  const flags = visible
    .filter((r) =>
      r.issues.some((x) => ['Stale', 'Late', 'Quantity', 'Price'].includes(x)),
    )
    .map((r) => r.id)
    .join('')
  if (actual !== Number(value) || flags !== ids)
    feedback.push(
      'Visible results disagree with the independent key. Recheck filters and record flags.',
    )
  if (!s.objective.trim() || !s.context.trim() || !s.limit.trim())
    feedback.push('Restore the objective, context and constraint.')
  lessons.forEach((l, i) => {
    if (s.choices[i] !== l[4]) feedback.push(l[0] + ' • ' + l[5])
  })
  if (s.status !== status || s.day !== day || s.queue)
    feedback.push('Check both filters and turn off the exception-only view.')
  if (!s.answer.trim() || Number(s.answer) !== Number(value))
    feedback.push('Recalculate using the requested rows. ' + rule(p))
  if (s.ids.toUpperCase().replace(/[ ,]/g, '') !== ids)
    feedback.push(
      'Inspect each flagged row. Separate missing values, duplicates and mismatches.',
    )
  if (s.policy !== 'review')
    feedback.push('Keep the source read only. Route uncertainty to a person.')
  if (s.scale !== 'zero')
    feedback.push('A truncated bar exaggerates differences. Start at zero.')
  if (p.kind === 'transactions') {
    const a = analyze(p, records(p, s.t))
    if (
      a.some(
        (r) =>
          r.issues.length &&
          s.history.findLast((h) => h.id === r.id)?.action !== 'Route',
      )
    )
      feedback.push('Route every unresolved line to its owner.')
  }
  return feedback
}
export function validate(p, s) {
  const check = (ok) => {
    if (!ok) throw Error('Invalid or stale exercise package')
  }
  check(typeof s.t === 'boolean' && (!s.t || scenario(p, true)))
  const base = initial(p, s.t)
  check(
    Object.keys(base).length === Object.keys(s).length &&
      Object.entries(base).every(
        ([k, v]) =>
          Object.hasOwn(s, k) &&
          typeof s[k] === typeof v &&
          (typeof v !== 'string' || s[k].length <= 250),
      ),
  )
  check(
    s.version === 1 &&
      p.id === s.id &&
      Number.isInteger(s.host) &&
      delivery[s.host] &&
      ['System theme', 'Light', 'Dark'].includes(s.style),
  )
  check(
    Array.isArray(s.choices) &&
      s.choices.length <= 4 &&
      s.choices.every((n) => [0, 1, null].includes(n)),
  )
  const a = analyze(p, records(p, s.t))
  check(
    (!s.status || a.some((r) => r.status === s.status)) &&
      ['', '27', '28'].includes(s.day) &&
      ['', 'zero', 'crop'].includes(s.scale) &&
      ['', 'review', 'write'].includes(s.policy),
  )
  check(
    Array.isArray(s.history) &&
      s.history.length <= 100 &&
      s.history.every((h) => {
        const row = a.find((r) => r.id === h.id)
        return (
          p.kind === 'transactions' &&
          row &&
          Object.keys(h).length === 2 &&
          [
            'Route',
            'Hold',
            ...(!row.issues.length ? ['Approve'] : []),
          ].includes(h.action)
        )
      }),
  )
  check(!s.checked || scenario(p, s.t))
  return s
}
export function pack(p, s) {
  validate(p, s)
  return {
    format: 'WorkForge/academy/1',
    state: s,
    order: contract(p, s),
    fixture: records(p, s.t),
    visible: metrics(p, filterRows(analyze(p, records(p, s.t)), s)),
    feedback: s.checked ? grade(p, s) : null,
  }
}
export function recover(raw) {
  if (raw.length > 50000) throw Error('File too large')
  const file = JSON.parse(raw),
    s = file.state,
    p = paths.find((x) => x.id === s.id)
  if (!p || JSON.stringify(pack(p, s)) !== JSON.stringify(file))
    throw Error('Inconsistent source, constraint or result')
  return s
}
// Simulate the review loop without calling any tools or writing to the source.
export function trace(p, s, failure) {
  const events = ['Read ' + p.id]
  if (s.choices[1] !== 0)
    return [...events, 'Blocked • select the authoritative snapshot']
  if (s.choices[2] !== 1)
    return [...events, 'Blocked • configure a read-only harness']
  const rows = records(p, s.t)
  for (let attempt = 0; attempt < 2; attempt++) {
    events.push('Validate')
    try {
      const input =
        failure === 'clean' || (failure === 'repair' && attempt)
          ? rows
          : rows.concat(rows[0])
      const checked = analyze(p, input)
      return [...events, 'Calculate ' + checked.length + ' rows', 'Inspect']
    } catch (e) {
      events.push(e.message)
      if (attempt) return [...events, 'Escalate to owner']
      if (s.choices[3] !== 0)
        return [...events, 'Blocked • review must lead back to validation']
      events.push('Human review')
    }
  }
}
