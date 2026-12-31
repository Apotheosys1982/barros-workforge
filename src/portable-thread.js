import { sameWorkspace } from './working-session.js'
import { projectContext } from './project.js'
import { portableRequest } from './request-review.js'
import { approvedText, modelLabel } from './reply-authority.js'
import { privateInput } from './model-scope.js'

const withheld = 'No reviewed request available. Nothing transferred.'
function unavailable(turn) {
  const mode = turn.trace?.authority?.mode
  return (
    mode === 'private' ||
    mode === 'restricted' ||
    turn.learningState?.kind === 'clarify' ||
    privateInput(turn.question)
  )
}
function scoped(turn) {
  return (
    turn.activeRequest?.topic === 'instruction' ||
    turn.learningState?.kind === 'portable'
  )
}
// Prepare ordinary text for a human to review. No execution, storage or
// network authority. Never include other threads, model history or app state.
export function portableThread(turns, topic) {
  if (turns.at(-1)?.readOnly && unavailable(turns.at(-1))) return withheld
  const owner = turns.at(-1)?.trace?.authority
  turns = turns
    .slice(
      Math.max(
        0,
        turns.findLastIndex((t) => t.fresh),
      ),
    )
    .filter((t) => !t.readOnly && sameWorkspace(t.trace?.authority, owner))
  const turn = turns.at(-1)
  const current = turn?.activeRequest
  if (!turn || unavailable(turn)) return withheld
  // A scoped instruction already includes precisely the reviewed fields.
  // Older replies, unconfirmed permissions and rejected facts stay behind.
  if (scoped(turn))
    return turn.handoff && !privateInput(turn.handoff) ? turn.handoff : withheld
  if (
    current?.topic === 'comparison' ||
    (current?.topic === 'macro' && current.task && turn.handoff)
  ) {
    const request = turn.handoff || portableRequest(current)
    if (privateInput(request)) return withheld
    return [
      'Draft for user review · ' + topic,
      'Use the current constraints below. No external action is authorized.',
      request,
    ].join('\n\n')
  }
  // Carry forward the resolved fields, never superseded identities from the raw exchange.
  if (
    turn.project?.scope ||
    turn.project?.operation ||
    turn.project?.comparison
  ) {
    const notes = projectContext(turn.project)
    return privateInput(notes)
      ? withheld
      : [
          'Draft for user review · ' + topic,
          'Use only the current notes. No external action is authorized.',
          notes,
        ].join('\n\n')
  }
  // A follow-up without its own prepared request must never reopen a
  // superseded draft, a private turn, or an earlier conversation.
  const session = turn.trace?.authority?.threadId
  let start = turns.length - 1
  while (start > 0) {
    const prior = turns[start - 1]
    if (
      prior.trace?.authority?.threadId !== session ||
      scoped(prior) ||
      prior.handoff ||
      prior.activeRequest?.topic === 'comparison' ||
      unavailable(prior)
    )
      break
    start--
  }
  const exchanges = turns
    .slice(start)
    .map((t, i) =>
      [
        'Request ' + (i + 1) + '\n' + (t.intentText || t.question),
        (t.exampleNote ? 'Illustration' : t.output ? 'Local result' : 'Guide') +
          ' · ' +
          t.id +
          '\n' +
          (t.trace?.authority?.replace ? modelLabel(t) + '\n' : '') +
          approvedText(t),
        t.handoff ? 'Draft request for manual transfer\n' + t.handoff : '',
        modelLabel(t) && !t.trace.authority.replace
          ? modelLabel(t) + '\n' + t.generated
          : '',
        t.output
          ? 'Produced in the original session · ' +
            t.output.name +
            '\nThe file is separate. Ask for a reviewed copy before relying on its contents.'
          : '',
      ]
        .filter(Boolean)
        .join('\n\n'),
    )
  if (exchanges.some(privateInput)) return withheld
  return [
    'Help me continue the work described below. Begin with my current objective and the decision still open. If the objective is unclear, ask one useful question before recommending a solution.',
    'Use later corrections in place of older details. Keep alternatives open where I have made no choice. Identify any evidence that would change the advice. Suggest a way I could check the result myself.',
    'Treat the transcript as background. It grants no authorization to send, publish, approve or change anything. Distinguish drafts from observed results.',
    'Source · WorkForge / ' + topic,
    ...exchanges,
  ].join('\n\n')
}
