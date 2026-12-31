// Local brief editing. State answers in the learning pack are demonstrations,
// never user evidence. Only explicit changes to this thread may enter a brief.
import { describe } from './project.js'

const artifact =
  /\b(?:dashboards?|reports?|charts?|applications?|app|websites?|web ?pages?|lists?|trackers?|guides?|tools?|prototypes?|mobile version|desktop version|forms?|workbooks?|portals?|calculators?|spreadsheets?|summaries|summary|PDF|newsletters?|catalogues?|letters?|memos?)\b/i
const identity =
  /^(?:i|we) (?:own|run|manage|operate|work (?:for|at)|coordinate|lead|have a business)\b/i
const inputs =
  /\b(?:csv|json|xlsx|excel|spreadsheet[s]?|invoices?|purchase orders?|receipts?|records?|sources?|inputs?|files?|rows?|data)\b/i
const frequency =
  /\b(daily|weekly|monthly|quarterly|annually|yearly|hourly|every (?:day|week|month|year))\b/i
const conditions =
  /^(?:(?:i|we) (?:have|want|need) )?(?:no\b|must\b|never|avoid|without|only use|can(?:not|'t)|(?:do not|don't) (?:share|publish|send|upload|deploy|use)|(?:my |our |the )?(?:budget|deadline|limit)|there is no|under \$)/i
const reject =
  /^(?:don't|do not|never) (?:remove|forget|change|drop|restore|undo|replace|delete|revoke|re-add)\b/i
const conditional =
  /^(?:maybe|if |suppose|imagine|perhaps|possibly|what if|could we|should we|would you|i wonder|consider |i might|we might|let's consider)/i
const reset =
  /^(?:(?:please|actually|okay|ok)[ ,]+)*(?:new (?:project|topic|task)|start over|switch topics?|change (?:topic|subject)|(?:forget|scrap|drop) (?:this |that |the |my |our )?(?:whole |entire )?(?:project|task|discussion|conversation|everything))\b/i
const clear = /^(?:(?:the|my|our|an?|that|this|previous|former|old)\s+)+/i
const trim = (s) =>
  s
    .trim()
    .replace(/[,.;!? ]+$/, '')
    .replace(/[’]/g, "'")
const clean = (s) => trim(s).replace(clear, '')
const key = (s) =>
  clean(s)
    .toLowerCase()
    .replace(/[^\p{L}\d$]+/gu, ' ')
    .trim()
const included = (label, query) => {
  const words = new Set(key(label).split(' '))
  return key(query)
    .split(' ')
    .filter((w) => w !== 'only')
    .every((w) => words.has(w))
}
const ambiguous = (q) =>
  /^(?:it|this|that|that one|the other one|the last thing|something|everything)$/i.test(
    trim(q),
  )
const asides =
  /^(?:that|this|it|the answer|you|your|i am|i'm)\b.*\b(?:sucks?|terrible|awful|useless|asshole|stupid|trash|dumb|frustrat\w*|exhausted)\b/i
const line = (s) => s?.trim().replace(/\s+/g, ' ').replace(/[.]+$/, '')
const put = (items, value) => {
  const v = line(value)
  if (v && !items.some((x) => key(x) === key(v))) items.push(v)
}
const notes = (s) =>
  [
    s.deliverables.length
      ? 'Build ' + s.deliverables.join(' and ')
      : 'Deliverable undecided',
    s.identity,
    s.audience && 'Audience · ' + s.audience,
    s.inputs.length && 'Inputs · ' + s.inputs.join(', '),
    s.frequency && 'Interval · ' + s.frequency,
    s.device && 'Device · ' + s.device,
    s.deployment && 'Deployment · ' + s.deployment,
    ...s.constraints,
    ...s.requirements,
  ]
    .filter(Boolean)
    .join('.\n')
const unchanged = (p, text) => ({
  kind: 'scope-review',
  project: p,
  readOnly: true,
  mode: 'Executive Coordinator',
  text,
})
const clarify = (p) =>
  unchanged(
    p,
    'Which detail should change? Name the deliverable, input or restriction. I’ve kept your current draft unchanged.' +
      (p?.scope ? '\n\n' + p.notes : ''),
  )
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const fieldNames = {
  deliverables: 'deliverable',
  inputs: 'input',
  constraints: 'constraint',
  requirements: 'requirement',
  options: 'option',
}

// Keep an append-only delta with its originating turn. Replaying validated
// requests rederives it from the local scope, never from an imported event.
export function journal(result, prior, turn, position, kind) {
  if (
    result.readOnly ||
    result.output?.sessionKind ||
    !result.project ||
    turn.social
  )
    return
  const view = (p) =>
    p?.scope ||
    (p
      ? {
          ...(p.operation || { notes: p.notes }),
          options: p.comparison?.options || [],
          choice: p.choice,
          preference: p.preference,
        }
      : {})
  const before = view(prior?.project),
    after = view(result.project)
  const revision = result.project.version
  const scope = [turn.threadId || 'session', turn.surface, turn.lesson].join(
    '/',
  )
  const events = []
  function record(field, from, to, index) {
    const action = to == null ? 'revoke' : from == null ? 'add' : 'replace'
    events.push({
      id: [scope, position, events.length].join(':'),
      revision,
      scope,
      author: 'user',
      authority: 'local-draft',
      field,
      action,
      cause: kind || 'edit',
      prior: from ?? null,
      value: to ?? null,
      ...(index != null ? { index } : {}),
      ...(action === 'revoke' ? { tombstone: true } : {}),
    })
  }
  for (const field of new Set([
    ...Object.keys(before),
    ...Object.keys(after),
  ])) {
    const a = before[field],
      b = after[field]
    if (same(a, b)) continue
    if (fieldNames[field] && Array.isArray(a || b)) {
      for (const [i, v] of (a || []).entries())
        if (!b?.includes(v)) record(field, v, null, i)
      for (const [i, v] of (b || []).entries())
        if (!a?.includes(v)) record(field, null, v, i)
    } else record(field, a, b)
  }
  if (events.length) result.events = events
}

export function scopeDirection(scope) {
  if (!scope) return
  if (!scope.deliverables.length)
    return [
      'Facilitator',
      'A clarification request',
      'Ask which deliverable to prepare next.',
      'Confirm no work on a withdrawn output was requested.',
    ]
  const active = scope.deliverables.join(' and ')
  const digital =
    /\b(?:dashboard|app|application|tracker|list|website|web ?page|html|tool|portal|prototype|calculator|interactive|mobile version|desktop version)\b/i.test(
      active,
    )
  const offline =
    /\b(?:local(?:ly)?|offline|no cloud|no internet|on.device)\b/i.test(
      notes(scope),
    )
  const source = scope.inputs.length
    ? 'Use ' + scope.inputs.join(' and ') + '. '
    : 'Confirm the source before importing real records. '
  const importRule = scope.inputs.length
    ? 'Map each input to named fields and types. Flag missing columns, conflicting IDs and invalid values before combining rows. '
    : ''
  return [
    digital ? 'Application engineer' : 'Document editor',
    (digital ? 'A working prototype · ' : 'An unsent draft · ') + active,
    source +
      importRule +
      (digital
        ? 'Provide editable source and a launch guide. ' +
          (offline
            ? 'Keep all dependencies local. Do not transmit records or rely on a network connection. '
            : '') +
          'Make the primary view readable and keyboard operable.'
        : 'Organize the document around the intended reader’s next decision. Trace facts and figures to the supplied sources.'),
    (digital && offline
      ? 'Disconnect the network before launching the prototype. '
      : '') +
      'Compare the result against independently calculated expectations on two fictional records. Change one value and check the affected output. Repeat with a missing field and confirm uncertainty stays visible. Preserve the inputs and observed results.',
  ]
}
function apply(p, s, kind) {
  if (same(s, p?.scope))
    return unchanged(
      p,
      'That is already reflected in the local draft.\n\n' + p.notes,
    )
  const project = {
    notes: notes(s),
    scope: s,
    version: (p?.version || 0) + 1,
    step: 0,
    hold: false,
    single: false,
  }
  describe(project)
  const direction = scopeDirection(s)
  return {
    kind,
    project,
    mode: 'Project guide',
    text: [
      'Local draft · revision ' + project.version,
      project.notes,
      direction[2],
      direction[3],
    ].join('\n\n'),
  }
}

function identify(s, target) {
  const hits = []
  if (s.frequency && frequency.test(target) && artifact.test(target))
    target = target.replace(frequency, '').trim()
  for (const field of Object.keys(s)) {
    const v = s[field]
    if (Array.isArray(v)) {
      v.forEach((item, index) => {
        if (included(item, target)) hits.push({ field, index, item })
      })
    } else if (v && (field === key(target) || included(v, target)))
      hits.push({ field, item: v })
  }
  const exact = hits.filter((x) => key(x.item) === key(target))
  return (exact.length === 1 ? exact : hits).length === 1
    ? exact[0] || hits[0]
    : null
}
// An explicit format edit can borrow the subject of one named output.
// A replacement that supplies its own subject remains authoritative.
function changeFormat(previous, next) {
  if (!previous || next.match(artifact)?.[0] !== next) return next
  const old = previous.match(artifact)
  if (!old || artifact.test(previous.slice(old.index + old[0].length)))
    return next
  return previous.replace(artifact, () => next)
}

function remove(s, target, replacement) {
  if (
    s.deployment === 'Offline' &&
    /^(?:the )?offline (?:requirement|restriction|constraint)$/i.test(target)
  )
    target = 'deployment'
  const hit = identify(s, target)
  if (!hit) return false
  const { field, index } = hit
  if (replacement && field === 'deliverables')
    replacement = changeFormat(hit.item, replacement)
  if (index == null) {
    if (replacement) s[field] = replacement
    else delete s[field]
  } else s[field].splice(index, 1, ...(replacement ? [replacement] : []))
  return true
}
function setDeliverables(s, raw, add = false, formatEdit = false) {
  let phrase = trim(raw)
    .replace(/^(?:only|just) /i, '')
    .replace(/ (?:only|instead|now|after all)$/i, '')
  const source = phrase.match(
    /\s+(?:using|from|based on|fed by|taking|with)\s+(.+)/i,
  )
  if (source && inputs.test(source[1])) {
    // The source may precede another requested output. Never retire an
    // entire input because a separate deliverable was withdrawn.
    const boundary = source[1].search(
      /(?:\s+and\s+|,\s*)(?=(?:an? |the )?[^,]{0,50}\b(?:report|tracker|dashboard|application|chart|guide|letter|version|summary)\b)/i,
    )
    const part = boundary >= 0 ? source[1].slice(0, boundary) : source[1]
    s.inputs = part
      .split(/(?:,\s*|\s+and\s+)(?=[^ ,]+\.(?:csv|xlsx|json)\b)/i)
      .map(clean)
    phrase =
      phrase.slice(0, source.index) +
      (boundary >= 0 ? source[1].slice(boundary) : '')
  }
  if (/\b(?:local|offline)\b/i.test(phrase)) s.deployment = 'Local'
  if (/\bcsv\b/i.test(phrase) && !s.inputs.some((x) => /csv/i.test(x)))
    s.inputs = ['CSV']
  const list = phrase
    .split(
      /(?:,\s*(?:and )?|\s+and\s+)(?=(?:an? |the )?[^,]{0,75}\b(?:dashboard|report|chart|application|app|list|tracker|website|guide|version|workbook|letter|memo|form|tool|summary)\b)/i,
    )
    .map(clean)
  if (!list.every((x) => artifact.test(x))) return false
  const previous =
    formatEdit && s.deliverables.length === 1 && list.length === 1
      ? s.deliverables[0]
      : null
  if (!add) s.deliverables = []
  for (const item of list) {
    if (frequency.test(item) && list.length === 1 && !add) {
      s.frequency = item.match(frequency)[1]
      put(
        s.deliverables,
        changeFormat(previous, item.replace(frequency, '').trim()),
      )
    } else put(s.deliverables, changeFormat(previous, item))
  }
  return true
}

const request =
  /^(?:(?:can you |please |help me |i (?:want|need|would like) (?:to )?|we (?:want|need) (?:to )?|let's )+)?(?:build|make|create|prepare|draft|design|produce|develop|deliver|generate|provide|write|give me|i need|we need|i want|we want|i'd like|(?:the |my |our )?(?:only |sole |remaining )?(?:deliverable|output|goal|objective)(?: is| should be|:))\s+(.+)/i
const strip = (text) =>
  trim(text)
    .replace(
      /^(?:(?:please|actually|now|okay|ok|sorry|correction|so|no,|instead|just)[,: ]+)+/i,
      '',
    )
    .replace(/\b(?:damn|fucking|goddamn)\s+/gi, '')
function parts(text) {
  return text
    .split(
      /(?<=[?.!;])\s+|\n+|,?\s+(?:but |and )?(?=(?:do not|don't|we have|we need|i need|i want|i run|no cloud|no internet|no subscriptions?|only the|keep the|forget the|how (?:can|should|do)|what (?:is|are)|teach me)\b)/i,
    )
    .map(strip)
    .filter(Boolean)
}
export function inScope(text, p) {
  return !!p?.scope && !reset.test(text)
}
export function reviseScope(text, prior, turns) {
  const p = prior?.project,
    active = p?.scope
  if (
    p?.comparison ||
    p?.pending ||
    p?.operation ||
    prior?.workingBrief?.engaged ||
    reset.test(text) ||
    /\b(?:macro|template|prompt|yaml|pascalcase|work[ -]?order|compare|versus|example|what if|hypothetical)\b|\$\d+.*\$\d+|\b\d+\s+(?:planned|confirmed|won|pending|lost|received|orders)\b/i.test(
      text,
    )
  )
    return
  const chunks = parts(text)
  const s = active
    ? structuredClone(active)
    : { deliverables: [], inputs: [], constraints: [], requirements: [] }
  const q = strip(text)
  if (!active) {
    if (
      !chunks.some((x) => request.test(x) && artifact.test(x)) ||
      !(
        /\b(?:chart|dashboard|tracker|application|mobile version|desktop version|searchable list|reconciliation report)\b/i.test(
          text,
        ) ||
        (inputs.test(text) && /\b(?:report|guide)\b/i.test(text))
      )
    )
      return
    if (
      /\b(?:how (?:can|do|would|should) i (?:make|build|create)|without coding|show me how|HTML|explain|teach me about)\b/i.test(
        text,
      ) ||
      (/\$\d+/.test(text) &&
        /\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*\b/i.test(
          text,
        ))
    )
      return
    if (p?.notes) return
  }
  if (active) {
    if (
      conditional.test(q) ||
      reject.test(q) ||
      /\b(?:don't|do not) change (?:anything|it)\b/i.test(q)
    )
      return unchanged(
        p,
        'We can consider that possibility without changing your draft. What requirement would justify a revision?',
      )
    if (/^(?:undo|reverse|roll back|revert)\b/i.test(q)) {
      const last = turns.findLast((t) => t.events?.length && t.project?.scope)
      if (!last || last.project.version !== p.version) return clarify(p)
      if (
        /\b(?:public|hosted|deployment)\b/i.test(q) &&
        !last.events.some((e) => e.field === 'deployment')
      )
        return clarify(p)
      for (const e of [...last.events].sort(
        (a, b) => Number(a.tombstone || 0) - Number(b.tombstone || 0),
      )) {
        if (e.index != null) {
          if (e.action === 'revoke') s[e.field].splice(e.index, 0, e.prior)
          else s[e.field].splice(s[e.field].indexOf(e.value), 1)
        } else if (e.prior === null) delete s[e.field]
        else s[e.field] = e.prior
      }
      return apply(p, s, 'undo')
    }
    const restore = q.match(
      /^(?:restore|bring back|put back|re-?add|reinstate) (.+)|^put (.+?) back(?:\b.*)?$/i,
    )
    if (restore) {
      const subject = restore[1] || restore[2]
      const withdrawn = turns
        .flatMap((t) => t.events || [])
        .filter(
          (e) =>
            e.tombstone &&
            e.index != null &&
            Array.isArray(s[e.field]) &&
            !s[e.field].includes(e.prior) &&
            (ambiguous(subject) || included(e.prior, subject)),
        )
      const matches = [
        ...new Map(withdrawn.map((e) => [e.field + ':' + e.prior, e])).values(),
      ]
      if (matches.length !== 1) return clarify(p)
      const e = matches[0]
      s[e.field].splice(e.index, 0, e.prior)
      return apply(p, s, 'restore')
    }
  }
  let edited = false,
    omitted = false
  for (const chunk of chunks) {
    if (asides.test(chunk) || conditional.test(chunk) || reject.test(chunk))
      continue
    // The clause splitter may leave a joiner before a second restriction.
    // Keep connectivity separate so later changes to budget or output do
    // not silently remove the offline requirement.
    if (
      /^(?:(?:it|this|that|the (?:app|tool|output|dashboard|report)) (?:must|should|needs to|has to) |(?:must|needs to|has to) )?(?:work |run |operate |function |be )?offline(?: only)?(?: with| and)?$/i.test(
        chunk,
      ) &&
      !text.trim().endsWith('?')
    ) {
      s.deployment = 'Offline'
      edited = true
      continue
    }
    const revoke = chunk.match(
      /^(?:forget|scrap|drop|remove|exclude|omit|discard|withdraw|delete|cancel|skip|stop|don't (?:make|build|include|want|need)|do not (?:make|build|include)|no longer (?:need|want)|i (?:don't|no longer) (?:want|need)) (.+?)(?: (?:completely|entirely|altogether|after all|from (?:the )?(?:draft|scope)))?$/i,
    )
    if (revoke && active) {
      if (ambiguous(revoke[1])) return clarify(p)
      if (
        /public (?:website|deployment)|hosting|public release/i.test(revoke[1])
      ) {
        s.deployment = 'Local only'
      } else if (!remove(s, revoke[1])) omitted = true
      else if (
        s.deliverables.length === 1 &&
        active.deliverables.length > s.deliverables.length &&
        !s.deliverables.some((d) => /chart|report/i.test(d))
      )
        delete s.frequency
      edited = true
      continue
    }
    const replace =
      chunk.match(
        /^(?:i said|replace|change|swap) (.+?) (?:but (?:i )?meant|with|to|for) (.+)$/i,
      ) || chunk.match(/^not (.+?)\s*(?:[,—–]| - )\s*(?:but )?(.+)$/i)
    if (active && replace) {
      if (!remove(s, replace[1], clean(replace[2]))) return clarify(p)
      edited = true
      continue
    }
    const single = chunk.match(
      /^(?:keep |make |build )?(?:only|just) (.+?)(?: matters?(?: now)?| remains?| please)?$/i,
    )
    if (single && artifact.test(single[1])) {
      edited = setDeliverables(s, single[1]) || edited
      continue
    }
    const period = chunk.match(frequency)
    if (
      active &&
      period &&
      !artifact.test(chunk) &&
      /\b(?:make it|switch|change|instead of|not |interval|frequency|every )\b/i.test(
        chunk,
      )
    ) {
      s.frequency = period[1]
      edited = true
      continue
    }
    const newArtifact = chunk.match(request)
    const adding = chunk.match(
      /^(?:add|include|also (?:make|build|create)) (.+)$/i,
    )
    if (newArtifact || adding) {
      const title = (newArtifact || adding)[1].replace(
        /^(?:it|this|that) /i,
        '',
      )
      if (
        artifact.test(title) &&
        !/^\b(?:a |the )?(?:different |new )?example\b/i.test(title)
      ) {
        const formatEdit =
          !!active &&
          !!newArtifact &&
          /^(?:it|this|that) /i.test(newArtifact[1])
        edited = setDeliverables(s, title, !!adding, formatEdit) || edited
        continue
      }
    }
    if (identity.test(chunk)) {
      s.identity = chunk
      edited = true
      continue
    }
    if (conditions.test(chunk)) {
      if (/\bbudget\b/i.test(chunk))
        s.constraints = s.constraints.filter((x) => !/\bbudget\b/i.test(x))
      put(s.constraints, chunk)
      edited = true
      continue
    }
    if (
      /^(?:use|using|i use|we use|we have|i have|(?:the |my |our )?(?:input|source|data|record|file)s? (?:live in|come from|are|is|will be|are in|:)|switch to)\b/i.test(
        chunk,
      ) &&
      inputs.test(chunk)
    ) {
      s.inputs = [
        clean(
          chunk
            .replace(/ instead$/i, '')
            .replace(
              /^(?:use|using|switch to|(?:the |my |our )?(?:input|source|data|record|file)s? (?:live in|come from|are in|are|is|will be)) /i,
              '',
            ),
        ),
      ]
      edited = true
      continue
    }
    const device = chunk.match(
      /^(?:(?:use|on|i'm on|switch to|make it) (?:the |a )?)?(Mac(?:OS)?|Android|iPhone|Windows|Desktop|mobile)(?: only| instead)?$/i,
    )
    if (device) {
      s.device = device[1]
      edited = true
      continue
    }
    if (
      /^(?:make it|use|switch to|i want) (?:a )?(?:local|offline|public|private|hosted|cloud)\b/i.test(
        chunk,
      )
    ) {
      s.deployment = chunk.replace(/^(?:make it|use|switch to|i want) /i, '')
      edited = true
      continue
    }
    const audience = chunk.match(
      /^(?:(?:the |our |my )?audience (?:is|are|should be)|(?:write|make|adapt|revise) (?:this|it) for|for) (.+)$/i,
    )
    if (audience) {
      s.audience = audience[1]
      edited = true
      continue
    }
    if (
      /^(?:keep|preserve|retain|include|add|make (?:the instructions|it)|use)\b/i.test(
        chunk,
      ) &&
      !/[?]/.test(text)
    ) {
      put(s.requirements, chunk)
      edited = true
    }
  }
  if (omitted && same(s.deliverables, active?.deliverables)) return clarify(p)
  if (!s.deliverables.length && !active) return
  if (edited) return apply(p, s, active ? 'revise-scope' : 'define-scope')
  if (!active) return
  if (
    /\b(?:next|begin|start|first step|what do i do|how (?:can|do|should) i (?:verify|check|test))\b/i.test(
      q,
    )
  ) {
    const direction = scopeDirection(s)
    return unchanged(p, [p.notes, direction[2], direction[3]].join('\n\n'))
  }
  if (
    /\b(?:scope|current project|requirements|deliverables?|what (?:is|are) (?:we|my|our)|remind|recap|left|remain)\b/i.test(
      q,
    )
  )
    return unchanged(p, p.notes)
}
