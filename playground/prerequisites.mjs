// WorkForge's Fieldnote edition calls this after the owner's catalog-year,
// institution, term, and enrollment guards. Keep the helper self-contained:
// its source is included in the SRI-checked edition during staging.
export function courseCondition(question, codes, records, prior = {}) {
  const unique = [...new Set(codes)]
  const targets = unique.filter((code) => {
    const row = records[code]?.value
    if (row?.institution !== 'miramar') return false
    // A completed course and a second course can occur in either order.
    // Require a real dependency edge before designating a target.
    const required = row.prerequisite
    const keys = typeof required === 'string' ? [required] : required?.all
    return keys?.some((key) => unique.includes(key))
  })
  const intent =
    /\b(?:prereq\w*|corequisite|eligib\w*|enroll\w*|take|before|ready|enough|qualif\w*|need|want|start|can|require\w*|missing|apply)\b/i
  if (
    !intent.test(question) ||
    /\b(?:schedule|semester|major|program|degree|remaining groups)\b/i.test(
      question,
    )
  )
    return
  if (targets.length !== 1) {
    // Resolve a single target against previously reported, graded work.
    if (unique.length !== 1 || !prior?.completed?.length) return
    targets.push(unique[0])
  }
  const target = targets[0]
  const row = records[target]?.value
  if (row?.institution !== 'miramar') return
  const required = row.prerequisite
  const keys = typeof required === 'string' ? [required] : required?.all
  if (!keys?.every((k) => typeof k === 'string')) return
  if (unique.some((code) => code !== target && !keys.includes(code))) return
  const mentions = [
    ...question.matchAll(/\b([a-z]+)[\s–-]*(\d{1,3}[a-z]?)\b/gi),
  ]
  const reported = []
  for (const key of keys) {
    const index = mentions.findIndex(
      (m) => (m[1] + ' ' + m[2]).toUpperCase() === key,
    )
    if (index < 0) {
      if (prior?.completed?.includes(key)) reported.push([key, 'reported'])
      continue
    }
    const entry = mentions[index]
    const start = index
      ? mentions[index - 1].index + mentions[index - 1][0].length
      : 0
    const before = question
      .slice(start, entry.index)
      .split(/[.?!;]/)
      .at(-1)
    const after = question.slice(
      entry.index + entry[0].length,
      mentions[index + 1]?.index,
    )
    if (
      /\b(?:not|never|haven['’]?t|didn['’]?t|failed|missing|without|lack)\b/i.test(
        before,
      )
    )
      continue
    if (
      !/\b(?:completed|passed|finished|took|taken|already did)\b/i.test(
        before,
      ) &&
      !/^\s*(?:was |is )?(?:completed|passed|finished)\b/i.test(after)
    )
      continue
    const letter = after.match(
      /^\s*(?:(?:with|earning|grade(?: of)?|got|received)\s+)(?:an?\s+)?([ABC][+]?|pass|P)\b(?![−–-])/i,
    )
    reported.push([key, letter ? 'reported' : 'unknown'])
  }
  if (
    !reported.length &&
    !/\b(?:completed|passed|finished|took|taken|did)\b/i.test(question)
  )
    return
  return { target, reported }
}

// Only compose against the owner's returned row. Conflicts and missing rows
// never receive a synthetic answer. No course status is written to the plan.
export function explainCondition(row, condition) {
  if (!condition || row.identifier !== condition.target) return ''
  const required = row.prerequisite
  const keys = typeof required === 'string' ? [required] : required?.all
  if (!keys?.length) return ''
  const statuses = new Map(condition.reported)
  const open = keys.filter((key) => !statuses.has(key))
  const missing = keys.filter((key) => statuses.get(key) === 'unknown')
  const known = keys.filter((key) => statuses.get(key) === 'reported')
  const parts = []
  if (open.length)
    parts.push(
      'Still to check for ' +
        row.identifier +
        ' — ' +
        open.join(' and ') +
        '. Verify each course with C or better, or an approved equivalent.',
    )
  if (known.length)
    parts.push(
      'Your reported work in ' +
        known.join(' and ') +
        ' is a planning assumption only.',
    )
  if (missing.length)
    parts.push(
      'For ' +
        missing.join(' and ') +
        ', you reported completion. Did you earn C or better, or has the college confirmed an equivalent?',
    )
  if (!open.length && !missing.length)
    parts.push(
      'These reports cover the listed courses. Confirm eligibility with the college.',
    )
  return parts.join(' ')
}
