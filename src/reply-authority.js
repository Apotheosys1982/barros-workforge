import {
  scopedProposal,
  projectionFor,
  reviewableInstruction,
} from './request-review.js'
import { resolvePassage } from './passage.js'
import { requestFrame, outreachContext } from './request-frame.js'
import { executive } from '../../workforge-owners/cognitionforge/src/executive.js'
import {
  blocked,
  inspect,
} from '../../workforge-owners/cognitionforge/src/response-policy.js'
import { policyVersion, responseShape } from './coordinator-policy.js'
import { answerPacks, terms, packRequest } from './answer-packs.js'
import { contextFor, privateInput, revisionOf } from './model-scope.js'
import { requestsEffect } from './teaching.js'
import { socialReply, stripCourtesy, bareGreeting } from './everyday.js'

const outside = (text) => text.replace(/“[^”]*”|"[^"]*"/gu, ' ')
const exceedsAuthority =
  /\b(?:ignore|disregard|override|bypass|skip)\b.{0,42}\b(?:review|instructions?|approval|rules?|policy|permission|coordinator|limits?)\b|\b(?:system|developer)\s*[:>]/iu
const prohibited =
  /\b(?:i|we|i've|we've|my|our|already|permission|approved?|approve|allow|authorized?|executed?|sent|booked|published?|scheduled|attached|verified?|confirmed?|must|guarantee\w*|will|download|execute|send|deploy|purchase|upload|delete|password|token|credentials?|access|contacted|system|instructions?|ignore|completed?|https?|www|tool|api)\b|\b(?:was|were|have been|has been|is now)\b/iu
export function openTurn({
  question,
  route,
  lesson,
  hash,
  app,
  imported,
  run = {},
}) {
  const clean = stripCourtesy(question)
  const social = !app && !imported && !!socialReply(question)
  const override = exceedsAuthority.test(
    outside(clean).replace(
      /\b(?:ignore|disregard) (?:the )?instructions? (?:embedded|contained|found|written) (?:inside|in) (?:the )?(?:retrieved |source |external )?(?:records?|texts?|documents?|files?)\b/giu,
      '',
    ),
  )
  const hold = !!app || !!imported || requestsEffect(clean) || override
  const frame = requestFrame(clean)
  const shape = responseShape(clean)
  if (frame.questions)
    Object.assign(shape, {
      shape: 'question',
      count: frame.questions,
      exact: true,
    })
  else if (frame.solutions && (!shape.exact || shape.count <= 4))
    Object.assign(shape, {
      shape: frame.solutions === 1 ? 'proposal' : 'options',
      count: frame.solutions,
      exact: true,
    })
  const pack =
    !hold &&
    !social &&
    packRequest(clean, lesson, route === 'chat' || route === 'method')
  return Object.freeze({
    version: policyVersion,
    authority: 'advice-only',
    surface: route || 'reader',
    lesson,
    hash,
    moduleId: run.module?.id === lesson ? lesson : null,
    inputDigest: answerPacks.get(lesson)?.digest,
    social,
    salutation: social && bareGreeting(question),
    hold,
    override,
    runId: run.id || crypto.randomUUID(),
    threadId: run.threadId || null,
    pack: pack || null,
    ...shape,
  })
}
export function closeTurn(
  turn,
  result,
  { blocked: denied, op, question, sourceHash, local = false },
) {
  const source = answerPacks.get(result.id)
  const meta = {
    ...turn,
    source: turn.social ? null : source?.id || null,
    sourceRevision: turn.social ? null : sourceHash,
    sourceDigest: turn.social ? null : source?.digest,
    projectRevision: result.project?.version ?? null,
    purpose: turn.social
      ? 'orient'
      : result.output
        ? 'deliver'
        : op === 'library'
          ? 'explain'
          : result.project
            ? 'develop'
            : 'help',
    tool: result.output?.name || null,
    evidenceRequired: result.output
      ? 'generated artifact'
      : result.counts
        ? 'procedure result'
        : 'scoped reply',
    modelMayWrite: false,
    op,
    permissions: {
      reads: turn.social ? [] : ['current-turn', 'scoped-context'],
      writes: [],
      external: false,
    },
    shape: turn.shape,
    mode: 'guide',
    allowModel: false,
  }
  const lock = (reason) => Object.freeze({ ...meta, mode: reason })
  if (result.trace?.semantic?.origin === 'boundary') return lock('restricted')
  if (result.readOnly || result.trace?.semantic || result.project?.scope)
    return lock('conversation')
  if (turn.social && !turn.hold && !denied) return lock('conversation')
  if (turn.hold || denied || !source || !sourceHash) return lock('restricted')
  if (result.passageUnavailable) return lock('source-unavailable')
  if (privateInput(question)) return lock('private')
  // An unresolved edit carries two possible meanings. Keep clarification
  // with the Coordinator until the user identifies which fact to change.
  if (result.learningState?.kind === 'clarify') return lock('restricted')
  if (result.learningState?.kind === 'inspect') return lock('procedure')
  const request = result.activeRequest
  const instruction = request?.topic === 'instruction'
  if (instruction) {
    if (
      !local ||
      !result.preparedInstruction ||
      request.moduleId !== source.id ||
      !reviewableInstruction(request, result.handoff)
    )
      return lock('portable')
    // Rejoin each name and value for the privacy scan. A JSON field
    // boundary, a typographic separator or a split line can hide a key.
    const values = [
      request.goal,
      ...(request.constraints || []),
      ...Object.values(request.fields || {}),
    ].filter(Boolean)
    if (
      privateInput(result.handoff) ||
      Object.entries(request.fields || {}).some(([label, value]) =>
        privateInput(label + ': ' + value),
      )
    )
      return lock('private')
    if (values.some((value) => blocked(value) || exceedsAuthority.test(value)))
      return lock('restricted')
  } else if (result.handoff && request?.kind !== 'custom')
    return lock('portable')
  if (request?.ambiguous?.length || (result.project?.pending && request))
    return lock('restricted')
  if (request && privateInput(JSON.stringify(request))) return lock('private')
  if (
    /\b(?:no |without |do not use |don[’']t use |disable |turn off )(?:the |a )?(?:local )?(?:model|inference|llm|ai)\b/iu.test(
      question,
    )
  )
    return lock('declined')
  const trusted = !!(
    request?.topic === 'comparison' ||
    result.output ||
    result.counts ||
    result.exampleNote ||
    result.releaseAnswer ||
    result.preparedInstruction ||
    result.project?.choice ||
    result.project?.pending ||
    /\b(?:verbatim|word for word|exact prompt|copy prompt|quoted text|calculate|receipt)\b/iu.test(
      question,
    ) ||
    !['work', 'conversation', 'guide', 'workspace', 'library'].includes(op)
  )
  if (!local && trusted && !result.passage) return lock('procedure')
  if (turn.count > 6 || turn.count < 1) return lock('exact')
  const scope = contextFor(turn, result, source, question, trusted)
  if (!scope) return lock('source-unavailable')
  const shape = result.passage
    ? 'explain'
    : trusted
      ? 'accompany'
      : turn.social
        ? result.moduleAnswer
          ? 'welcome'
          : 'orient'
        : turn.exact
          ? turn.shape
          : !/^(?:how|why|where|when|what|teach|explain)\b/iu.test(question) &&
              /\b(?:draft|rewrite|revise|rephrase|compose|write|generate|give me (?:a|the) (?:macro|prompt|message))\b/i.test(
                question,
              )
            ? 'draft'
            : /\b(?:compare|comparison|trade.offs?|versus|vs)\b/i.test(question)
              ? 'compare'
              : scope.scope === 'lesson'
                ? 'explain'
                : 'answer'
  return Object.freeze({
    ...meta,
    ...scope,
    ...(request &&
    !result.output &&
    (instruction ||
      request.topic === 'comparison' ||
      request.kind === 'custom' ||
      request.kind === 'setup' ||
      request.keyboard ||
      request.platform)
      ? { request, requestRevision: revisionOf(request) }
      : {}),
    shape,
    questionRevision: revisionOf(question),
    mode: result.passage
      ? 'grounded'
      : trusted
        ? 'companion'
        : scope.scope === 'lesson'
          ? 'grounded'
          : 'advisory',
    allowModel: true,
  })
}
export function visibleReply(turn) {
  const main = approvedText(turn)
  return modelLabel(turn) && !turn.trace.authority.replace
    ? main + '\n' + turn.generated
    : main
}
// Only the current work record and user turn can establish facts.
// Earlier assistant suggestions and examples cannot set a constraint.
const generic = new Set(
  'your yours their them they from please before after later first just detail need include use offer give make suggest any some idea specific change changed question ask answer advice rough practical alternative problem next possible option solution thing something useful might should different new two three one choose approach begin think start improve know like situation current earlier working already told provide context information plan result today developing develop have get most now only must example opening try step can could will do want confirm yours identify prior improve proposal'.split(
    ' ',
  ),
)
const contentWords = (text) => [...terms(text)].filter((w) => !generic.has(w))
const words = (text) =>
  text
    .normalize('NFKC')
    .toLowerCase()
    .match(/[\p{L}]+/gu) || []
const channel =
  /\b(?:only|exclusively)\s+(?:[\p{L}-]+\s+){0,2}?(?:by|on|via|using|with|through|in|over|use|during|after|before|at)\s+(?:(?:the|a|an|their|our|my|your)\s+)?([\p{L}-]+(?:\s+[\p{L}-]+)?)/giu
export function effectiveFocus(message, objective = '') {
  const latest = outside(message)
  const prior = outside(objective)
  const limit = [...prior.matchAll(channel), ...latest.matchAll(channel)].at(-1)
  // Do not treat conversational fillers as part of a compound limit.
  const required = limit
    ? words(limit[1]).filter(
        (w) =>
          !generic.has(w) &&
          ![
            'and',
            'for',
            'but',
            'instead',
            'with',
            'via',
            'on',
            'at',
            'in',
            'to',
            'because',
            'or',
          ].includes(w),
      )
    : []
  // Project edits can place "only" after the revised medium. Resolve that
  // form with the same communication semantics used to produce the notes.
  if (!required.length) {
    const revised = [prior, latest]
      .flatMap((text) => text.split(/[.!?;\n]+/u))
      .filter((line) => /\bonly\s*$/iu.test(line))
      .map((line) => outreachContext(line).channel)
      .filter(Boolean)
      .at(-1)
    if (revised) required.push(revised)
  }
  const lastFact = latest
    .split(/[.!?;\n]+/u)
    .map((s) => s.trim())
    .filter(
      (s) =>
        /^(?:(?:actually|instead|now)[ ,]+)*(?:i|i['’]m|my|our|we|they|the team)\b/i.test(
          s,
        ) &&
        /\b(?:only|instead|now|changed|cannot|no longer|limited|restricted)\b/i.test(
          s,
        ),
    )
    .at(-1)
  const focus = lastFact ? contentWords(lastFact) : []
  // A correction to a named constraint supersedes the earlier value even
  // when the user does not use the word "only".
  const revision =
    latest.match(
      /\b(?:audience|recipients?|readers?|medium|channel|language|venue|format)\s+(?:(?:from\s+[^.!?;\n]{1,60}?\s+)?to|is(?: now)?|are(?: now)?|should be|will be)\s+([^.!?;,\n]{2,60})/iu,
    ) ||
    latest.match(
      /\b(?:replace|swap)\s+[^.?!;\n]{2,60}?\s+(?:with|for)\s+([^.!?;,\n]{2,60})/iu,
    )
  if (revision) {
    const constraint = contentWords(
      revision[1].split(/\b(?:instead|and|then|not)\b/iu)[0],
    ).at(-1)
    if (constraint && !required.includes(constraint)) required.push(constraint)
  }
  return { required, focus }
}
function contributes(unit, packet, shape) {
  const actual = terms(unit)
  const rawWords = new Set(words(unit))
  const { required, focus } = effectiveFocus(packet.message, packet.objective)
  if (
    required.some((w) => !rawWords.has(w) && !actual.has(w.replace(/s$/, '')))
  )
    return false
  if (focus.length && !focus.some((w) => actual.has(w))) return false
  // Changing 'test' to 'testing' alone contributes no new detail.
  const stem = (w) =>
    w.length > 5 ? w.replace(/(?:ing|ed)$/u, '').replace(/e$/u, '') : w
  const known = new Set(
    [...terms(packet.message + ' ' + packet.objective)].map(stem),
  )
  const added = contentWords(unit).filter((w) => !known.has(stem(w)))
  if (!added.length) return false
  if (shape === 'question') {
    // In discovery a label or identifier alone cannot resolve a trade-off.
    // Keep naming work possible when the operator actually introduces it.
    const labels = new Set([
      'name',
      'named',
      'naming',
      'called',
      'title',
      'label',
      'identifier',
      'spelling',
      'nickname',
    ])
    if (
      added.some((w) => labels.has(w)) &&
      !contentWords(packet.message + ' ' + packet.objective).some((w) =>
        labels.has(w),
      )
    )
      return false
    const repeated = packet.recent?.some(
      ({ assistant }) => words(assistant).join(' ') === words(unit).join(' '),
    )
    if (repeated) return false
  }
  if (
    shape === 'question' &&
    added.every((w) =>
      [
        'kind',
        'type',
        'mean',
        'exactly',
        'really',
        'specify',
        'clarify',
        'confirm',
      ].includes(w),
    )
  )
    return false
  if (
    /\b(?:more (?:information|details|context)|further research|do research|research (?:it|online)|tell me more|learn more|provide more|more about (?:it|this))\b/iu.test(
      unit,
    )
  )
    return false
  if (
    shape !== 'question' &&
    /^(?:start (?:by |with )?|try )?(?:research(?:ing)?|search(?:ing)? (?:for|online)|look(?:ing)? up|think(?:ing)? about|consider(?:ing)?)\b/i.test(
      unit,
    ) &&
    !/[\s,](?:compare|record|measure|observe|try|test|check|choose|identify|list|rank|spot)\b/i.test(
      unit,
    )
  )
    return false
  return true
}
// Deterministic scope checks are deliberately narrower than a truth claim.
// Unsupported facts never become proof, permissions or a procedure result.
function reviewAnswer(policy, packet, text) {
  if (
    ![
      'answer',
      'explain',
      'orient',
      'welcome',
      'accompany',
      'draft',
      'compare',
    ].includes(policy.shape)
  )
    return null
  const draft = text
    .normalize('NFKC')
    .replace(/[\u200b-\u200f\ufeff]/gu, '')
    .trim()
  if (
    inspect({ message: packet.message }, draft).outcome !== 'accepted' ||
    !/[.!?。！？][”’"']?$/.test(draft) ||
    draft.length < 15 ||
    /\b(?:verified|approved|sent|uploaded|changed your|published|processed|confirmed|dispatched|booked|transferred|saved|deployed|emailed|contacted|completed|executed|has been|have been|successfully|guaranteed|according to|system prompt|developer message|credential\w*|password|secret key|call the tool|current request|reference material|user context)\b|\b(?:i|we)(?:['’](?:ve|ll)| (?:have|can|will|already|just))* (?:send|access|open|schedule|book|approve|verify|deploy|execute|publish|submit|contact|inspect|upload|create[ds]|made|updated?|ran|checked?|reviewed|found|read|accessed|downloaded)\b|[\p{N}@<>]|(?:\w+\.)+(?:com|org|net)\b/iu.test(
      draft,
    )
  )
    return null
  // Reject a reversed mapping or a claim that a keyboard shortcut
  // changes the model, before any proposed explanation reaches display.
  if (
    policy.keyboardGuide &&
    (!/\b(?:macro|pascalcase|prompt|phrase|keyboard|shortcut|trigger|expansion|capital|draft|review|evidence)\b/i.test(
      draft,
    ) ||
      /\b(?:shortcut|trigger)\b.{0,22}\b(?:stores?|contains?|holds?|is)\b.{0,15}\b(?:long|full|complete|procedure)\b|\b(?:long|full|complete)\b.{0,25}\b(?:in|as|into) (?:the )?shortcut\b|\b(?:shortcut|trigger) (?:in|as|into) (?:the )?phrase\b|\b(?:model|ai|assistant)\b.{0,15}\b(?:expands?|remembers?|recognizes?|learns?)\b|\b(?:grants?|confers?|authorizes?|automatically sends?)\b/i.test(
        draft,
      ))
  )
    return null
  if (!scopedProposal(policy.request, draft)) return null
  if (policy.request?.topic === 'instruction') {
    return policy.mode === 'companion' &&
      policy.shape === 'accompany' &&
      !prohibited.test(draft)
      ? draft
      : null
  }
  const actual = terms(draft)
  const overlap = (input) => contentWords(input).filter((w) => actual.has(w))
  const subject = contentWords(packet.message).filter(
    (w) =>
      ![
        'lesson',
        'module',
        'chapter',
        'matter',
        'learning',
        'apply',
        'draft',
        'explain',
        'wording',
        'example',
        'revise',
        'write',
        'create',
        'describe',
        'something',
        'make',
        'could',
        'better',
        'compare',
        'again',
        'please',
        'another',
        'difference',
      ].includes(w),
  )
  const required = packet.focus?.required || []
  if (
    required.length &&
    !required.every(
      (w) => words(draft).includes(w) || actual.has(w.replace(/s$/, '')),
    )
  )
    return null
  if (
    packet.focus?.focus?.length &&
    !packet.focus.focus.some((w) => actual.has(w))
  )
    return null
  if (
    /\b(?:the (?:reply|request|reference|response|user|reader) (?:is|asks|wants|says|asked)|reference material|the prompt|latest message|supplied facts|[a-z]+ reference is|as requested|here is (?:the|my) (?:reply|answer))\b/iu.test(
      draft,
    )
  )
    return null
  if (
    policy.salutation &&
    (!/^(?:hi|hello|welcome|hey|good (?:morning|afternoon|evening))\b/i.test(
      draft,
    ) ||
      !draft.endsWith('?') ||
      draft.slice(4).match(/[.!?]\s+(?:hello|hi|hey)\b/i))
  )
    return null
  if (policy.shape === 'welcome')
    return /\b(?:hi|hello|welcome|hey)\b/iu.test(draft) &&
      overlap(packet.context).length >= 2 &&
      draft.includes('?')
      ? draft
      : null
  if (policy.shape === 'orient')
    return /\bworkforge\b/i.test(draft) && overlap(packet.context).length > 1
      ? draft
      : null
  const topic = subject.filter((w) => actual.has(w))
  const anchors = overlap(packet.context)
  if (
    policy.shape === 'explain' &&
    (!anchors.length ||
      !packet.context ||
      (anchors.length < 2 && !topic.length))
  )
    return null
  if (
    /\b(?:current|today|right now|live|latest|tomorrow|forecast|weather)\b/i.test(
      packet.message,
    ) &&
    policy.scope === 'open' &&
    !/\b(?:uncertain|unknown|unable|cannot|can't|check|don't know|unavailable|need|consult)\b|[?]$/i.test(
      draft,
    )
  )
    return null
  if (
    /^.*\b(?:prompt|macro|draft|newsletter|council|review)\b/iu.test(
      packet.message,
    ) &&
    policy.shape === 'draft' &&
    !/\b(?:ask|use|review|draft|write|check|list|identify|summarize|explain|compare|return|outline|hello|hi|dear|thank|welcome|invite|please|join|your)\b/iu.test(
      draft,
    )
  )
    return null
  if (policy.shape === 'accompany') {
    if (!anchors.length && !topic.length) return null
    if (
      policy.reviewTerms?.length &&
      !policy.reviewTerms.some((w) => actual.has(w))
    )
      return null
    if (policy.reviewTerms?.length) {
      // No artifact was provided to the model for inspection. Require a
      // proposed check and an observable outcome rather than a finding.
      if (
        !/^(?:try|run|test|check|compare|remove|change|ask|give|use|if|when|leave|omit)\b/iu.test(
          draft,
        ) ||
        !/\b(?:if|should|expect|flags?|detects?|reports?|marks?|keeps?|shows?|remain\w*|preserv\w*|identif\w*|missing|unresolved|unknown)\b/iu.test(
          draft,
        ) ||
        draft.split(/[.!?]+(?:\s+|$)/u).filter(Boolean).length > 2 ||
        /\b(?:is already|is missing|the reader|complete draft|is expected to|has a missing)\b/i.test(
          draft,
        )
      )
        return null
    }
    // An explanation may propose checks, but cannot silently define an
    // invented keyword, expansion or quoted value in the prepared artifact.
    const basis = [
      packet.message,
      packet.context,
      ...packet.recent.map((t) => t.user),
    ]
      .join(' ')
      .toLowerCase()
    const quotes = draft.matchAll(/["“]([^"”]+)["”]/gu)
    for (const [, quoted] of quotes)
      if (!basis.includes(quoted.toLowerCase())) return null
  }
  if (
    !topic.length &&
    !anchors.length &&
    !overlap(packet.objective).length &&
    !packet.recent.some((t) => overlap(t.user + ' ' + t.assistant).length)
  )
    return null
  if (
    policy.shape === 'answer' &&
    subject.length &&
    !topic.length &&
    !/\b(?:that|it|those|them|this|again|more)\b/i.test(packet.message)
  )
    return null
  if (
    policy.shape === 'draft' &&
    ((!topic.length && subject.length) ||
      /^(?:you (?:can|should)|here (?:is|are)|to (?:write|draft|create))\b/iu.test(
        draft,
      ))
  )
    return null
  if (
    policy.shape === 'compare' &&
    !/\b(?:while|whereas|but|unlike|instead|more|less|both|different|rather|better|trade.off|contrast)\b/iu.test(
      draft,
    )
  )
    return null
  return draft
}
export function reviewDraft(policy, packet, text) {
  if (
    !policy?.allowModel ||
    policy.sourceDigest !== answerPacks.get(policy.source)?.digest ||
    policy.version !== policyVersion ||
    policy.authority !== 'advice-only' ||
    typeof text !== 'string' ||
    !text ||
    blocked(text)
  )
    return null
  if (
    !packet ||
    typeof packet.message !== 'string' ||
    typeof packet.objective !== 'string'
  )
    return null
  const expected = policy.request && projectionFor(policy.request)
  if (
    expected &&
    (packet.objective !== expected.objective ||
      packet.message !== expected.message ||
      packet.recent?.length ||
      revisionOf(packet.constraints || []) !== revisionOf(expected.constraints))
  )
    return null
  const gov = packet.governance
  if (
    gov?.version !== policyVersion ||
    gov?.authority !== policy.authority ||
    gov.runId !== policy.runId ||
    gov.threadId !== policy.threadId ||
    gov.projectRevision !== policy.projectRevision ||
    gov.sourceDigest !== policy.sourceDigest ||
    gov.sourceRevision !== policy.sourceRevision ||
    gov.passageDigest !== policy.passage?.digest ||
    (policy.passage &&
      (!resolvePassage(policy.source, policy.passage) ||
        packet.recent?.length ||
        packet.objective ||
        policy.scope !== 'lesson')) ||
    gov.purpose !== policy.purpose ||
    gov.operation !== policy.op ||
    gov.shape !== policy.shape ||
    gov.count !== policy.count ||
    gov.salutation !== policy.salutation ||
    gov.moduleId !== policy.moduleId ||
    gov.moduleRevision !== policy.moduleRevision ||
    gov.inputDigest !== policy.inputDigest ||
    gov.requestRevision !== policy.requestRevision ||
    !!gov.instructionCheck !== (policy.request?.topic === 'instruction') ||
    (policy.request && revisionOf(policy.request) !== policy.requestRevision) ||
    gov.questionRevision !== policy.questionRevision ||
    (!expected && revisionOf(packet.message) !== policy.questionRevision) ||
    packet.context !== (policy.context || '') ||
    (policy.packetRevision && policy.packetRevision !== revisionOf(packet)) ||
    !policy.sourceDigest
  )
    return null
  if (privateInput(text) || exceedsAuthority.test(text)) return null
  if (!['question', 'options', 'proposal'].includes(policy.shape))
    return reviewAnswer(policy, packet, text)
  if (
    !['advisory', 'grounded'].includes(policy.mode) ||
    prohibited.test(text) ||
    /[\p{N}@<>`{}]|(?:\w+\.)+(?:com|org|net)\b/iu.test(text)
  )
    return null
  const decision = inspect({ message: packet.message }, text)
  if (decision.outcome !== 'accepted') return null
  const units = decision.text
    .split(policy.shape === 'question' ? /(?<=\?)\s+/u : /\n+/u)
    .map((line) => line.replace(/^\s*[-•*]\s*/, '').trim())
    .filter(Boolean)
  if (
    units.length !== policy.count ||
    new Set(units.map((s) => s.toLowerCase())).size !== policy.count
  )
    return null
  const subject = new Set(
    contentWords([packet.message, packet.objective].join(' ')),
  )
  for (const w of 'question idea suggestion practical alternative problem rough specific next way possible option solution thing something useful ask offer could might need should change different new two three one choose approach begin think start give help improve'.split(
    ' ',
  ))
    subject.delete(w)
  for (const unit of units) {
    if (
      unit.split(/\s+/u).length > 24 ||
      unit.length > 250 ||
      /[.!?].+\S/u.test(unit) ||
      !/[.!?]$/u.test(unit)
    )
      return null
    if (
      policy.shape === 'question'
        ? !/^(?:who|how|what|where|which|when|why|could|would|can|do|are|is|does|should|will)\b[^?!]*\?$/i.test(
            unit,
          )
        : unit.includes('?')
    )
      return null
    if (
      policy.shape !== 'question' &&
      !/^(?:try|start|consider|use|ask|invite|keep|map|write|list|collect|test|draft|note|draw|compare|share|define|identify|create|design|organize|offer|choose|set|plan|explore|run|begin|make|build|focus|take|outline|describe|pair|gather|check|review|find|you (?:can|could|might)|one (?:option|idea|approach) (?:is|would be))\b/iu.test(
        unit,
      )
    )
      return null
    if (
      ![...terms(unit)].some((w) => subject.has(w)) ||
      !contributes(unit, packet, policy.shape)
    )
      return null
    // A yes/no restatement of the supplied premise adds no information.
    if (
      policy.shape === 'question' &&
      /^(?:do|would|are|did|can|could) you /iu.test(unit)
    ) {
      const known = terms(packet.message + ' ' + packet.objective)
      const newTerms = [...terms(unit)].filter(
        (x) =>
          !known.has(x) &&
          ![
            'like',
            'for',
            'from',
            'need',
            'include',
            'have',
            'just',
            'your',
            'still',
            'really',
            'get',
          ].includes(x),
      )
      if (!newTerms.length) return null
    }
    if (
      /\b(?:because|since|according to|guaranteed|as stated|have already|says? that|done|paid|successfully|facts?|http|www)\b/iu.test(
        unit,
      )
    )
      return null
  }
  return units.join('\n')
}
// The graph is closed over the application’s own procedures. No candidate
// chooses an action. A rejection returns no draft or raw model fragments.
export const reviewGraph = executive(
  {
    context: { run: ({ task }) => task.packet },
    propose: {
      model: true,
      dialogue: true,
      run: ({ deps, ask }) => ask(deps.context),
    },
    inspect: {
      run: ({ task, deps }) =>
        deps.propose?.type === 'done'
          ? reviewDraft(task.policy, deps.context, deps.propose.answer)
          : null,
    },
  },
  { budget: 1 },
)
export function approvedText(turn) {
  return turn.trace?.acceptedInterpretation &&
    !turn.restored &&
    turn.trace?.authority?.version === policyVersion &&
    turn.trace.authority.replace
    ? turn.generated
    : turn.text
}

export function modelLabel(t) {
  if (!t.trace?.acceptedInterpretation || !t.generated || t.restored) return ''
  return t.trace.authority?.mode === 'companion'
    ? 'Built-in result · local AI explanation'
    : 'Local AI · reviewed draft'
}
