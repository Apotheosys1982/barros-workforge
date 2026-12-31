import { chapterGuide } from './chapter-guide.js'
import { instructionGuide, transferIntent } from './instruction-state.js'
import { resolveRequest } from './active-request.js'
import { macroReply } from './macro-dialogue.js'
import { patterns } from './prompt-patterns.js'
import { findArticle } from './books.js'
import { terms } from './answer-packs.js'

// Compare subject words independently of common transfer wording.
// A clear change of topic outranks the previous module or draft.
const ignore = terms(
  'instruction instructions prompt prompts template request help give take preferred AI frontier another assistant external model generate draft fill blanks placeholders word write',
)
const styles = patterns.map((p) => ({
  p,
  tokens: [...terms(p.terms + ' ' + p.title)].filter((t) => !ignore.has(t)),
}))
function select(question) {
  const words = terms(question)
  const ranked = styles
    .map(({ p, tokens }) => ({
      p,
      score: tokens.filter((t) => words.has(t)).length,
    }))
    .sort((a, b) => b.score - a.score)
  return ranked[0].score > ranked[1].score ? ranked[0].p : null
}
export function learningRequest({
  question,
  activeId,
  previous,
  working,
  prior,
  fallbackId,
  project,
  request = resolveRequest(question, previous?.activeRequest, activeId),
}) {
  const transfer = transferIntent(question)
  // Subject words inside a named value do not select a different method.
  const styleRequest =
    transfer &&
    patterns.find(({ title }) =>
      question.toLowerCase().includes(title.toLowerCase() + ' style'),
    )
  const named =
    styleRequest ||
    select(
      transfer
        ? question
            .split(/[.!?;\n]/u)
            .filter((part) => transferIntent(part))
            .join(' ')
        : question,
    )
  const macroSubject = /\b(?:pascal[ -]?case|macros?|text replacement)\b/i.test(
    question,
  )
  // The current objective and the selected method are separate. A
  // changed fact never silently sends a reader into a new lesson.
  const continuing = prior?.engaged && !macroSubject
  const method =
    (!continuing || styleRequest) &&
    named &&
    !/\b(?:this lesson|this module|this chapter)\b/i.test(question)
      ? named
      : null
  const target =
    method?.id ||
    (continuing && prior.moduleId) ||
    activeId ||
    previous?.id ||
    fallbackId
  const standalone = !(method || activeId || prior?.styleKey)
  const source =
    method ||
    patterns.find((p) => p.key === prior?.styleKey && p.id === target) ||
    (!standalone &&
      patterns.find((p) => p.id === target && p.defaultForModule !== false))
  const explicitMacro =
    macroSubject ||
    ((!transfer || !working?.changed) &&
      (request?.topic === 'macro' || previous?.brief))
  if (
    working &&
    (!explicitMacro || styleRequest) &&
    (transfer || continuing) &&
    !(
      project &&
      !continuing &&
      !/\b(?:prompts?|templates?|preferred|frontier|fill[- ]?in|blanks?)\b/i.test(
        question,
      )
    )
  ) {
    const guide = instructionGuide({
      question,
      working,
      prior,
      style: source,
      moduleId: target,
      explicit: transfer,
      standalone,
    })
    if (guide) return guide
  }
  // A request to inspect or revise the reader's work takes precedence
  // over teaching material. Only look up a chapter after the active brief.
  const passage = !transfer && chapterGuide(activeId, question)
  if (passage)
    return {
      id: activeId,
      text: passage,
      state: { id: activeId, kind: 'chapter' },
    }
  if (request?.ambiguous.length)
    return {
      id: 'WF-M05',
      text:
        'Keep the reusable instruction in a plain text file and paste it into a blank note to check it. Which ' +
        request.ambiguous[0] +
        ' should I use for the setup steps?',
      state: { id: 'WF-M05', kind: 'clarify' },
    }
  if (
    !transfer ||
    !named ||
    macroSubject ||
    (request?.topic === 'macro' && request.task)
  ) {
    const macro = macroReply({ question, activeId, previous, request })
    if (macro) return macro
  }
  if (
    transfer &&
    !named &&
    !/\b(?:with blanks|template|placeholder\w*|fill.in|frontier|preferred)\b/i.test(
      question,
    )
  )
    return null
  const currentId = activeId || previous?.id
  const style = named || patterns.find((p) => p.id === currentId)
  const article = findArticle(style?.id || currentId)
  if (!article) return null
  if (!transfer) {
    if (
      !named ||
      !style ||
      !/\b(?:prompting|prompts?|prompt style|prompt library)\b/i.test(
        question,
      ) ||
      !/\b(?:explain|teach|example|how|why|work|what is)\b/i.test(question) ||
      /\b(?:file|download|export|copy|exact|verbatim|permission|can i send)\b/i.test(
        question,
      )
    )
      return null
    return {
      id: article.id,
      text: [
        style.purpose,
        'Example request\n' + style.example,
        style.reasoning,
        style.check,
        'Follow up\n' + style.revision,
      ].join('\n\n'),
      state: { id: article.id, kind: 'style', key: style.key },
    }
  }
  if (!working) return null
  return instructionGuide({
    question,
    working,
    prior,
    style,
    moduleId: article.id,
    explicit: true,
  })
}
