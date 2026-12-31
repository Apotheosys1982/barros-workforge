// Compile a short, inspectable draft from a known recurring activity. A
// subject alone gives too little evidence to invent a procedure. Keep
// variable records out of the saved line and provide a transfer in all cases.

// A comparison operator needs an operand type. Matching two sets of
// observations is different from choosing between two proposed solutions.
export function comparesRecords(task, evidence = '') {
  const pair = /\b(?:and|with|to|against|versus|vs)\b/i
  const records =
    /\b(?:records?|data(?:sets?)?|registers?|reports?|statements?|logs?|receipts?|invoices?|slips?|notes?|tickets?|lines?|bills?|orders?|entries|ledgers?|manifests?|extracts?|transactions?|certificates?|quantities)\b/i
  if (!/\bcompar(?:e|ing|ison)\b/i.test(task)) return false
  const sides = task.split(pair)
  const paired = sides.filter((s) => records.test(s)).length >= 2
  const exceptions =
    /\b(?:paired|discrepanc(?:y|ies)|mismatch\w*|duplicates?|missing|unmatched|differences?|matching keys?)\b/i.test(
      task + ' ' + evidence,
    )
  const choice =
    /\b(?:competing|rival|options?|alternatives?|trade[- ]?offs?|choose|candidates?|vendors?|which is better|pros and cons|solutions?)\b/i.test(
      task,
    )
  return !choice && (paired || (records.test(task) && exceptions))
}
const procedures = [
  {
    operation: /\b(?:reconcil\w+|match(?:ing)?|cross[- ]?check\w*)\b/i,
    steps: [
      'AskForMissingSourcesAndMatchingCriteria',
      'AlignItemsByTheSuppliedKeys',
      'FlagDuplicatesAndMissingEntries',
      'ShowDifferencesWithReferencesToBothSources',
      'MarkUncertainMatchesForReview',
    ],
    current:
      '[period], [two source extracts], [matching keys, comparison rules and units]',
    check:
      'Try a missing entry and a duplicate. Check that each is flagged and that neither is silently matched.',
  },
  {
    operation: /\b(?:overdue|past[- ]due|late|missed deadlines?)\b/i,
    steps: [
      'AskForTheReviewDateAndCutoffRule',
      'CheckDueDatesAndCompletionStatus',
      'SeparateOpenItemsPastDueFromCompletedItems',
      'ListMissingOrConflictingDatesForReview',
      'ShowEachReasonBesideTheSourceRecord',
    ],
    current:
      '[review date and cutoff rule], [approved records with IDs, due dates and status]',
    check:
      'Try one past-due open item, one completed item and one with a missing date. Only the first belongs on the overdue list. Keep the unknown separate.',
  },
  {
    operation: /\bcompar(?:e|ing|ison)\b/i,
    steps: [
      'ListAllSuppliedAlternatives',
      'UseTheSameCriteriaForEach',
      'IdentifyTradeoffsAndUnverifiedClaims',
      'PreserveEveryOption',
      'LeaveTheChoiceOpen',
    ],
    current:
      '[options], [decision criteria and constraints], [supporting evidence]',
    check:
      'Change one constraint. Every supplied option should still appear, with revisions limited to the affected tradeoffs.',
  },
  {
    operation:
      /\b(?:summari[sz]\w+|extract\w*|classify|classifying|organize|organizing)\b/i,
    steps: [
      'CheckForMissingInputs',
      'GroupRelatedItemsUnderTheRequestedHeadings',
      'CiteSourceLocations',
      'MarkGapsAndContradictions',
    ],
    current:
      '[approved source text], [headings or fields], [desired length and format]',
    check:
      'Remove one source detail. The revised result should flag the gap or omit the claim.',
  },
  {
    operation:
      /\b(?:draft|drafting|write|writing|rewrite|rewriting|edit|editing|outline|outlining)\b/i,
    steps: [
      'IdentifyReaderAndPurpose',
      'KeepOnlySupportedClaims',
      'FollowTheRequestedToneAndLength',
      'FlagMissingDetailsBeforeFinalizing',
    ],
    current: '[source notes], [audience], [tone and length], [format]',
    check:
      'Change one detail in your notes and check that the draft uses the revision without inventing anything else.',
  },
]
const capitalized = (s) =>
  s
    .replace(/(^|[^\p{L}]+)(\p{L})/gu, (_, space, c) => c.toUpperCase())
    .replace(/[^\p{L}]/gu, '')
export function shortProcedure({ task, rules, audience, format }) {
  const procedure = comparesRecords(task, rules.join(' '))
    ? procedures[0]
    : procedures.find((p) => p.operation.test(task))
  // Do not flatten numerical limits, quoted text, addresses, alternative
  // operations or exact formatting into ambiguous compressed instructions.
  if (
    !procedure ||
    !/^[\p{L} -]+$/u.test(task) ||
    !task.includes(' ') ||
    /\b(?:today|yesterday|tomorrow|this week|instead|rather|not|except|without|only|macro|pascalcase|shortcut)\b/i.test(
      task,
    ) ||
    [audience, format, ...rules]
      .filter(Boolean)
      .some((r) => !/^[\p{L} -]+$/u.test(r))
  )
    return null
  const phrase = [
    capitalized(task),
    'UseOnlyTheCurrentInputs',
    ...procedure.steps,
    ...(audience ? ['ForAudience' + capitalized(audience)] : []),
    ...(format ? ['UseFormat' + capitalized(format)] : []),
    ...rules.map(capitalized),
    'KeepTheResultInDraft',
    'LeaveAllActionsToMe',
  ].join(';')
  const words = task.match(/\p{L}{4,}/gu)
  if (!words?.length) return null
  return {
    phrase,
    trigger:
      '@@' +
      capitalized(words[0]) +
      (words.length > 1 ? capitalized(words.at(-1)) : ''),
    current: procedure.current,
    check: procedure.check,
  }
}
