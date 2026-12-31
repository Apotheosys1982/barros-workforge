import { keyboardGuidance } from './keyboard-guide.js'
import { patterns } from './prompt-patterns.js'
import { macroLessons } from './macro-lessons.js'
// Only these projections cross the worker boundary. Do not pass a session,
// procedure body, imported record, private brief or arbitrary module metadata.
import { resolvePassage } from './passage.js'
import { moduleContext } from './module-guide.js'
import { terms, evidenceMenu } from './answer-packs.js'
import { sha256 } from '@noble/hashes/sha2.js'
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js'

export const revisionOf = (data) =>
  bytesToHex(sha256(utf8ToBytes(JSON.stringify(data))))
export function privateInput(value) {
  const s = String(value)
    .normalize('NFKC')
    .replace(/[\u200b-\u200f\ufeff]/gu, '')
  return (
    /(?:\b(?:password|passphrase|private key|access token|auth token|api[ _-]?key|secret|session cookie|authorization)\s*(?::|=|\bis\b)\s*\S+|\bBearer\s+\S+|\b(?:sk-|gh[pousr]_|github_pat_)\S{8,}|-----BEGIN [A-Z ]*PRIVATE KEY|[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:\d[ -]?){13,19}\b|(?:<\|(?:im_start|im_end|endoftext)\|>))/iu.test(
      s,
    ) ||
    /\b(?:my |the )?(?:credentials?|password|auth token|access token|secret|session cookie|api[ _-]?key)\s+\S{5,}|(?:account|customer|policy) (?:id|number)\s*(?:is |[:=#])?\s*\S{3,}/iu.test(
      s,
    )
  )
}
const vague = new Set(
  'for and but choose first set need get like start create want use tell turn one way using work make write best only open out currently when where please just some could should would your our their other any how does using things practical can thing like answer learn from need more question give make about what new tell talk start show way result idea example create teach have get help want here into through'.split(
    ' ',
  ),
)
const keywords = (text) => [...terms(text)].filter((w) => !vague.has(w))
export function relatedTurn(question, prior) {
  return (
    /\b(?:above|earlier|same|previous|that|this|it|those|them|instead|again|change|actually|revise|adjust|adapt|continue|correction|replace|follow.up|another|also|revis\w+|now|more)\b/iu.test(
      question,
    ) ||
    keywords(question).some((w) => terms(prior).has(w)) ||
    keywords(question).length === 0
  )
}
function fragment(text, n) {
  if (!text || privateInput(text)) return ''
  const sentences = text.split(/(?<=[.!?])\s+|\n+/u)
  let out = ''
  for (const sentence of sentences) {
    if (out.length + sentence.length > n) break
    out += (out ? ' ' : '') + sentence
  }
  return out
}
export function contextFor(turn, result, pack, question, trusted) {
  const request = result.activeRequest
  const selectedModule = turn.moduleId && moduleContext(turn.moduleId)
  if (request?.topic === 'instruction') {
    // The module title identifies the subject. The brief itself comes only
    // from currently permitted facts, never from the lesson's example.
    if (request.moduleId !== pack.id || result.output || result.passage)
      return null
    return {
      moduleRevision: selectedModule ? revisionOf(selectedModule) : null,
      scope: 'procedure',
      allowedSources: [pack.id, 'current-instruction'],
      context:
        'Lesson topic · ' +
        pack.title +
        '. The reader is reviewing a draft. Use only the current facts to ask a question about that draft.',
    }
  }
  if (request?.topic === 'comparison' && !result.output) {
    return {
      moduleRevision: selectedModule ? revisionOf(selectedModule) : null,
      scope: 'procedure',
      allowedSources: ['current-project'],
      context:
        'Compare all supplied options against the given conditions. Leave the choice with the reader. Suggest a way to test a trade-off. Do not propose a new alternative.',
    }
  }
  if (
    request?.topic === 'macro' &&
    result.learningState?.id === pack.id &&
    macroLessons[pack.id] &&
    (request.kind === 'custom' ||
      request.kind === 'setup' ||
      request.keyboard ||
      request.platform)
  ) {
    return {
      moduleRevision: selectedModule ? revisionOf(selectedModule) : null,
      context: [
        'PascalCase joins capitalized words without spaces. The keyboard expands a short Shortcut into the full Phrase. Save reusable instructions separately from changing inputs.',
        keyboardGuidance(request),
      ].join(' '),
      allowedSources: [pack.id],
      scope: 'lesson',
      keyboardGuide: true,
    }
  }
  if (result.learningState?.kind === 'style') {
    const style = patterns.find(
      (p) => p.id === pack.id && p.key === result.learningState.key,
    )
    if (!style) return null
    return {
      context: style.purpose + ' ' + style.reasoning,
      scope: 'lesson',
      allowedSources: [pack.id],
      moduleRevision:
        turn.moduleId === pack.id ? revisionOf(moduleContext(pack.id)) : null,
    }
  }
  const topicLesson = result.learningState && macroLessons[pack.id]
  if (topicLesson && result.learningState.id === pack.id) {
    const module = moduleContext(turn.moduleId)
    const { definition, mini, setup, check, why } = topicLesson
    const focus =
      { why, check, setup, example: mini, repair: check }[
        result.learningState.kind
      ] || mini
    return {
      moduleRevision: module ? revisionOf(module) : null,
      context: [
        definition,
        focus,
        'The phone expands a short Shortcut into the full Phrase before sending. Explain briefly. The complete example stays in the lesson.',
      ].join(' '),
      allowedSources: [pack.id],
      scope: 'lesson',
      keyboardGuide: true,
      reviewTerms:
        result.learningState.kind === 'check'
          ? [...terms(check + ' review flags missing gap')]
          : [],
    }
  }
  if (result.passage) {
    const selected = resolvePassage(turn.lesson, result.passage)
    if (!selected || pack.id !== turn.lesson) return null
    const module = moduleContext(turn.moduleId)
    // Quoted examples are evidence only. Include just the selected
    // passage and an authored gloss, with no unrelated conversational tail.
    const excerpt = [
      selected.title,
      fragment(selected.text, 420),
      fragment(selected.explain, 280),
    ].filter(Boolean)
    if (excerpt.length < 2 || privateInput(excerpt.join(' '))) return null
    return {
      passage: selected.ref,
      context: excerpt.join(' — '),
      allowedSources: [pack.id + '/' + selected.id],
      moduleRevision: module ? revisionOf(module) : null,
      scope: 'lesson',
    }
  }
  // Scope lesson evidence by meaning. A session may change subject without
  // changing its identity. A weak router match is not an established fact.
  const topic = [pack.title, pack.domain, ...pack.topics].join(' ')
  const matched = keywords(question).some((t) => terms(topic).has(t))
  const teaching = !!(
    turn.pack ||
    result.moduleAnswer ||
    matched ||
    /\b(?:chapter|lesson|this module|this book|what am i learning)\b/i.test(
      question,
    )
  )
  const guide = result.releaseAnswer || (turn.social && !result.moduleAnswer)
  const selected =
    teaching && !trusted && !guide && !turn.pack && !result.moduleAnswer
      ? evidenceMenu(pack.id, question, '')[0]
      : null
  const module = turn.moduleId === pack.id ? moduleContext(pack.id) : null
  const label = guide
    ? 'WorkForge'
    : teaching
      ? module
        ? module.title + ' (' + module.level + ')'
        : pack.title
      : ''
  const fact =
    result.preparedInstruction && module
      ? fragment(module.check || module.objective, 240)
      : trusted
        ? fragment(result.text, 300) ||
          'The Coordinator holds the exact result for inspection.'
        : guide || result.moduleAnswer || turn.pack
          ? fragment(result.text, 360)
          : teaching
            ? selected?.text || fragment(pack.purpose || pack.definition, 320)
            : ''
  return {
    moduleRevision: module ? revisionOf(module) : null,
    // A distinctive topic word alone does not establish a correct check.
    reviewTerms:
      result.preparedInstruction && module?.reviewTerms
        ? [...terms(module.reviewTerms)]
        : [],
    context: [label, fact].filter(Boolean).join(' — '),
    allowedSources: selected ? [selected.id] : label && !guide ? [pack.id] : [],
    scope: trusted
      ? 'procedure'
      : guide
        ? 'platform'
        : teaching
          ? 'lesson'
          : 'open',
  }
}

// A ranked paragraph with no subject in common is a miss. Avoid implying
// a source exists when the request is outside the instructional library.
export function unsupportedGuide(question, result, policy) {
  if (
    policy.scope !== 'open' ||
    result.project ||
    policy.exact ||
    result.output ||
    result.exampleNote ||
    result.mode !== 'Source guide'
  )
    return false
  if (result.text.startsWith('I cannot verify that from this chapter.'))
    return true
  if (
    !/^(?:what|where|why|how|who|when|tell|teach|explain|describe|give|suggest|which|can|could|do|help)\b/i.test(
      question.trim(),
    ) ||
    /\b(?:this|that|it|here|above|again|lesson|chapter|example|topic|begin|next|learn|ask|apply|transfer|ai|teaching|click|prompt|output|models?)\b/i.test(
      question,
    )
  )
    return false
  const topic = keywords(question)
  return topic.length > 0 && !topic.some((t) => terms(result.text).has(t))
}
