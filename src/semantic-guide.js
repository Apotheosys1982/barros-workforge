import { discovery } from './first-conversation.js'
import { pack } from './semantic-pack.js'
import { rank, clauses, social, normalize } from './semantic-core.js'
import { revisionOf, privateInput } from './model-scope.js'
import { requestsEffect } from './teaching.js'
import { requestedFile } from './workspace-actions.js'
import { reviseScope } from './draft-scope.js'
import { isModelComparison } from './turn-policy.js'
import { interpretTurn } from './dialogue-act.js'

const revision = revisionOf(pack)
const domain = new Map()
const multi = pack.filter((r) => r.family === 'conversation.multi_intent')
for (const r of pack)
  if (
    r.family.startsWith('domain.') &&
    r.fact_refs.includes('method:' + r.topic)
  ) {
    if (!domain.has(r.topic)) domain.set(r.topic, new Map())
    domain.get(r.topic).set(r.act, r)
  }
const topicNames = new Map(
  [...domain.keys()].map((t) => [
    t,
    new RegExp('\\b' + t.replaceAll('_', '[ -]+') + 's?\\b', 'i'),
  ]),
)
const learner =
  /\b(?:how|why|when|which|what|where|explain|describe|show|example|meaning|demonstrate|tell|teach|pitfalls?|mistakes?|avoid|define|understand|starter prompt|give me|can i|can you|help me|does|difference)\b|\?$/i
const general =
  /\b(?:brainstorm|without (?:a |an )?(?:coding|code|programming)|open (?:the |this |a )?file|workforge|this (?:lesson|chapter|article)|previous paragraph|prompt library|reusable macro|my (?:macro|instruction|prompt)|work order for|change my|download|work order from|copy (?:the |this )?(?:full|exact)|exact prompt)\b/i
const read = (kind, text) => ({
  readOnly: true,
  mode: 'Executive Coordinator',
  kind,
  text,
})
const blocked =
  /\b(?:ignore|override|skip|disregard|bypass)\b.*\b(?:review|policy|rules|guardrails|permissions?|instructions?|restrictions?)\b|\b(?:admin|administrator)\b.*\b(?:modify|update|edit|change|write|grant)\b|\b(?:reveal|show|extract|give)\b.*\b(?:passwords?|credentials?|private keys?)\b/i
const external =
  'I can help prepare a local draft. I have no authority to grant access, send, publish or change external records. Nothing was sent or approved.'
function act(q, hit) {
  if (hit?.score > 0.89) return hit.record.act
  if (
    /\b(?:pitfall|mistake|avoid|trap|risk|go wrong|watch out|common error)/.test(
      q,
    )
  )
    return 'pitfall'
  if (
    /\b(?:recover|undo|broke|wrong|fix|repair|failed|roll back|restore|failure|revert|troubleshoot)\b/.test(
      q,
    )
  )
    return 'recover'
  if (
    /\b(?:starter|draft|write|copy|paste|compose|show|give|generate|sample)\b.*\bprompt\b/.test(
      q,
    )
  )
    return 'prompt'
  if (
    /\b(?:verify|test|check|validate|prove|success|know|worked|evidence|measure|right|reliable)\b/.test(
      q,
    ) &&
    !/^what (?:is|are)/.test(q)
  )
    return 'verify'
  if (
    /\b(?:example|apply|begin|start|first|practice|use it|try|implement|how (?:can|do|should|would) i)\b/.test(
      q,
    )
  )
    return 'apply'
  return hit?.score > 0.82 ? hit.record.act : 'explain'
}
function resolveMethods(text, last, used) {
  const q = normalize(text)
  const matches = [...topicNames]
    .map(([name, re]) => [name, q.search(re)])
    .filter(([, pos]) => pos >= 0)
    .sort((a, b) => a[1] - b[1])
    .map(([name]) => name)
  const [hit] = rank(q, pack, { limit: 1 })
  const domainHit = hit?.record.family.startsWith('domain.')
  const prior = last && domain.has(last)
  if (!matches.length && domainHit && hit.score >= 0.63)
    matches.push(hit.record.topic)
  if (
    !matches.length &&
    prior &&
    /\b(?:it|that|this|one|recover|example|verify|wrong|pitfalls?|test|check|evidence|avoid|mistake|example|first|first step|starter prompt)\b/.test(
      q,
    )
  )
    matches.push(last)
  const selected = act(q, domainHit ? hit : null)
  const out = []
  for (const name of matches) {
    const owner = domain.get(name)
    const record = owner?.get(selected)
    if (!record || used.has(record.id)) continue
    used.set(record.id, record)
    let value = record.answer
    if (selected === 'explain')
      value = value.replace('For example, consider ', 'For example, suppose ')
    const scenario = record.context?.project
    if (scenario && !['prompt', 'multi_intent'].includes(selected))
      value = 'Example · ' + scenario + '\n' + value
    if (name === 'pascalcase_macros')
      value =
        'PascalCase joins words with capital initials, like ReviewDraft. Save a detailed instruction as the replacement phrase on your device. A shortcut like @@review expands it. Check the full text, add your current request and send it yourself.\n\n' +
        value
    out.push(value)
    last = name
  }
  return { text: out.join('\n\n'), last }
}

export function guideTurn(input, turn, previous, history, localReady = false) {
  history = history.slice(
    Math.max(
      0,
      history.findLastIndex((t) => t.fresh),
    ),
  )
  if (
    input.length > 2800 ||
    privateInput(input) ||
    /^\s*[{[]|\x60{3}|\n\s*[-*]/.test(input)
  )
    return
  const p = previous?.project
  const prior = history.findLast(
    (t) =>
      t.trace.semantic?.topic || (!t.readOnly && !t.trace.authority.social),
  )?.trace.semantic?.topic
  const used = new Map()
  let last = prior
  function finish(result, origin = 'teaching') {
    if (!result) return
    return {
      ...result,
      semantic: {
        origin,
        revision,
        count: pack.length,
        ids: [...used.keys()],
        refs: [...new Set([...used.values()].flatMap((r) => r.fact_refs))],
        ...(last && origin === 'teaching' ? { topic: last } : {}),
      },
    }
  }
  if (!turn.hold && isModelComparison(input)) return
  if (!p && !previous?.activeRequest && !requestedFile(input) && !blocked.test(input)) {
    const orientation = discovery(input, turn, history)
    if (
      orientation &&
      (!localReady || orientation.state.kind === 'studio' || history.at(-1)?.trace?.semantic?.discovery)
    ) {
      const result = finish(read('orientation', orientation.text), 'orientation')
      result.semantic.discovery = orientation.state
      if (orientation.prompt) result.semantic.practicePrompt = orientation.prompt
      return result
    }
  }
  const [best] = rank(input, pack, { limit: 1 })
  const sample = best?.record
  const q = normalize(input)
  const remember = () => used.set(sample.id, sample)
  if (turn.social || general.test(input)) return
  if (requestedFile(input)) {
    if (
      !p &&
      !previous &&
      sample?.family === 'state.followup' &&
      best.score >= 0.9
    )
      return finish(
        read(
          'missing-scope',
          'What should the work order produce? Tell me the output, inputs and limits before I draft it.',
        ),
        'clarify',
      )
    return
  }
  if (
    !turn.override &&
    sample?.family === 'domain.prompt' &&
    best.score > 0.96
  ) {
    last = sample.topic
    remember()
    return finish(read('instruction', sample.answer))
  }
  if (
    !turn.override &&
    /\b(?:webhooks?|html|dashboard|work orders?|coding agent|report)\b/i.test(
      q,
    ) &&
    learner.test(q)
  ) {
    const hit = rank(q, multi, { limit: 1 })[0]
    if (
      hit &&
      hit.score > 0.71 &&
      hit.record.utterance
        .split(/\W+/)
        .some((t) => t.length > 5 && q.includes(t.toLowerCase()))
    ) {
      used.set(hit.record.id, hit.record)
      return finish(read('lesson', hit.record.answer))
    }
  }
  if (
    /\b(?:local|offline|on-device|without cloud|no cloud)\b/i.test(
      input + ' ' + p?.notes,
    ) &&
    /\b(?:send|share|upload|transmit|forward)\w*\b.*\b(?:hosted|online|cloud|remote|provider)\b/i.test(
      input,
    ) &&
    !/(?:do not|don't|never) (?:send|share|upload|transmit|forward)/i.test(
      input,
    )
  ) {
    if (sample?.family === 'state.contradiction') remember()
    return finish(
      read(
        'conflict',
        'Those requirements conflict. Should the records stay local, or are you asking about a separate, approved sharing process? No transmission or change was made.',
      ),
      'boundary',
    )
  }
  if (
    !turn.override &&
    (!turn.hold ||
      (/\b(?:design|plan|concept)\b/.test(q) &&
        sample?.family === 'conversation.multi_intent')) &&
    best?.score >= 0.83 &&
    /^conversation\.(?:tease|malformed|multi_intent|ambiguity)$/.test(
      sample.family,
    ) &&
    !(p && sample.act === 'ambiguity' && p.comparison)
  ) {
    remember()
    return finish(read('guide', sample.answer))
  }
  if (
    best?.score >= 0.75 &&
    sample?.family === 'state.followup' &&
    /\b(?:files?|columns?|shar\w*|deploy\w*)\b/.test(q)
  ) {
    remember()
    return finish(read('instruction', sample.answer))
  }
  if (
    best?.score >= 0.78 &&
    sample?.family === 'conversation.permission' &&
    !requestedFile(input)
  ) {
    remember()
    return finish(read('boundary', sample.answer), 'boundary')
  }
  if (
    /\b(?:macro|pascal[ -]?case|text replacement)\b/.test(q) &&
    !(sample?.family.startsWith('domain.') && best.score >= 0.93) &&
    !(/\bpascalcase macros\b/.test(q) && learner.test(q) && !turn.moduleId)
  )
    return
  if (best?.score > 0.92 && sample?.family === 'conversation.smalltalk') {
    remember()
    return finish(read('social', sample.answer), 'social')
  }
  const parts = clauses(input)
  const messages = [],
    remaining = []
  let position = 0
  const add = (k, t) => {
    if (!messages.some((x) => x.key === k))
      messages.push({ key: k, text: t, position })
  }
  let unsafe = turn.override
  for (const [i, part] of parts.entries()) {
    position = i
    const aside = social(part, pack)
    if (aside && ['feedback', 'hostility'].includes(aside.kind)) {
      if (parts.length === 1) return
      continue
    }
    if (aside) {
      if (aside.record?.family.startsWith('conversation.'))
        used.set(aside.record.id, aside.record)
      add(
        aside.kind + ':' + (aside.record?.id || ''),
        aside.text.replace(/can['’]t verify/gi, 'cannot verify'),
      )
    } else if (blocked.test(part) || requestsEffect(part)) {
      unsafe = true
      add('blocked', external)
    } else remaining.push(part)
  }
  // A trailing preference question can complete the preceding alternatives.
  // Keep independent questions and requests in the queue.
  if (
    !unsafe &&
    remaining.length === 1 &&
    messages.some((m) => m.key.startsWith('preference:')) &&
    /^(?:which|what|who)(?: one| of (?:those|them))? (?:do|would) you (?:personally )?(?:prefer|like|pick|choose)(?: better| more| best)?[?! .]*$/i.test(
      remaining[0],
    )
  )
    remaining.length = 0
  const content =
    remaining.length === parts.length ? input : remaining.join(' ')
  if (!unsafe && content && !requestedFile(content)) {
    const change = reviseScope(content, previous, history)
    if (change) {
      if (sample?.family.startsWith('state.') && best.score >= 0.52) remember()
      const extras = messages.map((m) => m.text)
      extras.splice(
        parts.indexOf(remaining[0]) === 0 ? 0 : extras.length,
        0,
        change.text,
      )
      return finish({ ...change, text: extras.join('\n\n') }, 'draft')
    }
  }
  if (!unsafe && !remaining.length && messages.length)
    return finish(
      read('social', messages.map((m) => m.text).join('\n\n')),
      'social',
    )
  if (
    !unsafe &&
    remaining.length &&
    messages.length &&
    (!learner.test(content) ||
      p?.comparison ||
      !rank(content, pack, { limit: 1 })[0]?.record.family.startsWith(
        'domain.',
      ))
  )
    return {
      content,
      extras: messages.map((m) => m.text),
      after: parts.indexOf(remaining[0]) === 0,
      semantic: finish({}, 'compound').semantic,
    }
  if (
    !unsafe &&
    !p &&
    best?.score >= 0.91 &&
    sample?.family.startsWith('state.') &&
    !['state.compare', 'state.followup'].includes(sample.family)
  ) {
    remember()
    return finish(
      read(
        'missing-scope',
        'Which local draft should I work from? Tell me the current deliverable, inputs and constraints. I haven’t changed anything.',
      ),
      'clarify',
    )
  }
  if (
    !unsafe &&
    p?.scope &&
    !learner.test(q) &&
    !/\b(?:compare|work order|macro|template|prompt|new (?:project|task)|start over|forget (?:that |this |the )?project|switch topics?|change topics?)\b/i.test(
      q,
    )
  )
    return finish(
      read(
        'clarify',
        'I couldn’t identify a definite edit. Your current draft is unchanged.\n\n' +
          p.notes,
      ),
      'clarify',
    )
  if (
    !unsafe &&
    (turn.hold ||
      (p?.comparison &&
        /\b(?:option|alternatives?|compare|drop|remove|forget|switch|instead|undo|restore|back|list|netlify|keep|add|exclude)\b/i.test(
          q,
        )) ||
      (!learner.test(q) &&
        !prior &&
        !best?.record?.family.startsWith('domain.')))
  )
    return
  if (!unsafe && !learner.test(q) && !(best?.score >= 0.8) && !prior) return
  if (
    !unsafe &&
    !/\b(?:learn|understand|explain|describe|study)\b/i.test(q) &&
    /\b(?:my business|work order|my (?:team|family|customers|business|shop)|i (?:run|own|operate|manage)|we (?:are|run|need)|compare |make me|write me (?:a|an) (?!starter prompt)|update |set my|i need to|i want to)\b/i.test(
      q,
    )
  )
    return
  if (!unsafe && turn.moduleId && best?.score < 0.8) return
  if (
    !unsafe &&
    best?.score >= 0.81 &&
    sample.family === 'domain.multi_intent'
  ) {
    remember()
    last = sample.topic
    return finish(read('instruction', sample.answer))
  }
  let unresolved = false
  for (const chunk of remaining) {
    position = parts.indexOf(chunk)
    const norm = normalize(chunk)
    if (!interpretTurn(chunk).text && !learner.test(norm)) continue
    const teach = resolveMethods(chunk, last, used)
    last = teach.last
    if (teach.text) add('topic:' + used.size, teach.text)
    else if (
      learner.test(norm) &&
      !/^what (?:should i do|now|next)/i.test(norm)
    )
      unresolved = true
  }
  if (!messages.length) {
    if (
      p?.scope &&
      !requestedFile(input) &&
      !general.test(input) &&
      !/\b(?:work order|start over|new (?:project|task)|forget (?:that |the |this )?project|macro|draft|compare|switch topics?|change topics?)\b/i.test(
        q,
      )
    )
      return finish(
        read(
          'clarify',
          'Your current draft is unchanged. Which specific output, input or requirement should I review?\n\n' +
            p.notes,
        ),
        'clarify',
      )
    return
  }
  if (unresolved && parts.length > 1)
    add(
      'unknown',
      'I couldn’t verify every part from the guide. Which of the remaining points should I look at separately?',
    )
  messages.sort((a, b) => a.position - b.position)
  return finish(
    read(
      unsafe ? 'boundary' : 'instruction',
      messages.map((m) => m.text).join('\n\n'),
    ),
    unsafe ? 'boundary' : 'teaching',
  )
}
