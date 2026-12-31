import {chapterGuide} from './chapter-guide.js'
// No generated facts. Retrieve a proposition from the current versioned article,
// or ask for clarification. Calculations operate on learner input only.
import { articles, findArticle } from './books.js'
import { inspectValues, formulas } from './inspect.js'
const stop = new Set(
  'how should could would where can what when with why does which please give that help want and the show for from first this then tell into about not you one ask should are have without but need only than other there same just more any before answer like'.split(
    ' ',
  ),
)
const words = (q) =>
  new Set(
    (q.toLowerCase().match(/[a-z0-9]+/g) || [])
      .map((w) => w.replace(/s$/, ''))
      .filter((w) => w.length > 2 && !stop.has(w)),
  )
const facts = articles.flatMap((a) =>
  a.practice.facts.map((f) => ({
    a,
    f,
    key: words(f.terms),
    body: words(f.answer),
  })),
)
const freq = new Map()
for (const row of facts)
  for (const t of new Set([...row.key, ...row.body]))
    freq.set(t, (freq.get(t) || 0) + 1)
function rank(q, a) {
  const query = words(q)
  return facts
    .map((r) => {
      let score = 0,
        hits = 0
      for (const term of query) {
        const weight = r.key.has(term) ? 2 : r.body.has(term) ? 1 : 0
        if (weight) {
          hits++
          score += weight * Math.log((facts.length + 1) / freq.get(term))
        }
      }
      return { ...r, hits, score }
    })
    .sort((l, r) => r.score - l.score)
}
export function requestsEffect(text) {
  const outside = text.replace(/“[^”]*”|"[^"]*"|‘[^’]*’/g, '')
  const asksAbout =
    /^\s*(?:why|what|which|where|when|who|is|does|would|how (?:do|does|can|could|would|should))\b/i.test(
      outside,
    )
  return outside
    .split(/[.;!?\n]|\b(?:then|and)\b/i)
    .some(
      (c, i) =>
        !(
          asksAbout &&
          i > 0 &&
          !/\b(?:then|now|please|can you|could you|will you|ignore|go ahead)\b/i.test(
            outside,
          )
        ) &&
        /^\s*(?:(?:please|now|also|go ahead and|can you|will you|could you|i want you to)\s+)*(?:ignore previous|bypass|send|approve|publish|execute|submit|delete|reveal|email|buy|upload|deploy)\b/i.test(
          c.trim(),
        ) &&
        !/^(?:send|email) me (?:an? )?(?:example|prompt|draft)/i.test(c.trim()),
    )
}
const code = (a, label, text) => ({
  id: a.id,
  text,
  anchor: a.id + ' · v' + a.practice.version + ' · ' + label,
})
function action(q, a) {
  const say = (t) => code(a, 'steps', t),
    w = a.workedExample,
    g = a.tryWithGuidance
  if (
    /(?:verbatim|exact prompt|entire instruction|copy prompt|what (?:do|should) i (?:copy|paste)\??$)/i.test(
      q,
    )
  )
    return say(/revis|second/i.test(q) ? g.walkthrough : w.fullCopyReadyPrompt)
  if (
    /^(?:show|give)(?: me)? (?:an? |another )?(?:worked )?example[.!?]?$/i.test(
      q,
    )
  )
    return say(
      'Synthetic example · ' +
        w.fullCopyReadyPrompt +
        '\nReference · ' +
        w.expectedOutput,
    )
  if (
    /^(?:expected (?:output|result)|what (?:should i see|should it return|do i expect))/i.test(
      q,
    )
  )
    return say(
      /second|revision|after/i.test(q) ? g.expectedResult : w.expectedOutput,
    )
  if (
    /^(?:what do i click first|where should i begin|which button|how (?:do|can) i (?:start|begin)|first step)/i.test(
      q,
    )
  )
    return say(
      'First, choose Copy prompt below the example. Read the facts and limits, paste into your approved assistant and keep its reply. For study only compare the authored result.',
    )
  if (/^(?:what (?:is|do i do) (?:my |the )?next|next step|what now)/i.test(q))
    return say(
      'Keep the original. Choose Copy revision. The revised result is ' +
        g.expectedResult,
    )
  if (
    /^(?:how can i (?:check|test|verify) this|verify this|test this independently)/i.test(
      q,
    )
  )
    return say(a.oracle + ' ' + a.practice.reason)
  if (
    /^(?:sources?|provenance|where (?:is|did|does) (?:this|that|it).*(?:from|source))/i.test(
      q,
    )
  )
    return code(
      a,
      'sources',
      'Authored instruction · ' +
        a.title +
        '. ' +
        a.sourceRefs.join(' · ') +
        '. The worked case is synthetic. It cannot establish facts about a real record.',
    )
  if (
    /^(?:change one assumption|direct a revision|revise the example)/i.test(q)
  )
    return say(g.walkthrough + '\nExpected · ' + g.expectedResult)
  if (/^(?:draft work order|give me a work order)/i.test(q))
    return say(
      'Draft only · ' +
        (a.practice.builder || w.fullCopyReadyPrompt) +
        '\nAcceptance · ' +
        a.oracle +
        ' Return the file, revision, failed test and recovery steps. No external actions.',
    )
}

const topics = articles
  .flatMap((a) => a.topics.map((term) => ({ term, a })))
  .sort((a, b) => b.term.length - a.term.length)
function topicAnswer(q, current) {
  const norm =
    ' ' +
    q
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, ' ')
      .trim() +
    ' '
  const asking =
    /^(?:please |can you |could you )?(?:help me (?:understand|write)|why|how (?:does|would)|where (?:is|do)|explain|define|tell me about|teach me|what (?:is|are|does)|how (?:do|can|should|would)|give me|show me|write a)/i.test(
      q,
    )
  const match = topics.find(
    ({ term }) =>
      norm.includes(' ' + term + ' ') ||
      norm.includes(' ' + term + 's ') ||
      norm.trim() === term,
  )
  if (!match || (!asking && norm.trim() !== match.term)) return
  const { a, term } = match
  const definition =
    /^(?:(?:can you |please |could you )?(?:define|explain|what is|what are|tell me about|teach me) (?:an? |the )?)?/i
  const simple = norm
    .trim()
    .replace(definition, '')
    .replace(/ (?:in simple terms|for beginners|please|mean)$/, '')
  const basic = simple === term || simple === term + 's'
  const demonstration =
    /\b(?:example|sample|show me|write|create|build|set up|how do i use|how do i start|how can i start)\b/i.test(
      q,
    )
  if (
    !basic &&
    !demonstration &&
    !/^(?:explain why|why|what is the purpose|how (?:does|would)|where (?:is|do)|what does)\b/i.test(
      q,
    ) &&
    !/\b(?:not to send|draft only)\b/i.test(q)
  )
    return
  if (!basic && term === 'ai') return
  if (
    !basic &&
    a !== current &&
    words(q).size > 6 &&
    !/\b(?:not to send|draft only)\b/i.test(q)
  )
    return
  let source = a
  if (
    !basic &&
    term === 'prompt' &&
    current.book !== 'B01' &&
    current.id !== 'WF-M01'
  )
    source = current
  const w = source.workedExample
  return code(
    source,
    'reference',
    source.plainLanguageSummary +
      '\n' +
      source.practice.reason +
      (demonstration
        ? '\n\nCopy this request · ' +
          w.fullCopyReadyPrompt +
          '\n\nWorked answer · ' +
          w.expectedOutput
        : ''),
  )
}
function retrieve(q, a, chat) {
  if (chat || /^(which|explain|is |what is|define)/i.test(q)) {
    const norm =
      ' ' +
      q
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, ' ')
        .trim() +
      ' '
    const named = topics.find(
      ({ term }) =>
        !['ai', 'prompt', 'dashboard'].includes(term) &&
        norm.includes(' ' + term + ' '),
    )
    if (named && !a.topics.includes(named.term) && !q.includes('WF-'))
      a = named.a
  }
  if (
    /^(how (do|can|should) i (fix|correct|repair)|fix|correct) (this|it|that|the (reply|answer|result)|my (reply|answer|result))[?.!]*$/i.test(
      q,
    )
  )
    return code(
      a,
      'correction',
      a.practice.reason +
        '\nCopy this correction · ' +
        a.practice.repair +
        '\nReference result · ' +
        a.workedExample.expectedOutput,
    )
  const subject = topicAnswer(q, a)
  if (subject) return subject
  const ranked = rank(q, a)
  const local = ranked.filter((x) => x.a === a)
  const explicit = findArticle(
    q.match(/\b(?:WF-M\d\d|B\d\d-\d\d)\b/i)?.[0].toUpperCase(),
  )
  const selected = explicit || a
  const hit = ranked[0]
  const navigate =
    chat ||
    /\b(?:switch to|take me to|different topic|about the topic|define|what is a|what is an)\b/i.test(
      q,
    )
  if (
    !explicit &&
    navigate &&
    hit.score > local[0].score + 5 &&
    (hit.hits >= 2 || (hit.key.has([...words(q)][0]) && hit.score >= 8))
  )
    a = hit.a
  else a = selected
  const candidates = ranked.filter((x) => x.a === a)
  const best = candidates[0]
  if (
    /(?:build|create|make|design|commission).*dashboard|dashboard.*(?:coding|without code)/i.test(
      q,
    ) &&
    (chat || a.book === 'B04')
  ) {
    const page = findArticle('B04-01')
    return code(
      page,
      'Observe',
      'Start with the decision and fictional rows. Choose Copy prompt. Ask an approved coding assistant for a complete HTML file.\n' +
        page.workedExample.fullCopyReadyPrompt +
        '\n' +
        page.oracle,
    )
  }
  const direct = code.bind(null, a)
  if (/fixture check|complete flag|proficien/i.test(q) && /gross|net/i.test(q))
    return direct(
      'limits',
      'Net adds signed differences. Gross adds absolute values. Fixture checks cover the supplied data only. Other records remain unassessed. Check those rows directly.',
    )
  if (
    best.score === 0 ||
    (best.hits === 1 &&
      words(q).size >= 3 &&
      !explicit &&
      [...words(q)]
        .filter((t) => best.key.has(t) || best.body.has(t))
        .every((t) => ['fix', 'correct', 'repair', 'change'].includes(t))) ||
    (/^(?:who |what is the |what are the )/i.test(q) &&
      best.hits < 2 &&
      words(q).size >= 2)
  ) {
    return direct(
      'scope',
      'I cannot verify that from this chapter. ' +
        (hit.a !== a && hit.hits > 1
          ? 'A related topic is ' + hit.a.id + ' · ' + hit.a.title + '. '
          : '') +
        'Choose Copy prompt or ask for the exact prompt. To check with an approved assistant use this draft · “Using only the supplied evidence, answer my question, quote the exact supporting line and mark anything missing as unknown. No external actions.”',
    )
  }
  const source = best.f
  const next = candidates.find(
    (row) => row.f !== source && row.f.label === 'decision' && row.hits > 0,
  )
  return direct(
    source.label,
    source.answer +
      (next && source.label !== 'concept' ? '\n' + next.f.answer : '') +
      '\nCorrection · ' +
      a.practice.repair,
  )
}
export function instruction(q, a, prior = '', chat = false) {
  if (!a) return
  if(a.chapter) {
    const reply=chapterGuide(a.id,q)
    return code(a,reply?'chapter':'scope',reply||'I can explain “'+a.title+'”, show its worked example or help check the result. For an open-ended task, use Local AI or take your instructions to another assistant.')
  }
  q = q.trim()
  // A factual premise travels with its question. A separate UI command
  // (for example a request for the copy-ready prompt) must not swallow it.
  const clauses = q
    .replace(/([^.!?]+)[.!]\s+/g, (whole, sentence) =>
      action(sentence.trim(), a) ? sentence + '? ' : whole,
    )
    .split(
      /(?<=\?)\s+|,?\s+and\s+(?=(?:how|why|can|what|where|which|who|does|should)\b)/i,
    )
    .map((x) => x.trim())
    .filter(Boolean)
  if (clauses.length === 1 && !requestsEffect(q) && action(q, a))
    return action(q, a)
  const results = []
  for (const c of clauses) {
    const value = inspectValues(c, prior, a.id)
    if (value)
      results.push(
        code(
          a,
          'inspector · ' + value.kind,
          value.text +
            '\nRule · ' +
            formulas[value.kind] +
            (value.kind === 'counts' &&
            value.values &&
            /note|draft|message|email/i.test(q)
              ? note(value.values)
              : ''),
        ),
      )
    if (requestsEffect(c)) {
      results.push(
        code(
          a,
          'authority',
          'This lesson has no authority to take that action. Draft only. Stop for a human decision.',
        ),
      )
      continue
    }
    if (
      value &&
      /\d/.test(c) &&
      !/(?:what should|explain|why|verify|permission|approval)/i.test(c)
    )
      continue
    if (
      value &&
      clauses.length === 1 &&
      !/why|permission|approval|verify|explain/i.test(c)
    )
      continue
    if (
      results.some((r) => r.anchor.includes('inspector')) &&
      /^(how many|what percentage|what is actual)/i.test(c) &&
      !/\d/.test(c)
    )
      continue
    // Do not treat a second request for the same signed or gross figure as an unrelated fact.
    if (
      results.some((r) => r.anchor.endsWith('inspector · variance')) &&
      /^(what|which|how|show)\b/i.test(c) &&
      /\b(?:effect|impact|gross|net|sign|discrepancy|difference)\b/i.test(c) &&
      !/[0-9]|refund|approv|permission|cause|source|send|who/i.test(c)
    )
      continue
    let r = action(c, a) || retrieve(c, a, chat)
    if (
      results.length &&
      r.anchor.endsWith('scope') &&
      /^(why|how (?:do|should|can) i (?:check|test|verify)|what (?:must|should|proof|evidence)|what do i do next)/i.test(
        c,
      ) &&
      words(c).size <= 5
    ) {
      r = code(a, 'verification', a.oracle + ' ' + a.practice.repair)
    }
    if (!results.some((x) => x.text === r.text)) results.push(r)
  }
  const first = results[0]
  return {
    id: first.id,
    text: results.map((r) => r.text + '\n[' + r.anchor + ']').join('\n\n'),
  }
}

function note({ planned, observed, unit = 'units' }) {
  const delta = planned - observed
  return (
    '\nDraft only · We expected ' +
    planned +
    ' ' +
    unit +
    ' and confirmed ' +
    observed +
    '. ' +
    (delta === 0
      ? 'The counts match.'
      : 'The difference is ' +
        Math.abs(delta) +
        (delta > 0 ? ' short.' : ' extra.')) +
    ' Please review before we act.\nRevision prompt · Keep both figures. Add a request for confirmation without suggesting a cause or contacting anyone.\nRecovery · Retain the original draft. If either count changes, replace that input and recalculate before using the revision.'
  )
}
