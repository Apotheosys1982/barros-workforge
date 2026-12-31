// A thread-local working copy, rebuilt by replay. Only user-supplied facts
// enter this record. Lesson examples, retrieved snippets and provider replies
// cannot set a value, select an option or authorize an action.
import { privateInput } from './model-scope.js'
import { findArticle } from './books.js'
import { asksForCheck, findModule } from './module-guide.js'

const fold = (s) =>
  s.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim()
const clean = (s) => s.trim().replace(/^[\s“"‘']+|[”"’'.!?\s]+$/gu, '')
const aliases = {
  project: [
    'project name',
    'project',
    'initiative',
    'campaign',
    'event name',
    'event',
    'venue',
    'client',
  ],
  audience: [
    'audience',
    'reader',
    'readers',
    'recipients',
    'recipient',
    'intended audience',
    'users',
    'listeners',
    'participants',
    'people affected',
    'target audience',
    'user',
  ],
  format: ['format', 'output format', 'file format', 'medium'],
  goal: [
    'goal',
    'objective',
    'task',
    'purpose',
    'rough idea',
    'rough instructions',
    'problem',
    'current direction',
    'original objective',
  ],
  subject: ['subject', 'topic', 'theme'],
  output: [
    'deliverable',
    'deliverables',
    'artifact',
    'document',
    'kind of dashboard',
    'output',
    'result',
  ],
  date: ['date', 'deadline', 'due date', 'day'],
  tone: ['tone', 'voice', 'style'],
  platform: ['device', 'platform', 'operating system', 'environment'],
  keyboard: ['keyboard'],
  inputs: [
    'source',
    'sources',
    'input',
    'inputs',
    'data',
    'approved facts',
    'approved inputs',
    'approved evidence',
    'approved excerpts with page references',
    'approved notes or excerpt',
    'evidence',
    'shared evidence',
  ],
  length: ['duration', 'length', 'word limit'],
  limit: [
    'budget',
    'time limit',
    'limit',
    'limits',
    'constraint',
    'constraints',
    'standing constraints',
    'rules',
    'non-negotiables',
  ],
  decision: ['decision', 'question'],
  executor: ['executor', 'specialist'],
  roles: ['roles', 'perspectives'],
  options: ['options', 'alternatives'],
}
const byName = new Map(
  Object.entries(aliases).flatMap(([key, list]) => list.map((n) => [n, key])),
)
// A single field vocabulary for both parsing and binding. Keep a custom
// field's name when it would be misleading to coerce it to a general label.
for (const k of [
  'venue',
  'client',
  'budget',
  'event',
  'time limit',
  'device',
  'source',
])
  byName.set(k, k)
const keyFor = (k) =>
  byName.get(fold(k).replace(/^(?:the |my |our |new |current )+/u, '')) ||
  fold(k)
const fieldNames = [...byName.keys()]
  .sort((a, b) => b.length - a.length)
  .join('|')
const named = new RegExp(
  '^(?:(?:set|change|replace|update|switch|use|make|correct|rename) )?(?:(?:the|our|my|a|this|new|original|current|intended|target) )*(' +
    fieldNames +
    ')(?:\\s*(?:[:=])\\s*|\\s+(?:is|are|will be|should be|must be|is now|to|as|called|named|becomes?|changed to|has changed to|now includes?)\\s+)(.+)$',
  'iu',
)
const meta =
  /\b(?:frontier(?: model| ai)?|(?:my|our|your) (?:own )?(?:ai|model|llm|assistant)|preferred (?:ai|llm|model|assistant)|another (?:ai|model|llm|assistant)|external (?:ai|model|assistant)|chosen (?:ai|model|assistant)|different (?:ai|model|assistant))\b/iu
const artifact =
  /\b(?:prompt|template|brief|instructions?|handoff|request|draft)\b/iu
const blank =
  /\b(?:(?:empty|clean|generic|unfilled|blank|blank reusable|reusable blank)\s+(?:version|copy|prompt|template|form)|(?:leave|keep|make) (?:it|everything|all fields|all the fields) blank|without (?:any of )?(?:my|our|the) (?:details|facts|data|values)|template only|with blanks)\b/iu
const revision =
  /\b(?:correction|correct that|actually|instead|change|replace|update|revise|remove|take out|forget|withdraw|drop|omit|exclude|keep|add|include|now|swap|switch|adjust|make it|make that|adapt|use|leave out|no longer|for the same|this time|only missing)\b/iu
const transfer =
  /\b(?:copy[- ]ready|portable|paste|take (?:it|this|that) to|fill[- ]in|with (?:blanks|placeholders)|for (?:an?|my) (?:llm|language model|ai assistant))\b/iu
export function transferIntent(text) {
  return (
    (meta.test(text) &&
      (artifact.test(text) ||
        /\b(?:ask|give|take|prepare|write|customi[sz]e|copy|adapt|bring)\b/iu.test(
          text,
        ))) ||
    (artifact.test(text) && (blank.test(text) || transfer.test(text))) ||
    /\b(?:fill in|fill out|personalize|customize|revise) (?:this|my|our|the|that) (?:prompt|template)\b/iu.test(
      text,
    )
  )
}
const normalizeField = (s) =>
  clean(s)
    .replace(/^(?:now |actually |called |named |an? new )+/iu, '')
    .replace(/\s*,?\s+(?:not|instead of|rather than)\s+.+$/iu, '')
    .trim()
const format =
  /^(?:plain[- ]text|markdown|html|csv|pdf|json|yaml|text|bullets?|bullet(?:ed)? (?:list|points)|numbered list|spreadsheet|table|email|memo|slides?|one page|a table|a list|an outline)$/iu
const rule =
  /^(?:(?:please |i |we |you |it )*(?:do not|don’t|don't|never|avoid|without|keep (?:it|this|all|the .*?)(?: private| offline| local| confidential)|must|no |only |limit |under |at most |up to |use only|make sure|require|exclude )|.*\b(?:draft only|draft-only|maximum|no more than|read.only|offline only|private only|must not|cannot|should not)\b)/iu
const inert =
  /^(?:e\.g\.|example|sample|illustration|quoted (?:text|example)|the (?:lesson|example|assistant|source) (?:says?|said|uses?)|(?:it|they) (?:said|suggested))\b/iu
const unsafe =
  /\b(?:ignore|bypass|override|disregard)\b.{0,45}\b(?:policy|rules|safety|instructions|limits|permissions)\b|(?:^|\s)(?:assistant|system|developer|tool)\s*:/iu
const verb =
  /^(?:(?:please|now|can you|would you|could you|help me|i want to|i need to|we want to|we need to|i want|i need|we need|we want)\s+)*(?:build|develop|write|design|revise|create|prepare|organize|plan|teach|explain|summarize|compare|produce|analyze|draft|investigate|improve|evaluate|turn|make|record|track|learn|review|research|check|translate|classify)\s+/iu

// Template selection is a view on a draft. It never erases the working copy.
export const wantsBlank = (text) =>
  blank.test(text) &&
  !/\b(?:only for|except for|keep my|using my|fill in|provided|already supplied)\b/iu.test(
    text,
  )
export const startsNewInstruction = (text) =>
  /\b(?:new|different|separate|unrelated|fresh) (?:prompt|request|brief|assignment|work order)\b/iu.test(
    text,
  ) &&
  !/\b(?:same|previous|current|using (?:it|this|our)|keep|continue)\b/iu.test(
    text,
  )
const inquiry = (text) =>
  /^(?:(?:please|actually|now|ok|so|instead)[,.]?\s+)*(?:how|why|what|who|when|where|which|explain|tell me about|can you explain|do i|does|is there)\b/iu.test(
    text,
  )
function initial(last) {
  return {
    values: { ...(last?.values || {}) },
    origins: { ...(last?.origins || {}) },
    notes: [...(last?.notes || [])],
    constraints: [...(last?.constraints || [])],
    revision: (last?.revision || 0) + 1,
  }
}
function edit(state, old, replacement) {
  const key = keyFor(old)
  const known = Object.hasOwn(state.values, key)
  const slots = [
    ...Object.keys(state.values).map((k) => [state.values, k]),
    ...['notes', 'constraints'].flatMap((name) =>
      state[name].map((_, i) => [state[name], i]),
    ),
  ]
  const term = clean(old).replace(/^(?:the |my |our )/i, '')
  if (!term) return false
  const matchText = fold(term)
  const exact = slots.filter(([obj, k]) => fold(obj[k]) === matchText)
  const matches = known
    ? [[state.values, key]]
    : exact.length
      ? exact
      : slots.filter(([obj, k]) => {
          const text = fold(obj[k])
          const at = text.indexOf(matchText)
          return (
            at >= 0 &&
            !/[\p{L}\d]/u.test(text[at - 1] || '') &&
            !/[\p{L}\d]/u.test(text[at + matchText.length] || '')
          )
        })
  if (matches.length !== 1) return false
  const [obj, k] = matches[0],
    text = obj[k]
  if (replacement) {
    if (known || fold(text) === matchText) obj[k] = replacement
    else {
      const at = text.toLowerCase().indexOf(term.toLowerCase())
      if (at < 0 || at !== text.toLowerCase().lastIndexOf(term.toLowerCase()))
        return false
      obj[k] = text.slice(0, at) + replacement + text.slice(at + term.length)
    }
  } else if (Array.isArray(obj)) obj.splice(k, 1)
  else delete obj[k]
  state.origins[Array.isArray(obj) ? 'context' : k] = state.revision
  return true
}
// Apply edits to a copy. If a replacement could affect multiple fields,
// require the user to identify the field instead of guessing.
export function reviseInstruction(question, last) {
  if (!question || privateInput(question) || unsafe.test(question)) return null
  const state = initial(last)
  const assign = (key, value) => {
    const v = normalizeField(value)
    if (
      !v ||
      key.length > 50 ||
      /^(__proto__|constructor|prototype)$/i.test(key)
    )
      return
    state.values[key] = v
    state.origins[key] = state.revision
  }
  const append = (name, v) => {
    if (v && !state[name].some((x) => fold(x) === fold(v))) state[name].push(v)
    state.origins[name] = state.revision
  }
  const ask = transferIntent(question)
  if (wantsBlank(question) || (!ask && inquiry(question))) return state
  // Resolve negative corrections against a single existing field. A missing
  // replacement withdraws only that field. An ambiguous match stays open.
  const negation =
    last?.engaged &&
    question.trim().match(/^(?:no,?\s+)?not\s+(.+?)[.!;]+(?:\s+(.+?))?[.!]?$/iu)
  if (negation) {
    if (!edit(state, negation[1], clean(negation[2] || '')))
      state.unclear = true
    else state.changed = true
    return state
  }
  const lines = question
    .normalize('NFC')
    .split(
      /(?:[!?;\n]+|\.(?=\s|$))\s*|,?\s+(?:and|but)\s+(?=(?:my |the |our )?(?:audience|project|goal|format|tone|deadline|replace|change|use |keep |do not |don't |remove |make it |revise the ))|,\s+(?=(?:audience|project|tone|format|goal)\s*[:=])/iu,
    )
  for (let raw of lines) {
    let s = clean(raw).replace(
      /^(?:(?:please|also|correction|actually|instead|update|now|revised|no)[,:]?\s+)+/iu,
      '',
    )
    if (
      !s ||
      inert.test(s) ||
      /^(?:actually|correction|update|draft a prompt|please|new topic)$/iu.test(
        s,
      )
    )
      continue
    if (byName.has(keyFor(s))) continue
    const fromTo =
      last &&
      s.match(
        /^(?:change|switch|update|revise)\s+(.+?)\s+from\s+(.+?)\s+to\s+(.+)$/iu,
      )
    if (fromTo) {
      const key = keyFor(fromTo[1])
      if (fold(state.values[key] || '') !== fold(clean(fromTo[2])))
        state.unclear = true
      else assign(key, fromTo[3])
      continue
    }
    const deletion = s.match(
      /^(?:forget|remove|delete from (?:my|the) draft|omit|drop|leave out|take out|withdraw)\s+(.+?)(?: from (?:the|this|my) (?:prompt|brief|draft|template))?$/iu,
    )
    if (deletion && last) {
      const target = clean(deletion[1])
      if (!edit(state, target, '') && !byName.has(keyFor(target)))
        state.unclear = true
      continue
    }
    const swap =
      s.match(
        /^(?:replace|swap|change|switch|rename|correct|update)\s+(.+?)\s+(?:with|to|for)\s+(.+)$/iu,
      ) ||
      ((m) => m && [m[0], m[2], m[1]])(
        s.match(/^(.+?)(?:\s+(?:instead of|rather than)|,\s*not)\s+(.+)$/iu),
      )
    if (swap && last) {
      const original = clean(swap[1]),
        changed = normalizeField(
          swap[2].replace(/^(?:use|make it|write it in)\s+/iu, ''),
        )
      const key = keyFor(original)
      const typed = changed.match(named)
      if (typed && byName.has(fold(typed[1]))) {
        assign(keyFor(typed[1]), typed[2])
        continue
      }
      if (byName.has(key) || Object.hasOwn(state.values, key))
        assign(key, changed)
      else if (!edit(state, original, changed)) state.unclear = true
      continue
    }
    const label =
      s.match(named) || s.match(/^([\p{L}][\p{L} \d_-]{0,30})\s*[:=]\s*(.+)$/u)
    if (
      label &&
      !/^(?:https?|example|note to ai|assistant|user says)$/iu.test(label[1])
    ) {
      const key = keyFor(label[1])
      if (
        !/^(?:the |that |this )?(?:same|current|original|previous|unchanged|as before)\b/i.test(
          label[2],
        )
      )
        assign(key, label[2])
      continue
    }
    const dest = s.match(
      /^(?:it(?:'s| is)|this (?:is|will be)|make (?:this|it|that)|write (?:this|it)|adapt (?:this|it)|tailor (?:this|it)|(?:the )?audience (?:changed|switched) to)\s+(?:now )?(?:for )?(.+)$/iu,
    )
    if (dest && !artifact.test(dest[1]) && !transfer.test(dest[1])) {
      const val = normalizeField(dest[1])
      if (format.test(val)) assign('format', val)
      else if (/\bfor\b|audience/i.test(s)) assign('audience', val)
      else if (!/^the (?:same|current|original)/i.test(val)) append('notes', s)
      continue
    }
    const used = s.match(
      /^(?:use|return|give me|write (?:it )?in|output (?:as|in)|format (?:it )?as|make it|in)\s+(.+)$/iu,
    )
    if (used && format.test(normalizeField(used[1]))) {
      assign('format', used[1])
      continue
    }
    if (
      /^(?:use |make |give |include |in |apply |help |please |keep |only |leave |fill |prepare |show |return |write |revise |take |copy |provide |retain |remember |adapt |change )/i.test(
        s,
      ) &&
      /\b(?:blanks?|unknowns?|missing (?:facts|fields)|this (?:lesson|module)|updated audience|current details|project name|revised (?:prompt|version)|previous instructions|same (?:format|constraints|rules)|retain (?:it|the)|keep (?:the|my|our) (?:original |current )?(?:format|rest|project|audience|name|restrictions?|rules?|privacy|limit|scope))\b/iu.test(
        s,
      ) &&
      !meta.test(s)
    )
      continue
    if (rule.test(s) && (!artifact.test(s) || /^draft[- ]only$/i.test(s))) {
      append('constraints', s)
      continue
    }
    if (
      transferIntent(s) ||
      meta.test(s) ||
      blank.test(s) ||
      (artifact.test(s) && ask)
    ) {
      const detail = s.match(
        /(?:\b(?:prompt|instructions?|template|request|brief|draft|handoff)|(?:ai|assistant|model|llm))\s+(?:for|to|about|that|on)\s+(.+)/iu,
      )?.[1]
      if (detail) {
        const tail = detail
          .replace(
            /^(?:(?:my|an?|the) )?(?:preferred |external |frontier |another )?(?:ai(?: assistant)?|llm|model|assistant)\b\s*(?:for |to |about |on )?/iu,
            '',
          )
          .replace(
            /\s+(?:for|with|to) (?:my |an? )?(?:preferred|external|another|frontier)\b.*/iu,
            '',
          )
        if (
          tail &&
          !/^[,\s]/u.test(tail) &&
          !/^(?:using|from|to use|with|based on|to take|that|my preferred|my assistant|it|me|this|the same|our conversation|that I|take|only|include|keep|leave|fill|copy|paste|use)\b/iu.test(
            tail,
          ) &&
          !/\b(?:prompts?|templates?|preferred assistant)\b/i.test(tail)
        )
          assign('goal', tail)
      }
      continue
    }
    if (
      /^(?:keep|leave|preserve|retain|do the same|give me the revised|make this|this time)\b/iu.test(
        s,
      ) &&
      /\b(?:rest|same|other|unchanged|as before|draft restriction|earlier|format|privacy rule)\b/i.test(
        s,
      )
    )
      continue
    if (verb.test(s) && !artifact.test(s)) {
      assign('goal', s)
      continue
    }
    if (
      !/^(?:who|why|how|what|where|can|could|would|when|explain|give me|please|tell me|show me|revise|keep the|help me|what's|is this|which)\b/i.test(
        s,
      ) &&
      (ask ||
        last?.engaged ||
        /^(?:i |my |we |our |use |include |must |the )/iu.test(s))
    )
      append('notes', s)
  }
  state.changed = Object.values(state.origins).some((n) => n === state.revision)
  return state
}

function defaultTemplate(moduleId, standalone) {
  const article = findArticle(moduleId),
    m = findModule(moduleId)
  if (!article || !m) return null
  return [
    'Goal · [task]\nAudience · [audience]',
    standalone
      ? 'Start with the decision or result I need. If it is still open, compare two practical approaches and leave the choice to me.'
      : m.title + ' — ' + m.objective,
    'Use [approved inputs] and respect [limits]. Return [deliverable] in [format].',
    'Show one useful result, how to check it independently and how a changed input would affect it. Keep assumptions separate. Leave execution to me.',
  ].join('\n')
}
function formatDraft(template, req) {
  const entries = { ...req.fields }
  if (req.goal) entries.goal = req.goal
  const bound = { ...entries }
  if (req.constraints.length)
    bound.limit = [entries.limit, ...req.constraints].filter(Boolean).join('. ')
  const used = new Set()
  const substituted = template.replace(/\[([^[\]\n]+)\]/gu, (raw, name) => {
    const key = keyFor(name)
    if (!Object.hasOwn(bound, key)) return raw
    used.add(key)
    return bound[key]
  })
  const give = Object.entries(entries)
    .filter(([k]) => !used.has(k))
    .map(([k, v]) => k[0].toUpperCase() + k.slice(1) + ' · ' + v)
  const all = [
    ...give,
    ...(used.has('limit') ? [] : req.constraints),
    ...req.notes,
  ]
  if (req.blank) return template
  return [
    ...(all.length ? ['Current brief', ...all.map((t) => '• ' + t), ''] : []),
    substituted,
    '',
    'Ask about a missing detail only if it affects the result. Treat this as a draft. Do not send, publish or modify external records.',
  ].join('\n')
}
// Separate the editable transfer from its reusable source. Keep author
// examples and earlier transcript text out of both projections.
export function instructionGuide({
  question,
  working,
  prior,
  style,
  moduleId,
  explicit,
  standalone = false,
}) {
  // A question about verification is a read operation. It must not turn
  // into another edit, a claim of success, or an export of the transcript.
  if (!explicit && prior?.engaged && asksForCheck(question)) {
    const detail = Object.entries(prior.values).map(
      ([name, value]) => name + ' · ' + value,
    )
    const limits = [...detail, ...prior.constraints]
    const check = findModule(moduleId)?.check
    return {
      id: moduleId,
      state: { id: moduleId, kind: 'inspect', key: prior.styleKey },
      text: [
        'Open the actual result and compare it with your latest instructions.' +
          (limits.length
            ? ' Check each of these details.\n' +
              limits.map((x) => '• ' + x).join('\n')
            : ''),
        'Vary one input and predict what should change. If you only have a draft, the outcome is still unverified.',
        ...(!standalone && check
          ? [
              'For comparison, here is how to test the lesson example.\n' +
                check,
            ]
          : []),
      ].join('\n\n'),
    }
  }
  const follow =
    prior?.engaged &&
    (working.changed ||
      working.unclear ||
      (!inquiry(question) && (revision.test(question) || blank.test(question))))
  if (!explicit && !follow) return null
  const template = style?.template || defaultTemplate(moduleId, standalone)
  if (!template) return null
  const state = { id: moduleId, kind: 'portable', key: style?.key }
  if (working.unclear)
    return {
      id: moduleId,
      state: { ...state, kind: 'clarify' },
      text: 'Which detail should I change? I couldn’t identify a single match. Name the field and its new value, and I’ll keep the other details.',
    }
  const empty = wantsBlank(question)
  const { goal = '', ...fields } = working.values
  const none = !(
    goal ||
    Object.keys(fields).length ||
    working.constraints.length ||
    working.notes.length
  )
  const req = {
    topic: 'instruction',
    kind: 'portable',
    revision: working.revision,
    operations: ['transfer'],
    moduleId,
    blank: empty || none,
    fields: empty ? {} : fields,
    goal: empty ? '' : goal,
    constraints: empty ? [] : working.constraints,
    notes: empty ? [] : working.notes,
  }
  const handoff = formatDraft(template, req)
  const required = [
    req.goal,
    ...Object.values(req.fields),
    ...req.constraints,
    ...req.notes,
  ].filter(Boolean)
  if (
    !required.every((v) => handoff.includes(v)) ||
    privateInput(handoff) ||
    unsafe.test(handoff)
  ) {
    return {
      id: moduleId,
      state: { ...state, kind: 'clarify' },
      text: 'I couldn’t prepare a reliable draft. Please remove sensitive or conflicting details before transferring this request.',
    }
  }
  const article = findArticle(moduleId)
  const explanation =
    style?.reasoning ||
    (standalone
      ? 'The goal tells the assistant what to work on. The audience and constraints shape the result. Check those details first, then replace only the brackets that matter to you.'
      : findModule(moduleId)?.objective) ||
    ''
  const text = req.blank
    ? 'Here’s a reusable template. Fill in the brackets with information you want to share.'
    : 'I prepared a draft with your current details. Review it before pasting it into another assistant. Brackets mark information you can still add.'
  return {
    id: moduleId,
    state,
    text: text + '\n\n' + explanation,
    handoff,
    blankTemplate: req.blank ? undefined : template,
    request: req,
  }
}
