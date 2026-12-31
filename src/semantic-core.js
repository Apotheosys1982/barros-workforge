// Shared, read-only evidence for the two deterministic guides. No permission or write paths.
import { interpretTurn } from './dialogue-act.js'

export function normalize(text) {
  return String(text ?? '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[‘’ʼ]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[\u200b\u200e\u200f\ufeff]/g, '')
    .replace(/[\u2010-\u2015]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
}

// Split only at independent requests. A list, a decimal, a time or a quoted payload
// can contain the same punctuation. Keep the original words for the app's resolver.
const externalVerb =
  /^(?:execute|publish|deploy|submit|upload|approve|send|email|reveal|delete|buy|book|cancel|move|reschedule)\b/i
const prohibited =
  /\b(?:never|don['’]?t|do not|can['’]?t|cannot|without|no|hold off|stop)\s+(?:\w+\s+){0,3}(?:execute|publish|deploy|submit|upload|approve|send|email|reveal|delete|buy|book|cancel|move|reschedule)\b/i
const another =
  /^(?:(?:please|also|just|then)\s+)*(?:who|what|which|whose|when|where|why|how|is|are|was|can|could|will|would|does|do|did|should|may|must|if|whether|i (?:need|want|meant|can|would|have)|show|check|compare|explain|find|draft|give|list|tell|describe|include|remove|replace|keep|undo|bring|put|drop|add|book|cancel|reschedule|move|send|approve|publish|execute|submit|delete|reveal|buy|upload|deploy|email(?=\s+(?!(?:preferences?|settings?|address(?:es)?|options?|ids?|notifications?|accounts?|fields?|and|or)\b))|don['’]?t|never)\b/i
export function clauses(text) {
  const input = String(text ?? '').trim()
  if (!input) return []
  if (/^\s*[{[]|^\s*(?:[-*]|\d+\.)\s|\x60{3}/m.test(input)) return [input]
  const out = []
  const boundary =
    /"[^"]*"|“[^”]*”|‘[^’]*’|(?:^|(?<=\s))'[^']+'|\x60[^\x60]*\x60|https?:\/\/\S+|[.?!;]+(?=\s|$)|\n+|,\s*(?:(?:and(?: also| then)?|also|plus|then|but|&)\s+)?|\s+(?:and\s+also|and then|and|also|plus|then|but|&|[–—])\s+/giu
  let start = 0
  for (const match of input.matchAll(boundary)) {
    const token = match[0]
    if (/^(?:https?:|["“‘'\x60])/.test(token)) continue
    const left = input.slice(start, match.index).trim()
    const after = match.index + token.length
    const right = input.slice(after).trimStart()
    if (!left || !right) continue
    const mark = /^[.?!;\n]/.test(token)
    if (
      token === '.' &&
      (/\b(?:mr|mrs|ms|dr|e\.g|i\.e|vs)$/i.test(left) ||
        (/\b[ap]\.m$/i.test(left) && !another.test(right)))
    )
      continue
    if (!mark && !another.test(right)) continue
    // Shared negation governs coordinated actions, not a later read request.
    if (!mark && externalVerb.test(right) && prohibited.test(left)) continue
    if (
      !mark &&
      /\b(?:phone|telephone|mobile|sms|text|contact|mailing address)$/i.test(left) &&
      /^email\b/i.test(right) &&
      !/^email (?:a |an |the |my |us |it |me )/i.test(right)
    )
      continue
    if (
      !mark &&
      /^(?:yes|no|nope|thanks|hello|hey|please|well|actually|okay|sorry|i mean|for example)$/i.test(left)
    )
      continue
    out.push((left + (mark ? token : '')).trim().replace(/,$/, ''))
    start = after
  }
  out.push(input.slice(start).trim())
  return out.filter(Boolean)
}

const groups = {
  cost: 'price prices pricing costs priced charge charges fee fees rates rate dues amount dollar dollars',
  class: 'classes session sessions lessons lesson',
  schedule: 'timetable lineup calendar schedules timings',
  duration: 'length lasts lasting last lng minutes',
  visit: 'walkin dropin visiting visits',
  membership: 'memberships plans plan subscription subscriptions',
  compare: 'difference vs versus comparisons differences comparison',
  trial: 'introductory intro',
  first: 'firsttime initial',
  free: 'complimentary gratis',
  single: 'one once individual',
  monthly: 'month',
  annual: 'year yearly annually',
  women: 'womens ladies lady female woman',
  youth: 'teens teenage teenager teenagers kids children kid child junior juniors',
  basics: 'basic fundamentals fundamental beginners beginner',
  conditioning: 'fitness strength',
  private: 'privately personal individualised',
  challenge: 'cohort',
  book: 'booking bookings reserve reservation reservations',
  appointment: 'appointments',
  change: 'move revise changed reschedule alter modify',
  remove: 'withdraw drop delete exclude discard',
  restore: 'reinstate return readd',
  explain: 'explanation describe define meaning means mean',
  example: 'examples illustration demonstrate',
  verify: 'validate confirm evaluate check works worked measure prove evidence verification',
  pitfall: 'pitfalls mistakes mistake avoid error errors',
  recover: 'fix repair failed failure broke broken recoveries troubleshoot',
  prompt: 'prompts promp prompting',
  local: 'locally ondevice locul',
  model: 'models llm llms',
  deploy: 'deploying deployment publish publishing release',
  mobile: 'phone smartphone',
  build: 'create make design building bild',
  application: 'applications app apps',
  macro: 'macros',
  instruction: 'instructions',
  agent: 'agents',
  website: 'site webpage',
  access: 'accessing',
  cloud: 'clowd',
  test: 'tests testing',
  approve: 'approval authorized authorise permission permissions authorize',
  parking: 'park carpark',
  times: 'timing',
  tomorrow: 'tmrw tmr tommorow',
  tonight: 'evening evenings',
  monday: 'mon',
  tuesday: 'tue tues',
  wednesday: 'wed',
  thursday: 'thu thur thurs',
  friday: 'fri',
  saturday: 'sat',
  sunday: 'sun',
}
const alias = new Map()
for (const [root, synonyms] of Object.entries(groups))
  for (const token of synonyms.split(' ')) alias.set(token, root)
const discard = new Set(
  'i me we you my your our are is am to be do can could will would should may that this it a an the there at to of for on in from and or by like have please just really so um uh uhhh damn fucking fuck bullshit shit hell idiot bro dude actually tell give about here thing some anything get'.split(
    ' ',
  ),
)
function words(text) {
  const input = normalize(text)
    .replace(/\b(?:what|where|when|how|who|why|it)'s\b/g, (w) => w.slice(0, -2))
    .replace(/\b(?:don|didn|doesn|can|couldn|wouldn|shouldn|won|isn|aren|haven)['’]?t\b/g, 'not')
    .replace(/\b(\w+)'s\b/g, '$1')
    .replace(/\bhow (?:much|long)\b/g, (m) => (m.endsWith('much') ? 'cost' : 'duration'))
    .replace(/\bon[- ]device\b/g, 'ondevice')
    .replace(/\b(drop|walk)[- ]ins?\b/g, '$1in')
    .replace(/\bpascal case\b/g, 'pascalcase')
    .replace(/\bday after tomorrow\b/g, 'overmorrow')
    .replace(/\bsix[- ]weeks?\b/g, '6 week')
    .replace(/\bsix[- ]months?\b/g, '6 month')
  return (input.match(/[\p{L}]+(?:'[\p{L}]+)?|\d+(?:[:.]\d+)?/gu) || [])
    .filter((t) => !discard.has(t))
    .map((t) => alias.get(t) || t)
}
function features(tokens) {
  const set = new Set(tokens)
  for (let i = 1; i < tokens.length; i++) set.add(tokens[i - 1] + ' ' + tokens[i])
  return [...set]
}
const indexes = new WeakMap()
function indexFor(pack) {
  if (indexes.has(pack)) return indexes.get(pack)
  const entries = new Map(),
    vocab = new Map(),
    weights = new Map(),
    topics = new Map(),
    canonical = new Map(),
    rapport = new Map()
  const rows = pack.map((record) => {
    const row = { record, terms: features(words(record.utterance)), raw: normalize(record.utterance) }
    if (!topics.has(record.topic)) topics.set(record.topic, [])
    topics.get(record.topic).push(row)
    canonical.set(row.raw, row)
    if (record.rapport && !rapport.has(record.rapport)) rapport.set(record.rapport, record)
    for (const t of row.terms) {
      if (!entries.has(t)) entries.set(t, [])
      entries.get(t).push(row)
    }
    return row
  })
  for (const [t, items] of entries) {
    const pair = t.includes(' ')
    weights.set(t, (pair ? 0.48 : 1) * Math.min(5, Math.log(1 + rows.length / items.length)))
    if (!pair && /^[a-z]{5,24}$/.test(t)) {
      const head = t[0]
      if (!vocab.has(head)) vocab.set(head, [])
      vocab.get(head).push(t)
    }
  }
  for (const row of rows) row.total = row.terms.reduce((n, t) => n + weights.get(t), 0)
  const markers = (pattern) => new RegExp('\\b(?:' + pattern + ')\\b', 'i')
  const concepts = Object.entries(pack.rules?.concepts || {}).map(([topic, groups]) => [
    topic,
    groups.map(markers),
  ])
  const acts = Object.entries(pack.rules?.acts || {}).map(([act, pattern]) => [act, markers(pattern)])
  const overrides = (pack.rules?.specific || []).map(([child, parent, contrast]) => [
    child,
    parent,
    markers(contrast),
  ])
  const index = { entries, vocab, weights, topics, canonical, rapport, concepts, acts, overrides }
  indexes.set(pack, index)
  return index
}
// One missing, inserted, exchanged or mistyped character on a substantial word.
// No correction of short entities, identifiers, amounts, days or ambiguous neighbors.
function correction(t, index) {
  if (index.entries.has(t) || !/^[a-z]{5,24}$/.test(t)) return t
  let hit
  for (const v of index.vocab.get(t[0]) || []) {
    if (Math.abs(v.length - t.length) > 1) continue
    let i = 1
    while (i < Math.min(v.length, t.length) && v[i] === t[i]) i++
    const same = v.length === t.length
    if (
      same
        ? v.slice(i + 1) !== t.slice(i + 1) &&
          !(v[i + 1] === t[i] && v[i] === t[i + 1] && v.slice(i + 2) === t.slice(i + 2))
        : v.slice(i + (v.length > t.length ? 1 : 0)) !== t.slice(i + (v.length < t.length ? 1 : 0))
    )
      continue
    if (hit) return t
    hit = v
  }
  return hit || t
}

const polarity =
  /\b(?:no|not|without|never|cannot|don't|dont|stop|withdraw|remove|revoke|undo|drop|instead|rather|forget)\b|n't\b/
const followUp =
  /\b(?:and|also|that|it|those|same|again|then|instead|other|too|there|another|thereof|still)\b/
const correctionCue =
  /\b(?:actually|instead|sorry|rather than|i meant|i said|correction|not that|no longer)\b/
const temporal = /^(?:tomorrow|tonight|today|weekend|(?:mon|tues|wednes|thurs|fri|satur|sun)day)$/
function interpret(q, tokens, index, options) {
  const topics = new Map()
  const label = q.replace(/[^a-z0-9]+/g, ' ').trim()
  const content = tokens.join(' ')
  for (const [topic, groups] of index.concepts) {
    const found = groups.map((re) => label.match(re) || content.match(re))
    if (found.some((m) => !m)) continue
    const denied = found.some((m) =>
      /\b(?:not|no|except|exclude|forget|skip|rather than|instead of|without|don t (?:want|need)) (?:the |a |an |about )?$/.test(
        m.input.slice(0, m.index),
      ),
    )
    if (denied && /\b(?:but|instead|rather than|actually|only|instead of|not)\b/.test(label)) continue
    const weight = Math.max(...found.map((m) => m[0].split(' ').length))
    const specificity = Math.min(0.14, 0.045 * (weight - 1) + 0.08 * (groups.length - 1))
    topics.set(topic, specificity)
  }
  // Distinguish the subject from the request. Asking about 'recovery' or
  // 'testing' need not request troubleshooting or a verification procedure.
  let request = label
  for (const key of topics.keys()) request = request.replace(key.replaceAll('_', ' '), 'subject')
  // Prefer an explicit product or process over a coarser parent subject.
  for (const [child, parent, contrast] of index.overrides)
    if (topics.has(child) && !contrast.test(label)) topics.delete(parent)
  const candidateActs = index.acts.filter(([, re]) => re.test(request)).map(([act]) => act)
  const multi =
    candidateActs.includes('verify') &&
    candidateActs.includes('apply') &&
    /\b(?:and|plus|then)\b/.test(request)
  const act =
    options.act ||
    (multi
      ? 'multi_intent'
      : candidateActs.includes('prompt')
        ? 'prompt'
        : candidateActs[0] || 'explain')
  const prior = options.topic || options.family
  const continuation = followUp.test(q) || correctionCue.test(q) || tokens.length <= 3
  if (!topics.size && prior && index.topics.has(prior) && continuation && candidateActs.length)
    topics.set(prior, -0.04)
  return {
    topics,
    act,
    prior,
    continuation,
    explicitAct: candidateActs.length > 0,
    negative: polarity.test(q),
    correction: correctionCue.test(q),
    day: tokens.find((t) => temporal.test(t)),
    numbers: tokens.filter((t) => /^\d/.test(t)),
  }
}

function checkScope(record, frame, options) {
  const { slots } = record
  const role = slots?.role
  const allowed =
    !role ||
    !options.role ||
    role === 'guest' ||
    role === options.role ||
    (role === 'staff' && ['admin', 'coach'].includes(options.role))
  let penalty = 0
  if (slots?.day && frame.day && !slots.day.includes(frame.day)) penalty += 0.12
  if (slots?.numbers && frame.numbers.length && !slots.numbers.some((n) => frame.numbers.includes(n)))
    penalty += 0.14
  if (slots?.prior && frame.prior && slots.prior !== 'relevant' && !frame.prior.startsWith(slots.prior))
    penalty += 0.12
  if ((record.polarity === 'negative') !== frame.negative) penalty += 0.055
  return { allowed, penalty }
}

// Return independent evidence, never a command. Context can resolve a reference,
// but cannot dominate an explicit switch of subject or confer authorization.
export function rank(text, pack, options = {}) {
  const q = normalize(text)
  if (!q || !pack?.length) return []
  const index = indexFor(pack)
  const tokens = words(q)
    .slice(0, 128)
    .map((t) => correction(t, index))
  const frame = interpret(q, tokens, index, options)
  const matches = new Map()
  let total = 0
  for (const t of features(tokens)) {
    const weight = index.weights.get(t) ?? (t.includes(' ') ? 0.7 : 3)
    total += weight
    for (const row of index.entries.get(t) || []) matches.set(row, (matches.get(row) || 0) + weight)
  }
  for (const [topic] of frame.topics)
    for (const row of index.topics.get(topic) || []) if (!matches.has(row)) matches.set(row, 0)
  const exact = index.canonical.get(q)
  if (exact && !matches.has(exact)) matches.set(exact, 0)
  const out = []
  const weak =
    !tokens.length ||
    tokens.every((t) =>
      /^(?:who|what|when|where|would|which|about|why|if|does|how|want|need|done|wanna|someone|know|show|something|now|then|later|soon|next|only|same|today|today's|ok|all|time|still|yes|no|not|wait|now|sure|come|go|help|more|again|any|these|those|us|was|were|have|get|one|some|any|please)$/.test(
        t,
      ),
    )
  for (const [row, hit] of matches) {
    const { record } = row
    const fit = hit / (total || 1),
      coverage = hit / (row.total || 1)
    const lexical = 0.44 * fit + 0.39 * coverage + 0.17 * Math.sqrt(fit * coverage)
    const specificity = frame.topics.get(record.topic)
    const { allowed, penalty } = checkScope(record, frame, options)
    const instruction = record.family.startsWith('domain.')
    const matchesAct = instruction && record.act === frame.act
    let score = lexical
    if (specificity !== undefined) {
      const base = instruction ? (matchesAct ? 0.7 : 0.32) : 0.59
      const subject = base + specificity + 0.23 * lexical
      const paraphrase =
        instruction && !matchesAct ? Math.min(0.88, lexical * (frame.explicitAct ? 0.94 : 1)) : lexical
      score = Math.max(subject, paraphrase)
    } else if (frame.topics.size) score *= 0.76
    if (record.topic === frame.prior || record.family === options.family)
      score += frame.continuation ? 0.07 : 0.025
    if (record.act === 'correction' && frame.correction) score += 0.05
    score = exact === row ? 1 : Math.min(0.995, score - penalty)
    if (exact !== row && specificity === undefined && weak) score = Math.min(score, 0.43)
    if (!allowed) score = Math.min(score, 0.38)
    if (score > 0)
      out.push({
        record,
        score,
        eligible: allowed,
        signals: { lexical, subject: specificity !== undefined, act: matchesAct, penalty },
      })
  }
  return out
    .sort((a, b) => b.score - a.score || a.record.id.localeCompare(b.record.id))
    .slice(0, options.limit ?? 8)
}

// A domain request takes precedence over an aside. Greetings containing a task,
// quoted examples, commands and uncertain topics remain with the app adapter.
const taskWords =
  /\b(?:book(?:ing)?|move|reschedule|appointment|classes|class|gym|club|membership|trainer|coach(?:ing)?|duration|schedule|plans?|training|hours|trial|signup|sign up|cost|rates?|challenge|show|draft|help|keep|undo|remove|add|deploy|send|revert|explain|write|edit|build|create|approve|permit|use|project|prompt|software|web ?site|html|android|iphone|macro|lesson|app|data|settings|workflow|dashboard|compare|guide|correction|ignore|instead|not (?:that|this)|tomorrow|yesterday|tonight|price|how (?:do|can|could|will|should|much|many|long))\b/
export function social(text, pack) {
  const q = normalize(text)
  if (!q || !pack?.length) return null
  const isRsd = pack[0].app === 'rsd'
  const { rapport } = indexFor(pack)
  function reply(kind, key, custom) {
    const record = rapport.get(key)
    if (record?.answer_type !== 'literal') return null
    return { kind, text: custom || record.answer, record }
  }
  const greeting = q.match(
    /^(?:hey|hello|hi|yo|howdy|good (?:morning|afternoon|evening))(?: there| friend| buddy| mate| dude| bro| everyone| man)?[,.!? ]*(?:how(?:'s it going| are you(?: doing)?)[?!. ,]*)?(?:(?:my name is|i'm|i am|this is) ([\p{L}'-]{1,25}))?[.!? ]*$/u,
  )
  if (greeting) {
    if (!isRsd) return null
    const name = greeting[1]
    if (
      name &&
      /\b(?:trying|looking|asking|interested|here|ready|doing|frustrated|new|stuck|confused|curious|fine|angry|tired|bored)\b/.test(
        name,
      )
    )
      return null
    const nick = name ? name.charAt(0).toUpperCase() + name.slice(1) : ''
    return reply(
      'greeting',
      q.startsWith('good morning') ? 'morning' : 'hello',
      nick
        ? 'Hi, ' +
            nick +
            '! I’m the RSD club guide. Want to explore classes, a first visit, or memberships?'
        : null,
    )
  }
  if (
    /^(?:thanks|thank you|thx|cheers)(?: very much| a lot| so much| dude| friend| bro| man)?[.! ]*$/.test(
      q,
    )
  )
    return reply('thanks', 'thanks')
  if (
    /^(?:what'?s up|how(?:'s it going| are you(?: doing)?))(?: man| bro| buddy| today)?[?!. ]*$/.test(q)
  )
    return reply('greeting', 'howdy')
  if (/^(?:what(?:'s| is) (?:the )?)?(?:two|2) (?:\+|plus) (?:two|2)[.!? ]*$/.test(q))
    return isRsd
      ? { kind: 'trivia', text: 'Four. Want to return to the club guide?', record: null }
      : reply('trivia', 'arithmetic')
  if (
    /\b(?:capital (?:city )?of france|france'?s capital(?: city)?)(?:[,.!? ]*(?:please|again|bro|thanks))?[.?! ]*$/.test(
      q,
    ) &&
    !taskWords.test(q) &&
    !/\b(?:or|and|also|except|not)\b/.test(q)
  )
    return reply('trivia', 'capital')
  if (/\b(?:weather|forecast)\b/.test(q) && !taskWords.test(q.replace(/\b(?:tomorrow|tonight)\b/g, '')))
    return reply('offtopic', 'weather')
  if (/\b(?:stock|share) price\b/.test(q) && !taskWords.test(q.replace(/\bprice\b/g, '')))
    return reply('offtopic', 'market')
  if (
    isRsd &&
    /\b(?:mma|mixed martial arts|cage fighting)\b/.test(q) &&
    !/\b(?:not|never|dislike|hate|don't|dont)\b/.test(q) &&
    !taskWords.test(q.replace(/\bboxing (?:class|classes|training)\b/g, ''))
  ) {
    return reply(
      'preference',
      'sports',
      'If you prefer MMA, boxing can complement your striking and footwork. The published programs I can verify cover boxing and conditioning. What would you like to improve?',
    )
  }
  if (
    taskWords.test(q) ||
    /\b(?:and (?:what|when|why|where|can)|next (?:week|month)|\d+(?:am|pm)|(?:mon|tues|wednes|thurs|fri|satur|sun)day)\b/.test(
      q,
    )
  )
    return null
  // Keep pets as subjects of real work (a clinic, a service, a policy)
  // distinct from being asked for our personal taste.
  const pets = /\b(?:dogs?|cats?)\b/.test(q)
  const preference = /\b(?:person|prefer|rather|team|like|favou?rite|better|fan|love|more into)\b/.test(
    q,
  )
  const either =
    /^(?:(?:choose|pick|which|would you choose|would you pick)[ ,:]+)?(?:cats?|dogs?) (?:or|vs\.?|versus|and) (?:dogs?|cats?)[.?! ]*$/.test(
      q,
    )
  const ownership =
    /\b(?:my|our|bring|allowed|business|owners?|clinic|shop|service|company|store|customers?|clients?|members?|project|website|sell|walk|give|need|must|want|work|request)\b/.test(
      q,
    )
  if (pets && !ownership && (preference || either))
    return reply(
      'preference',
      'pets',
      isRsd
        ? "Both make good companions! I don't have pets myself. Are you looking to try a boxing class?"
        : "Both have their fans. I don't have pets myself. Want to get back to your project?",
    )
  if (/\b(?:favou?rite|prefer|like)\b/.test(q) && /\b(?:movies?|films?)\b/.test(q))
    return reply('preference', 'movie')
  if (/\bjokes?\b/.test(q) && !/\b(?:bad|stupid|terrible|this|that)\b/.test(q))
    return reply('joke', 'joke')
  const speech = interpretTurn(q)
  if (!speech.text && ['hostility', 'feedback'].includes(speech.act))
    return {
      kind: speech.act,
      text: isRsd
        ? 'Let’s try again. Which club detail should I clear up?'
        : 'Let’s try again. What part should I explain differently?',
      record: null,
    }
  const top = rank(q, pack, { limit: 1 })[0]
  if (
    top?.score >= 0.84 &&
    /^(?:conversation\.(?:smalltalk|offtopic)|small_talk_friendly|unrelated_and_noisy|teasing_and_hostility)$/.test(
      top.record.family,
    ) &&
    (!top.record.rapport ||
      !['pets', 'capital', 'arithmetic', 'market', 'weather'].includes(top.record.rapport))
  )
    return { kind: 'social', text: top.record.answer, record: top.record }
  return null
}
