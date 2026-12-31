// A project can have several outputs. Keep the business objective, decision,
// reusable instruction and environment independent. Never read example text,
// saved Vault content, or generated prose to infer the user's current choices.
import { comparisonRequest } from './comparison.js'
import { comparisonSnapshot } from './project.js'
import { resolveRequest } from './active-request.js'
import { keyboardGuidance } from './keyboard-guide.js'
import { shortProcedure } from './macro-draft.js'

const device = /\b(?:android|iphone|ipad|ios|keyboard|gboard|swiftkey)\b/i
const macro =
  /\b(?:macros?|pascal[ -]?case|reusable (?:phrase|prompt|instruction)|text replacement)\b/i
const preserve =
  /\b(?:unchanged|unmodified|untouched|as[- ]is|do not (?:edit|modify|change|overwrite)|don[’']t (?:edit|modify|change|overwrite)|(?:preserve|keep|leave) [^.!?]*\b(?:saved|original|existing|vault))\b/i
const objective =
  /\b(?:goal|objective|task|purpose|aim|need|want|like to|trying to|help (?:me|us))\b/i
const work =
  /\b(?:daily|weekly|monthly|annual|each|every|recurring|overdue|review\w*|track\w*|monitor\w*|audit\w*|process\w*|extract\w*|reconcil\w*|summari[sz]\w*)\b/i
const limit =
  /\b(?:never|without|do not|don[’']t|nothing|only|must|cannot|no |budget|staff|offline|cost|authorized|approval|limit|maximum|private)\b/i
const controls =
  /\b(?:default|actually|choos\w*|select\w*|alternatives?|comparison|options?|correct(?:ion)?|instead|unchanged|revis\w*)\b/i
const clean = (s) =>
  s
    .trim()
    .replace(/^(?:and |then |also |for |please )+/i, '')
    .replace(/[.,!;:]+$/, '')
    .trim()

// Pull out independent clauses before ranking an objective. A phone, keyboard,
// saved example, output format or approval restriction can't win that rank.
function facts(text) {
  const lines = text
    .split(
      /[.!?;\n]+|\s*[,—]\s*|\s+and\s+(?=(?:I\b|we\b|(?:also )?(?:need|want|keep|give|create|preserve|make|use|build|provide|leave|default|never|do not|don[’']t|no |nothing|please)\b))/i,
    )
    .map(clean)
    .filter(Boolean)
  const entries = []
  for (let line of lines) {
    if (device.test(line)) {
      line = clean(
        line.replace(
          /(?:\b(?:on|with|using|for|from|to|i use|i have|i[’']m on)\s+)?(?:an? |my |the )?(?:iphone|ios|ipad|android|samsung keyboard|gboard|swiftkey)\b/gi,
          ' ',
        ),
      )
      if (!work.test(line) && (!limit.test(line) || /keyboard/i.test(line)))
        continue
    }
    if (macro.test(line)) {
      if (preserve.test(line)) continue
      const [head, tail] = line.split(
        /\b(?:macro|reusable prompt|reusable instruction)\b\s*(?:for|to|that)?\s*/i,
      )
      line = clean(
        work.test(head)
          ? head.replace(/\s+(?:a )?(?:reusable |pascalcase )*$/i, '')
          : tail || '',
      )
      if (!work.test(line) && !limit.test(line)) continue
    }
    if (
      !line ||
      /\bdefault\b/i.test(line) ||
      (controls.test(line) && !work.test(line) && !limit.test(line))
    )
      continue
    const rank =
      Number(work.test(line)) * 3 +
      Number(objective.test(line)) * 2 -
      Number(limit.test(line))
    entries.push({ line, rank })
  }
  const goal = entries
    .filter((e) => e.rank > 0)
    .sort((a, b) => b.rank - a.rank)[0]?.line
  return { goal, notes: entries.map((e) => e.line).filter((s) => s !== goal) }
}

const words = (s) =>
  s
    .toLowerCase()
    .match(/[\p{L}\d]+/gu)
    ?.filter(
      (w) =>
        !['a', 'an', 'the', 'as', 'my', 'our', 'option', 'please'].includes(w),
    ) || []
function decision(input, options, shown) {
  for (const part of input.split(/[.;,!?\n]+|\s+and\s+/i)) {
    if (
      /\b(?:do not|don[’']t|never|unless|whether|either|if|might|could|prefer|maybe|can|should|not)\b/i.test(
        part,
      )
    )
      continue
    const match =
      part.match(
        /\b(?:default to|default (?:is|should be)|i (?:choose|select|pick)|go with|select|choose|pick)\s+(.+)/i,
      ) ||
      part.match(
        /\b(?:make|use|set|keep|treat|take)\s+(.+?)\s+(?:(?:as|by) )?(?:(?:the|my|our) )?(?:working |proposed )?default\b/i,
      )
    if (!match) continue
    const keys = words(
      match[1].replace(/\s+(?:by |as (?:the )?)?default\b.*/i, ''),
    )
    const ordinal = [
      'first',
      'second',
      'third',
      'fourth',
      'fifth',
      'sixth',
    ].indexOf(keys.join(' '))
    // A reference by position needs an earlier, unchanged list.
    if (ordinal >= 0) return shown ? options[ordinal] || '' : ''
    const keysForLabel = keys.includes('html')
      ? keys.filter((k) => !['page', 'file', 'app', 'document'].includes(k))
      : keys
    const matches = options.filter(
      (o) =>
        keysForLabel.length && keysForLabel.every((k) => words(o).includes(k)),
    )
    return matches.length === 1 ? matches[0] : ''
  }
}
function recurring(goal) {
  return goal.replace(
    /^(?:(?:i|we) )?(?:want|need|would like|am trying|are trying|help me|help us|(?:my |our )?(?:goal|task|objective)(?: is|:))\s+(?:to |an? |the )?/i,
    '',
  )
}
export function projectProcedure(input, prior, id) {
  const saved =
    prior?.comparison && !prior.pending && !prior.paused && !prior.hold
      ? prior
      : null
  const previous = saved?.procedure
  if (
    !macro.test(input) &&
    !(previous && (device.test(input) || /\bdefault\b/i.test(input)))
  )
    return
  if (
    /\b(?:ask (?:me|us)|no (?:draft|macro)|do not (?:draft|compare)|new topic|work[- ]order|download|export)\b/i.test(
      input,
    )
  )
    return
  const comparison = comparisonRequest(input)
  const options = comparison?.options || saved?.comparison.options
  if (
    !options ||
    (!comparison &&
      !previous &&
      !device.test(input) &&
      !/\b(?:same|this|that|it|also)\b/i.test(input))
  )
    return
  if (
    !comparison &&
    macro.test(input) &&
    /\b(?:new|different|unrelated)\s+(?:task|goal|project)\b/i.test(input)
  )
    return
  const current = facts(comparison?.rest ?? input)
  const existing = previous || (saved && facts(saved.notes))
  const goal = current.goal || existing?.goal
  if (!goal || goal.length > 220) return
  const setup = resolveRequest(input, previous?.setup, 'WF-M05')
  if (setup?.ambiguous.length) return
  const platform = setup?.platform ?? previous?.setup?.platform ?? ''
  const keyboard = setup?.keyboard ?? previous?.setup?.keyboard ?? ''
  const keep =
    !!previous?.keep ||
    input.split(/[.;!?\n]+/).some((s) => macro.test(s) && preserve.test(s))
  const selected = decision(
    input,
    options,
    !!saved &&
      saved.optionsAt === saved.version &&
      saved.comparison.options.length === options.length &&
      options.every((o, i) => o === saved.comparison.options[i]),
  )
  const choice =
    selected ?? (options.includes(saved?.choice) ? saved.choice : '')
  const task = recurring(goal)
  const draft =
    !keep && shortProcedure({ task, rules: ['Do not send anything'] })
  const instruction = keep
    ? 'Leave the saved macro unchanged. Put current details in a separate request after expansion.'
    : 'Prepare a separate reusable PascalCase macro for this objective with a short trigger and a separate current request. Keep variable records out of the saved text.'
  const environment = [
    platform === 'iOS' ? 'iPhone / iOS' : platform,
    keyboard || (platform === 'Android' ? 'keyboard unknown' : ''),
  ]
    .filter(Boolean)
    .join(' · ')
  const notes = [
    ...new Set([...(existing?.notes || []), ...current.notes]),
  ].filter((n) => n !== goal)
  const procedure = {
    goal,
    notes,
    keep,
    setup: {
      topic: 'macro',
      platform,
      keyboard,
      revision: setup?.revision || 1,
    },
  }
  const { project, rationale } = comparisonSnapshot({
    notes: [
      goal,
      ...notes,
      environment && 'Setup · ' + environment,
      instruction,
      'Draft only. Do not send anything.',
    ]
      .filter(Boolean)
      .join('\n'),
    options,
    choice,
    procedure,
    version: (saved?.version || 0) + 1,
  })
  const body = [
    'Objective · ' + goal,
    notes.join('. '),
    project.paths
      .map(([label, tradeoff], i) => i + 1 + '. ' + label + '\n' + tradeoff)
      .join('\n\n'),
    choice
      ? 'Your working default · ' +
        choice +
        '. Keep the other approaches visible. Nothing is approved for execution.'
      : selected === ''
        ? 'I could not uniquely identify that default. Which option did you mean?'
        : rationale,
    keep
      ? instruction
      : draft
        ? [
            'Phrase · reusable instructions',
            draft.phrase,
            'Shortcut · ' + draft.trigger,
            'Add each time · ' + draft.current,
            draft.check,
          ].join('\n')
        : 'For a tailored macro, give your preferred AI this request along with cleared examples.\n' +
          instruction +
          ' Task · ' +
          task +
          '. Use [allowed inputs] and [standing limits]. Flag exceptions and return an editable draft only.',
    environment &&
      environment + '\n' + keyboardGuidance({ platform, keyboard }),
    'Draft only. Nothing has been sent. Your Vault is unchanged.',
  ]
  return {
    id,
    state: { id, kind: 'comparison' },
    project,
    text: body.filter(Boolean).join('\n\n'),
    ...(draft ? { macroDraft: draft } : {}),
  }
}
