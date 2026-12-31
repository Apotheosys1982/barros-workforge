// Only carry quantities across an explicit revision to the preceding learner turn.
// A new comparison must establish both operands. No assistant output is evidence.
function read(text) {
  const counts = {},
    units = new Set()
  const q = text.toLowerCase()
  const label =
    'ordered|expected|requested|scheduled|delivered|arrived|received|counted|shipped'
  const pattern = new RegExp(
    '\\b(?:(\\d+) +(?:([a-z]+) +)?(' +
      label +
      ')|(' +
      label +
      ')[: ]+ *(\\d+))\\b',
    'g',
  )
  for (const [, n, unit, after, before, m] of q.matchAll(pattern)) {
    const key = /ordered|expected|requested|scheduled/.test(after || before)
      ? 'expected'
      : 'actual'
    if (unit && unit !== 'were' && unit !== 'was') units.add(unit)
    if (counts[key] != null) counts.invalid = true
    counts[key] = Number(n || m)
  }
  for (const [, unit] of q.matchAll(
    /\b(?:delivered|received|ordered|expected|counted) (?:\d+ )?([a-z]+s)\b/g,
  ))
    units.add(unit)
  if (
    units.size > 1 ||
    /\d[.,]\d|[-−]\d|\b(?:never|not|no) (?:received|ordered|delivered)|\d+ (?:not|never) /.test(
      q,
    )
  )
    counts.invalid = true
  counts.unit = [...units][0]
  return counts
}
export function reconciliation(question, previous = '') {
  const now = read(question)
  const revision =
    /\b(actually|correction|instead|revise[ds]?|make that|update[ds]?)\b/i.test(
      question,
    ) && !/\b(new|another|different) (case|order|scenario)\b/i.test(question)
  const prior = revision ? read(previous) : {}
  if (
    now.actual == null &&
    now.expected == null &&
    !/reconcil|shortage|overage|how many .*hold/i.test(question)
  )
    return null
  const single = now.actual == null || now.expected == null
  const inherit =
    single &&
    revision &&
    !prior.invalid &&
    prior.actual != null &&
    prior.expected != null &&
    (now.unit == null || prior.unit === now.unit)
  const { actual, expected } = inherit ? { ...prior, ...now } : now
  if (
    now.invalid ||
    !Number.isSafeInteger(actual) ||
    !Number.isSafeInteger(expected) ||
    (now.actual == null && now.expected == null)
  )
    return 'Which quantities belong to this one record? Give the expected and received whole counts in the same unit, for example “20 cartons ordered, 18 cartons received”. Until both are clear, hold for review and leave the cause unknown.'
  const diff = expected - actual
  const kind = diff > 0 ? 'short' : diff < 0 ? 'over' : 'matched'
  const units = now.unit || (inherit && prior.unit) || 'units'
  return `Based on your counts only, ${expected} expected − ${actual} actual = ${diff}. ${diff ? 'Hold ' + Math.abs(diff) + ' ' + units + ' for review (' + kind + ').' : 'Counts match. Verify identity and condition separately.'} A count cannot establish spoilage, loss or any other cause.\n\n${inherit ? 'Revised draft' : 'Draft'} for the reviewer — “Compare the order or plan (${expected}) with the observed count (${actual}). Show both sources, the signed difference and any exceptions. Mark cause unknown. Request supporting records and human review before any change. Do not post or approve.”`
}
