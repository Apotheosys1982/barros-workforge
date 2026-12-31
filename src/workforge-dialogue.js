// Leave Fieldnote's pair selection, quoting and token budgeting intact.
// Its school-specific persona belongs to a different application.
import { messagesFor as fieldnote } from '../../workforge-owners/fieldnote/src/dialogue.js'
import { policyVersion, modelInstruction } from './coordinator-policy.js'
export function messagesFor(packet, phone = false) {
  const contract = packet?.governance
  if (
    contract?.version !== policyVersion ||
    contract.authority !== 'advice-only' ||
    packet.kind !== 'study'
  )
    throw Error('Missing WorkForge response authority')
  const turns = fieldnote(packet, phone)
  if (turns[0]?.role !== 'system') throw Error('Unexpected dialogue adapter')
  turns[0] = { role: 'system', content: modelInstruction(contract) }
  const { shape, count } = contract
  const last = turns.at(-1)
  // A recent assistant turn can quote an older decision. The effective record
  // must reach the final user turn even when an older answer contains it.
  const safe = (value) =>
    JSON.stringify(value).replaceAll('<', '‹').replaceAll('>', '›')
  const repair = packet.repair
    ? 'Try again. Respond concretely to the latest request in complete sentences. Use the topic words. No unsupported facts.'
    : ''
  if (contract.requestRevision) {
    // Work only from the active request. Superseded text in a correction,
    // earlier examples and untrusted replies must not enter the model prompt.
    last.content = [
      'Reference material ' + safe(packet.context),
      'Current subject ' + safe(packet.objective),
      'Conditions ' + safe(packet.constraints),
      repair,
      contract.instructionCheck
        ? 'Write one short question beginning with “Does the draft”. Check whether it includes one of the stated facts. Copy that fact exactly, without its field label. Do not add names, claims or instructions. Return the question alone.'
        : 'The reader already has the draft. Suggest a concrete check using this subject and a changed input. Mention the expected effect. Leave settings, options and decisions unchanged.',
    ]
      .filter(Boolean)
      .join('\n')
    return [turns[0], last]
  }
  if (contract.salutation) {
    const place = shape === 'welcome' ? 'the lesson' : 'WorkForge'
    last.content = [
      'About ' + place + ' · ' + safe(packet.context),
      'The visitor says ' + safe(packet.message) + '.',
      repair,
      'Start your reply with Hello! Explain ' +
        place +
        ' in one short sentence. End by asking what they would like to try.',
    ]
      .filter(Boolean)
      .join('\n')
    return turns
  }
  if (!['question', 'proposal', 'options'].includes(shape)) {
    last.content = [
      packet.context ? 'Reference material ' + safe(packet.context) : '',
      packet.objective ? 'Relevant user context ' + safe(packet.objective) : '',
      packet.focus?.required?.length
        ? 'Respect ' + safe(packet.focus.required)
        : '',
      repair,
      'Current request ' + safe(packet.message),
      shape === 'accompany'
        ? 'Propose one test based on the reference. Begin with Try. Then say what should happen. You have not seen an actual document. Describe no findings.'
        : 'Reply directly in plain text.',
    ]
      .filter(Boolean)
      .join('\n')
    return turns
  }
  const goal =
    shape === 'question'
      ? (count === 1
          ? 'Write one short question'
          : 'Write ' + count + ' distinct questions') +
        ' beginning with What, Which or How. Ask about the intended result, a resource or an obstacle for the current subject. Include the current limit. Skip introductions and requests for names.'
      : (count === 1 ? 'Give one step' : 'Give ' + count + ' distinct steps') +
        ' starting with a direct action verb. Name the specific subject, what to try and what to observe. End each step with a period.'
  last.content = [
    packet.context ? 'Teaching reference ' + safe(packet.context) : '',
    packet.objective ? 'Current context ' + safe(packet.objective) : '',
    'Latest message ' + safe(packet.message),
    packet.focus?.required?.length
      ? 'Keep this limit in the wording ' + safe(packet.focus.required)
      : '',
    repair,
    goal,
    'Output only the requested wording.',
  ]
    .filter(Boolean)
    .join('\n')
  // A superseding constraint makes an older suggested question a poor
  // demonstration. Retain the authoritative working context, plus the raw
  // exchange on the host for duplicate and provenance checks.
  if (
    packet.objective &&
    (packet.focus?.required?.length || packet.focus?.focus?.length)
  ) {
    return [turns[0], last]
  }
  return turns
}
