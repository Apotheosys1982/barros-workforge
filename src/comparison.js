// A comparison owns the operands. Its domain is determined only afterwards.
// Keep labels intact and never turn an example, preference or cost into a choice.
import { comparesRecords } from './macro-draft.js'
import { normalize } from '../../workforge-owners/cognitionforge/src/discourse.js'

const protectedSpan = /"[^"\n]*"|“[^”\n]*”|\([^()\n]*\)|(?<=\d),(?=\d{3}\b)/gu
// Keep source offsets exact while ignoring words inside quoted labels.
const mask = (value) =>
  value.replace(protectedSpan, (s) => '_'.repeat(s.length))
const lead =
  /\b(?:compare|contrast|weigh|assess|evaluate|consider(?:ing)?|decid\w* between|torn between|choos\w* between|(?:options|choices|approaches|alternatives) (?:are|include)|pros and cons of|comparison (?:of|between))\b[\s:—-]*/i
const listIntro =
  /^(?:(?:the|these|following|all|our|my|next|two|three|four|five|six|\d+)\s+)*(?:alternatives|ways|options|paths|approaches|choices|methods)\s*(?:below\s*)?[:—-]\s*/i
const name = (x) =>
  x
    .trim()
    .replace(/^(?:[-*•]|\(?\d+[.)]|[a-z][.)])\s+/i, '')
    .replace(/^(?:and|or)\s+/i, '')
    .replace(/[.!?;,]+$/, '')
    .trim()
    .replace(/^(?:"(.*)"|“(.*)”)$/, '$1$2')
const valid = (options) =>
  options.length >= 2 &&
  options.every((x) => x.length && x.length <= 160 && normalize(x)) &&
  new Set(options.map(normalize)).size === options.length
function labels(list) {
  // Mask protected phrases before looking for list separators. A comma
  // within a name, a parenthesis, or a thousands group stays in the name.
  const spans = []
  const masked = list.replace(protectedSpan, (s) => {
    spans.push(s)
    return '\u0001' + (spans.length - 1) + '\u0002'
  })
  const split = [
    /[,;\n•]+/,
    /\s+(?:versus|vs\.?|against)\s+/i,
    /\s+or\s+/i,
    /\s+with\s+/i,
    /\s+and\s+/i,
  ].find((sep) => sep.test(masked))
  const items = masked
    .split(split)
    .map((x) => x.trim())
    .filter(Boolean)
  if (/,/.test(masked) && !/[;\n•]/.test(masked) && items.length > 1) {
    const tail = items.pop().trim()
    items.push(...tail.split(/\s+(?:or|and)\s+/i))
  }
  return items.map((x) =>
    name(x.replace(/\u0001(\d+)\u0002/g, (_, index) => spans[index])),
  )
}
export function comparisonRequest(input) {
  const marker = lead.exec(mask(input))
  if (
    !marker ||
    /\b(?:never|avoid|skip|don't|don’t|do not|not to)\s*$/i.test(
      input.slice(0, marker.index),
    )
  )
    return
  // A builder may be asked to implement a comparison. That feature alone
  // cannot override an explicit request for an artifact.
  const prefix = input
    .slice(0, marker.index)
    .split(/(?<=[.!?])\s+/)
    .at(-1)
  if (
    /\b(?:build|create|design|implement|write|generate|develop|make)\b/i.test(
      prefix,
    ) &&
    /\b(?:that|which|to|can|should|will|must|and)\s*$/i.test(prefix)
  )
    return
  const start = marker.index + marker[0].length
  // In "compare these approaches for <purpose>: <list>", the purpose
  // is a criterion. Never split it into the operand list.
  const purpose = input
    .slice(start)
    .match(
      /^(?:(?:the|these|following|our|my|two|three|four|five|\d+)\s+)*(?:options|approaches|alternatives|choices|methods|ways|paths|solutions|tools|ideas)\s+(?:for|to|of)\s+([^.:;!?\n]{3,160})\s*:\s*/i,
    )
  const tail = input
    .slice(start + (purpose?.[0].length || 0))
    .replace(listIntro, '')
    .replace(
      /^(?:these|(?:all (?:of )?)?the following|all (?:three|four|five|\d+))\s*:\s*/i,
      '',
    )
  if (/^(?:on|by|for|against|using|in terms of|based on)\s+/i.test(tail)) return
  const multiline = /^(?:[-*•]|\(?\d+[.)]|[a-z][.)])\s+/i.test(tail)
  const endpoint = mask(tail).search(
    multiline
      ? /\n(?!\s*(?:[-*•]|\(?\d+[.)]|[a-z][.)])\s+)/i
      : /(?<!\bvs)[.!?](?=\s|$)|\n/i,
  )
  const clause = endpoint < 0 ? tail : tail.slice(0, endpoint)
  const cut = mask(clause).search(
    /(?:\s*[,;—]\s*|\s+)(?:(?:and|but|then)\s+)?(?:(?:give|prepare|supply|draft|create|write|generate|include|provide|make|produce|build|add|offer)\s+(?:me\s+)?(?:an?\s+)?(?:(?:separate|new|reusable|pascalcase|short|full|custom)\s+)*(?:macro|shortcut|prompt|instruction|work order)|do not|don[’']t|never|avoid|without|no sending|nothing should|no decision|leave (?:the|my)|keep (?:my|the)|please|let me|for me|given|considering|based on|in terms of|by|on(?!-)|using|across|according to|against (?:my|our|the) (?:limits|criteria|requirements)|for (?!\$|\d)|(?:i|we) (?:need|have|can|want|must)|(?:show|include|explain|evaluate|consider) (?:the|their|how|which))\b/i,
  )
  const operands = cut < 0 ? clause : clause.slice(0, cut)
  if (
    /^(?:(?:the|some|two|three|four|different|possible|\d+)\s+)*(?:ways|options|approaches|ideas|solutions|methods|alternatives)\s+(?:to|of|for)\b/i.test(
      operands,
    )
  )
    return
  // A command to compare records for discrepancies describes an operation
  // on the two sources. Neither source is a candidate to choose or reject.
  if (
    /\b(?:macro|pascal[ -]?case|reusable (?:prompt|instruction|phrase)|shortcut)\b/i.test(
      input,
    ) &&
    comparesRecords(marker[0] + operands, input)
  )
    return
  const options = labels(operands)
  if (
    !valid(options) ||
    /\b(?:them|these|those|both|the options|the choices|my options)$/i.test(
      options[0],
    )
  )
    return
  const before = input
    .slice(0, marker.index)
    .replace(
      /\b(?:(?:can|could|would) you|please|help (?:me|us)|(?:i|we) (?:want|need|would like) to|let[’']s|now|and|then|also|just|actually|instead|only)[, ]*$/i,
      '',
    )
    .trim()
  const criterion =
    cut < 0 ? '' : clause.slice(cut).replace(/^[,;—\s]+(?:and\s+)?/i, '')
  const rest = [
    before,
    purpose?.[1],
    criterion,
    endpoint < 0 ? '' : tail.slice(endpoint).replace(/^[.?!\s]+/, ''),
  ]
    .filter(Boolean)
    .join('\n')
  return { options, rest }
}
export const comparisonOptions = (input) =>
  comparisonRequest(input)?.options || []

// An exact change to membership preserves every other label. Ask for
// clarification before allowing an ambiguous edit to modify the list.
export function membershipChange(input, prior) {
  if (!prior) return
  // Only the first clause addresses list membership. Adjacent requirements
  // belong to the project, and instructions to revisit the survivors are reads.
  const [directive, ...tail] = input.split(
    /(?<=[.!?;])\s+|;\s*|(?:,\s*|\s+and\s+)(?=(?:then |and )?(?:compare|keep|show|i |we ))/i,
  )
  const remove =
    directive.match(
      /^(?:(?:please|actually|instead)[, ]+)*(?:take|pull|strike|cross) (.+?) (?:off|from|out of) (?:the |my |our )?(?:list|options|comparison|mix)[.!]?$/i,
    ) ||
    directive.match(
      /^(?:please )?(?:leave|keep)\s+(.+?)\s+out(?: of (?:the |our |my )?(?:comparison|options|choices|list|plan))?[!.]?$/i,
    ) ||
    directive.match(
      /^(?:(?:no|actually|instead)[, ]+)?(?:please |i |we )?(?:not|(?:do not|don['’]t) (?:use|include|keep|want)|remove|exclude|ruled? out|reject|drop|forget|leave out|discard|eliminate|cut|skip|omit|scratch|take out)\s+(.+?)(?:\s+from (?:the |our |my )?(?:list|comparison|options|choices|alternatives))?[.!]?$/i,
    )
  const include = input.match(
    /^(?:please )?(?:add|include)\s+(.+?)\s+(?:to|in|as)\s+(?:the |our |my |an? )?(?:list|comparison|options|choices|alternatives|another alternative|option|alternative)[.!]?$/i,
  )
  if (!remove && !include) return
  const key = (x) =>
    normalize(x).replace(
      /^(?:(?:a|an|the|that|this|damn|goddamn|fucking)\s+)+/,
      '',
    )
  if (
    remove &&
    /^(?:(?:my|this|the|that|our) )?(?:option|decision|approach|choice)$/i.test(
      remove[1],
    )
  )
    return
  let options
  if (remove) {
    const target = key(remove[1]).replace(/\s+(?:option|choice|one|route)$/, '')
    if (
      /^(?:(?:this|that|our|my) )?(?:project|topic|conversation|goal|everything|all|it|that|this|task|subject|discussion|work|plan)$/.test(
        target,
      )
    )
      return
    const index = [
      'first',
      'second',
      'third',
      'fourth',
      'fifth',
      'sixth',
    ].indexOf(target)
    let hits = prior.options.filter((x, i) =>
      index >= 0 ? i === index : key(x) === target,
    )
    if (!hits.length && target.length >= 3) {
      const parts = target.split(' ')
      hits = prior.options.filter((x) =>
        parts.every((word) => key(x).split(' ').includes(word)),
      )
    }
    if (hits.length !== 1) return { clarify: true }
    options = prior.options.filter((x) => x !== hits[0])
  } else options = [...prior.options, name(include[1])]
  if (
    remove &&
    prior.options.length === options.length &&
    !/\b(?:list|comparison|options|choices|alternatives)\b/i.test(input)
  )
    return
  if (Math.abs(prior.options.length - options.length) !== 1 || !valid(options))
    return { clarify: true }
  return {
    options,
    rest: tail
      .map((x) =>
        x
          .replace(
            /^(?:then |and )?(?:compare|keep|show|review|weigh|consider|contrast|evaluate)\b.*?(?:remaining|rest|others?|left|survivors?|both)\b[^.;!?]*(?:[.;!?]|$)/i,
            '',
          )
          .trim(),
      )
      .filter(Boolean)
      .join('\n'),
  }
}

// Assemble tradeoffs from the delivery medium and requirements. No
// operation is inferred from an industry, business name or example.
const capabilities = [
  {
    applies: /\b(?:VPS|virtual private server)\b/i,
    fit: 'A virtual private server can run server-side jobs and store shared state.',
    risk: 'Budget for hosting, patching and backup. Confirm that remote processing is permitted.',
    proof:
      'Test access restrictions and restore a sample backup before relying on it.',
    remote: true,
  },
  {
    applies: /\b(?:Netlify|static hosting|static host)\b/i,
    fit: 'A static host can serve public HTML, CSS and scripts.',
    risk: 'A public build must exclude private source records. Review costs, connectivity and permissions.',
    proof:
      'Inspect the actual asset inventory and check what a signed-out visitor can read.',
    remote: true,
  },
  {
    applies: /\b(?:online|cloud|hosted|web-based|saas)\b/i,
    fit: 'A hosted service can support shared views, subject to permissions and connectivity.',
    risk: 'Check subscription, storage and network dependencies. A free tier alone says nothing about where records go.',
    proof:
      'Trace a synthetic edit through storage and network activity, including backups.',
    remote: true,
    simultaneous:
      'Check actual concurrent editing and conflict handling. Shared viewing alone does not prove two people can edit safely.',
  },
  {
    applies:
      /\b(?:spread\s*she+t|spreadsheet|worksheet|workbook|excel|calc|csv)\b/i,
    fit: 'A local workbook can calculate differences with formulas when a compatible editor is available. CSV alone cannot preserve the workbook logic.',
    risk: 'Check the editor cost and disable syncing if required. Assign one editor at a time and protect formula cells.',
    proof:
      'Change a known value, recalculate, save and reopen offline. Test a missing row separately.',
  },
  {
    applies:
      /\b(?:html5?|browser (?:app|page|tool|application)|local web app|standalone page|offline (?:app|tool|website|page))\b/i,
    fit: 'A self-contained page can run in a browser without a hosting fee. Specify local import and export so edits persist.',
    risk: 'Account for development time. Use an explicit save and handoff process for shared access.',
    proof:
      'Load synthetic records offline, edit, export and reopen. Check for unexpected outbound requests.',
  },
  {
    applies: /\b(?:paper|whiteboard|chalkboard|notebook)\b/i,
    fit: 'A physical record supports direct annotation without a network or subscription.',
    risk: 'Plan for material costs, physical access, transcription and a single current copy.',
    proof:
      'Reconstruct one changed entry from the original and check who can see the record.',
  },
]
// Keep the original labels for selection. Clarify each medium on recall.
export function recallOptions(project) {
  const { options, criteria } = project.comparison
  const labels = options.map((option, i) => {
    const entry = capabilities.find((c) => c.applies.test(option))
    return i + 1 + '. ' + option + (entry ? ' — ' + entry.fit : '')
  })
  return [
    'Current comparison',
    ...labels,
    criteria.length && 'Your context · ' + criteria.join(' '),
    project.choice
      ? 'Selected · ' + project.choice
      : 'You haven’t picked a winner.',
  ]
    .filter(Boolean)
    .join('\n')
}
export function compareNamed(project, arithmetic) {
  const { options, criteria } = project.comparison
  const basis = criteria.join(' ')
  const restricted =
    /\b(?:local[ -]only|offline[ -]only|on (?:one|a single|my|our|this|the same) (?:device|laptop|computer|machine)|stay local|no cloud|cannot leave|must not leave|never (?:leave|upload))\b/i.test(
      basis,
    )
  const intermittent =
    /\b(?:(?:unreliable|intermittent|spotty|weak|unsteady|poor|patchy|flaky|no(?: reliable)?) (?:mobile |cell(?:ular)? |data |wi-?fi )?(?:data|service|internet|wi-?fi|signal|connection|connectivity|coverage)|offline|without (?:a |an )?(?:reliable )?(?:network|internet))\b/i.test(
      basis,
    )
  const hostingLimit =
    /\b(?:(?:zero|no|without|free) (?:a )?(?:paid )?(?:budget|hosting|subscription)|cannot (?:pay|spend)|can[’']t (?:pay|spend)|budget (?:is |of )?(?:zero|\$?0))\b/i.test(
      basis,
    )
  let incomplete = false
  const paths = options.map((label, i) => {
    // For more than two amounts use the first item as a neutral reference.
    // The two-item arithmetic still refuses mixed units and uncertain amounts.
    const peer = options[i === 0 ? 1 : 0]
    const amount = arithmetic(label, peer, project.limits)
    if (amount)
      return [
        label,
        (options.length > 2 ? 'Compared with “' + peer + '” · ' : '') + amount,
      ]
    const entry = capabilities.find((p) => p.applies.test(label))
    if (!entry) {
      incomplete = true
      return [
        label,
        'Open question. Supply a source or observed result for this option against each condition. Test its cost, limits and reversibility on the same sample.',
      ]
    }
    const concurrent =
      /\b(?:simultaneous(?:ly)?|at (?:once|the same time)|concurrent(?:ly)?|co-?edit)\b/i.test(
        basis,
      ) &&
      (entry.simultaneous ||
        'If concurrent editing matters, a single local copy requires an additional coordination mechanism. Try two conflicting edits on synthetic data.')
    const budget =
      hostingLimit &&
      (entry.remote
        ? 'Confirm a no-fee plan covers every user, retention period and export. Leave affordability unresolved until the terms are checked.'
        : 'No public host is required for this local approach. Confirm the tools and materials are already available.')
    const conflict =
      restricted && entry.remote
        ? 'Hosted record storage conflicts with the stated local data boundary. Only consider a design that demonstrably keeps all records local.'
        : ''
    return [
      label,
      [
        entry.fit,
        conflict,
        budget,
        intermittent &&
          (entry.remote
            ? 'With unreliable connectivity, verify offline edits and conflict resolution before relying on a hosted copy.'
            : 'Test with airplane mode on. Save a change, close and reopen before reconnecting.'),
        entry.risk,
        concurrent,
        entry.proof,
      ]
        .filter(Boolean)
        .join(' '),
    ]
  })
  const rationale = [
    'Use the same case for every option. ' +
      (project.choice
        ? 'The earlier choice grants no authority to act.'
        : 'The decision stays with you.'),
    incomplete &&
      'I lack enough evidence to rank every option. Here is an editable request for another assistant.\n' +
        comparisonDirection(options)[2] +
        '\nContext and criteria · ' +
        (basis || '[objective, evidence and limits]') +
        '\nSources · [cleared observations for each option]. Report unknowns and stop for my decision.',
  ]
    .filter(Boolean)
    .join('\n\n')
  return { paths, rationale }
}

export function comparisonDirection(options) {
  return [
    'Decision analyst',
    'A side-by-side comparison of all ' + options.length + ' named approaches',
    'Compare ' +
      options.map((x) => '“' + x + '”').join(' / ') +
      ' against every supplied constraint and priority. For each, explain fit, trade-offs, conflicts, missing evidence and one reversible check. Preserve the human decision. Neither choose nor build anything.',
    'Verify each requested option appears once with evidence for its fit or a stated unknown. Change one constraint and recheck each conclusion. No substitution, implicit selection or execution.',
  ]
}
