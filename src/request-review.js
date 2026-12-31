// Check the requested operation at the boundary, before the first visible token.
// Source-backed procedures retain ownership of settings, numbers and decisions.
import { keyboardGuidance } from './keyboard-guide.js'
const fold = (value) =>
  value.normalize('NFKC').toLocaleLowerCase('en').replace(/\s+/g, ' ').trim()
const contains = (text, subject) => fold(text).includes(fold(subject))
const labels = new Map([
  ['Android', /\bandroid\b/iu],
  ['iOS', /\b(?:iphone|ipad|ios)\b/iu],
  ['Samsung Keyboard', /\bsamsung(?:'s)? keyboard\b/iu],
  ['Gboard', /\bg[ -]?board\b/iu],
  ['SwiftKey', /\bswift[ -]?key\b/iu],
])
export function compatibleReply(request, text) {
  if (!request || (request.topic !== 'macro' && !request.goal)) return true
  return [...labels].every(([value, pattern]) => {
    if (!pattern.test(text)) return true
    if (request.excluded?.includes(value)) return false
    if (value === 'iOS' || value === 'Android')
      return request.platform
        ? request.platform === value
        : request.topic !== 'comparison'
    return request.keyboard
      ? request.keyboard === value
      : request.topic !== 'comparison'
  })
}
const taskWords = (value) =>
  [...new Set(fold(value).match(/[\p{L}]{4,}/gu) || [])].filter(
    (w) =>
      ![
        'from',
        'with',
        'that',
        'when',
        'have',
        'using',
        'into',
        'help',
        'make',
        'this',
        'their',
        'them',
        'your',
        'these',
        'regularly',
        'each',
        'create',
        'draft',
        'write',
        'give',
        'only',
      ].includes(w),
  )
// An instruction can have a model-written check, but the model never edits the
// approved handoff. Source notes, examples and transcript history stay outside
// the projection. Do not shorten a required field to fit the model window.
function instructionFields(request) {
  return Object.entries(request.fields || {}).filter(([, value]) => value)
}
function instructionFacts(request) {
  return [
    request.goal,
    ...instructionFields(request).map(([, value]) => value),
    ...(request.constraints || []),
  ].filter(Boolean)
}
export function reviewableInstruction(request, handoff) {
  if (
    request.blank !== false ||
    request.kind !== 'portable' ||
    !Array.isArray(request.operations) ||
    !request.operations.includes('transfer') ||
    !Array.isArray(request.constraints || []) ||
    !Number.isInteger(request.revision) ||
    typeof handoff !== 'string' ||
    !handoff ||
    !instructionFields(request).every(([label]) =>
      /^[\p{L}][\p{L} _-]{0,36}$/u.test(label),
    )
  )
    return false
  const facts = instructionFacts(request)
  return (
    facts.length > 0 &&
    facts.every(
      (value) =>
        typeof value === 'string' &&
        value.trim().length > 0 &&
        handoff.includes(value),
    ) &&
    JSON.stringify(projectionFor(request)).length <= 1100
  )
}

// In this mode only an inspection question can accompany the artifact. Mask
// whole user values first. Words outside those spans must describe the check
// itself. This excludes invented subject matter, e.g. a previous audience
// beside an unchanged project. Never return a paraphrased value as a fact.
const inspectionVerbs = new Set(
  'match reflect follow keep retain respect include preserve mention name use cover address specify target identify fit meet state support describe list show apply require align represent capture contain'.split(
    ' ',
  ),
)
const inspectionWords = new Set([
  ...inspectionVerbs,
  ...'a an the this that current revised your its all still draft prompt brief request handoff wording text requirement requirements constraints limit limits for to of in on with as and or both exactly clearly correctly accurately explicitly consistently intended specified stated required requested expected given supplied updated correct only'.split(
    ' ',
  ),
])
function instructionQuestion(request, draft) {
  const question = fold(draft)
  if (
    !/^does (?:the |your |this )?(?:revised |current )?(?:draft|prompt|brief|handoff|request) [^?]+\?$/u.test(
      question,
    ) ||
    question.split(' ').length > 36
  )
    return false
  const rest = ' ' + question.slice(5, -1).replace(/[“”"]/gu, '') + ' '
  const pairs = [
    ...instructionFields(request),
    ['goal', request.goal],
    ...(request.constraints || []).map((value) => ['constraint', value]),
  ]
  return pairs.some(([label, value]) => {
    if (!value || value.length < 3) return false
    const literal = ' ' + fold(value) + ' '
    if (!rest.includes(literal)) return false
    const words = rest.replace(literal, ' ').trim().split(' ')
    const field = fold(label).split(' ')
    return (
      words.some((w) => inspectionVerbs.has(w)) &&
      words.every((w) => inspectionWords.has(w) || field.includes(w))
    )
  })
}

export function validateGuide(request, text, manual = '') {
  if (!request) return true
  if (request.topic === 'instruction') {
    return (
      !!manual &&
      (request.blank === true ||
        instructionFacts(request).every((v) => contains(manual, v)))
    )
  }
  if (request.topic === 'comparison') {
    if (!request.options.every((name) => contains(text, name))) return false
    if (!request.goal) return true
    return (
      contains(text, request.goal) &&
      compatibleReply(request, text) &&
      (!request.platform || contains(text, request.platform)) &&
      (!request.keyboard || contains(text, request.keyboard)) &&
      (!request.operations.includes('preserve') ||
        /saved macro unchanged/i.test(text))
    )
  }
  if (!compatibleReply(request, text + ' ' + manual)) return false
  if (request.kind !== 'custom') return true
  const task = request.task
  return (
    !!task &&
    contains(text, task) &&
    /(?:[\p{Lu}][\p{L}\d]*;){2,}/u.test(text) &&
    /(?:@@|\/)[\p{L}]/u.test(text) &&
    /\[.+?\]/u.test(text) &&
    (!request.operations.includes('setup') ||
      text.includes(keyboardGuidance(request)))
  )
}
export function portableRequest(request) {
  // Do not reconstruct the handoff from a projection that omits notes.
  if (request.topic === 'instruction') return ''
  if (request.topic === 'comparison')
    return [
      'Compare the following options independently against every condition.',
      ...request.options.map((o, i) => i + 1 + '. ' + o),
      'Conditions and supplied context',
      ...request.criteria,
      request.choice
        ? 'The stated preference is ' +
          request.choice +
          '. Confirm the scope before proceeding.'
        : 'Keep the decision open. Do not select an option.',
      'For each option describe fit, trade-offs, missing evidence and an observable test. Mark unknowns and ask for [missing context]. Draft only. Do not build, send or publish anything.',
    ].join('\n')
  return [
    'Help me design a reusable PascalCase macro for ' +
      (request.task || '[repeated task]') +
      '.',
    'Use [approved inputs] and [recurring rules]. Keep the following conditions. ' +
      (request.rules || []).join('. '),
    'Provide one semicolon-separated line, a separate short trigger, and a blank message for current details.',
    'Explain setup for ' +
      ([request.platform, request.keyboard].filter(Boolean).join(' · ') ||
        '[platform and keyboard]') +
      '. Include plain-text reuse and a changed example to check.',
    'Draft only. No external actions.',
  ].join('\n')
}
export function scopedProposal(request, draft) {
  if (!request) return true
  if (request.topic === 'instruction')
    return instructionQuestion(request, draft)
  if (!compatibleReply(request, draft)) return false
  // A generated companion can propose a check, never invent settings paths,
  // redefine a keyboard field, select a tool or silently replace the procedure.
  if (
    /\b(?:settings|navigate|tap|menu|preferences|text replacement|dictionary|go to|choose|select|recommend|winner|best option|the right choice|you should use)\b|[→›]/iu.test(
      draft,
    )
  )
    return false
  if (
    !/\b(?:check|compare|verify|test|try|inspect|expect|change|match|review|look for|ensure|confirm|should|checklist|flag|repeat|keep)\w*\b/i.test(
      draft,
    )
  )
    return false
  const relevant =
    request.topic === 'comparison'
      ? request.options.join(' ') + ' ' + request.criteria.join(' ')
      : request.task
  const subjects = taskWords(relevant)
  return (
    !subjects.length ||
    subjects.some((w) => contains(draft, w.replace(/s$/, '')))
  )
}

// Keep superseded user text out of both the worker payload and its final prompt.
export function projectionFor(request) {
  if (request.topic === 'instruction') {
    return {
      message:
        'Ask one question to check that the draft matches a current requirement.',
      objective: request.goal || '',
      constraints: [
        ...instructionFields(request).map(
          ([label, value]) => label + ' · ' + value,
        ),
        ...(request.constraints || []),
      ],
    }
  }
  const comparison = request.topic === 'comparison'
  const objective = comparison
    ? [request.goal, request.options.join(' / ')].filter(Boolean).join(' · ')
    : request.task || 'Reusable text and shortcut setup'
  const constraints = comparison
    ? [
        ...request.criteria,
        request.choice
          ? 'User selection · ' + request.choice
          : 'No selection. Keep options open.',
      ]
    : [
        request.platform,
        request.keyboard,
        request.audience,
        request.format,
        ...(request.rules || []),
      ].filter(Boolean)
  const message = comparison
    ? 'Suggest a way to test the trade-offs between the listed choices.'
    : request.kind === 'custom'
      ? 'Check the reusable macro against its task using a changed example.'
      : 'Explain how to check the expansion of this shortcut.'
  return { message, objective, constraints }
}
