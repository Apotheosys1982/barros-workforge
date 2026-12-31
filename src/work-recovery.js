import { comparisonOptions } from './comparison.js'
// A downloaded comparison can reopen as editable human input. Import never
// grants capabilities, executes the body, or selects a previous proposal.
export function comparisonDraft(raw) {
  const text = raw.replace(/\r\n/g, '\n')
  if (
    text.length > 64000 ||
    !/^Draft work order · revision \d+\n/.test(text) ||
    !text.includes('Human review required.') ||
    !text.includes('No approach recorded.') ||
    /^(?:Unresolved amendment|Selected approach|Preference only|Review only)/m.test(
      text,
    )
  )
    throw Error('Use an open comparison order')
  const labels = [...text.matchAll(/^Requested comparison · (.+)$/gm)]
  const notes = text.match(
    /^Current user notes · revision \d+\n((?:  \| [^\n]*\n)+)/m,
  )
  if (labels.length !== 1 || !notes) throw Error('Missing snapshot')
  const options = JSON.parse(labels[0][1])
  if (
    !Array.isArray(options) ||
    options.length < 2 ||
    !options.every(
      (s) =>
        typeof s === 'string' &&
        s.length &&
        s.length <= 160 &&
        !/["\n\r<>\u0000-\u001f]/u.test(s),
    )
  )
    throw Error('Unsupported labels')
  const names = options.map((s) => '"' + s + '"').join(', ')
  const request =
    'Compare ' +
    names +
    '. Keep the decision open. Do not choose, build or dispatch anything.'
  if (JSON.stringify(comparisonOptions(request)) !== JSON.stringify(options))
    throw Error('Ambiguous labels')
  const criteria = notes[1]
    .trimEnd()
    .split('\n')
    .map((l) => l.slice(4))
    .filter(Boolean)
  const draft = [...criteria, request].join('\n')
  if (
    draft.length > 2000 ||
    JSON.stringify(comparisonOptions(draft)) !== JSON.stringify(options)
  )
    throw Error('Review the original manually')
  return draft
}
