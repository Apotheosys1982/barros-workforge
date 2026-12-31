// History of accepted membership deltas only. This is not an evidence source
// for working notes, model prompts, project exports, authorization or choices.
import { normalize } from '../../workforge-owners/cognitionforge/src/discourse.js'
import { describe, compare } from './project.js'
import {
  recallOptions,
  membershipChange,
  comparisonRequest,
} from './comparison.js'

const reference = (text) =>
  normalize(text)
    .replace(
      /^(?:(?:the|a|an|that|this|our|my|previous|removed|old|damn|fucking|goddamn) )+/,
      '',
    )
    .replace(/ (?:option|choice|route|alternative)$/, '')
const reversal =
  /^(?:(?:please|just|actually|now|instead|then|could you|can you|would you|let['’]s)[ ,]+)*(?:(?:re[- ]?add|restore|reinstate|reintroduce|reconsider|return|bring back|put back)\s+(.+?)|(?:put|add|bring|include)\s+(.+?)\s+back)(?: (?:in|into|to)(?: (?:the|our|my) (?:list|comparison|options|choices|mix))?)?[.?!]*$/i
const undo =
  /^(?:please )?(?:undo|reverse|revert|roll back)(?: (?:my |our |the |that |this )?(?:last |previous |latest )?(?:change|revision|removal|edit|addition|deletion|step|that|it))?[.?!]*$/i
const aside = (project, text) => ({
  kind: 'option-review',
  text,
  project,
  mode: 'Executive Coordinator',
  readOnly: true,
})
const noChange = (project) =>
  aside(project, 'The comparison is unchanged. ' + recallOptions(project))
const equal = (a, b) =>
  a.length === b.length && a.every((value, i) => value === b[i])
export function optionEdit(input, prior) {
  const p = prior?.project
  if (!p?.comparison || p.pending) return
  const { options } = p.comparison,
    log = prior.optionLog
  const previous = log?.last
  const denying =
    /^(?:please )?(?:don['’]?t|do not|never|no need to|avoid|stop)\s+(.+)/i.exec(
      input,
    )
  if (
    denying &&
    (undo.test(denying[1]) ||
      reversal.test(denying[1]) ||
      /^(?:remove|drop|omit|exclude|delete|undo|restore|re-add)\b/i.test(
        denying[1],
      ))
  )
    return noChange(p)
  const restore = reversal.exec(
    input.replace(
      /,?\s+i (?:didn['’]t|did not) (?:mean|intend) to (?:remove|drop|delete|exclude) .+$/i,
      '',
    ),
  )
  const rollback = undo.test(input)
  if (!restore && !rollback) return
  let next = [...options],
    subject
  if (rollback) {
    if (
      !previous ||
      previous.revision !== p.version ||
      !equal(options, previous.after)
    )
      return aside(
        p,
        'I can undo a specific option change. Which option should I add or remove?',
      )
    next = previous.before
    subject = previous.label
  } else {
    const target = reference(restore[1] || restore[2])
    const matches = (label) =>
      reference(label) === target ||
      (target.length > 2 &&
        target.split(' ').every((w) => reference(label).split(' ').includes(w)))
    const hidden = log?.inactive || []
    const implicit = /^(?:it|one|option|choice|removed one|alternative)$/.test(
      target,
    )
    const exact = hidden.filter((e) => reference(e.label) === target)
    const hits = exact.length
      ? exact
      : hidden.filter((e) => implicit || matches(e.label))
    if (!hits.length && options.some(matches)) return noChange(p)
    if (!target || hits.length !== 1)
      return aside(
        p,
        'Which removed option should return? Give its original name. I’ve kept the current comparison unchanged.',
      )
    const { label, index } = hits[0]
    if (options.includes(label)) return noChange(p)
    subject = label
    next.splice(index, 0, label)
  }
  const project = {
    ...p,
    version: p.version + 1,
    comparison: { options: next, sourceRevision: p.version + 1 },
  }
  for (const key of ['draft', 'paused', 'outreach', 'asked', 'dismissed'])
    delete project[key]
  if (!next.includes(p.choice)) delete project.choice
  if (!next.includes(p.preference)) delete project.preference
  describe(project)
  project.paths = compare(project).paths
  project.optionsAt = project.version
  return {
    kind: rollback ? 'undo-option' : 'restore-option',
    mode: 'Project guide',
    project,
    text:
      (next.includes(subject) ? 'Restored ' : 'Removed ') +
      subject +
      '.\n\n' +
      recallOptions(project),
  }
}

// Record only deltas actually accepted by the project reducer. Each new
// explicit list starts a new scope, even if it shares two names with the old.
export function recordOptionChange(result, prior, input, resolution) {
  const before = prior?.project?.comparison?.options
  const after = result.project?.comparison?.options
  if (result.readOnly || !before || !after || comparisonRequest(input)) return
  if (equal(before, after)) {
    if (prior.optionLog) result.optionLog = prior.optionLog
    return
  }
  if (
    !['undo-option', 'restore-option'].includes(resolution?.kind) &&
    !membershipChange(input, prior.project.comparison)?.options
  )
    return
  const diffs = [
    ...before.filter((x) => !after.includes(x)),
    ...after.filter((x) => !before.includes(x)),
  ]
  if (diffs.length !== 1) return
  const label = diffs[0]
  const inactive = (prior.optionLog?.inactive || []).filter(
    (e) => !after.includes(e.label),
  )
  const revision = result.project.version
  if (!after.includes(label))
    inactive.push({ label, index: before.indexOf(label), revision })
  result.optionLog = { inactive, last: { before, after, label, revision } }
}
