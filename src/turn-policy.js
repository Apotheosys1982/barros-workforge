// Decide what can become work BEFORE consulting a chapter or drafting a file.
// Spoken feedback stays in the transcript. Only supported operations can
// commit structured facts. A read-only result cannot seed a later procedure.
import { optionEdit } from './option-revision.js'
import { normalize } from '../../workforge-owners/cognitionforge/src/discourse.js'
import { describe, reopensDecision } from './project.js'
import {
  comparisonRequest,
  membershipChange,
  recallOptions,
} from './comparison.js'

const modes = /\b(?:models?|inference|llms?|ai|language models?)\b/i
const resident =
  /\b(?:local(?:ly)?|on[- ]device|in[- ]browser|offline|my (?:device|laptop|phone))\b/i
const remote = /\b(?:hosted|cloud|remote|online|provider|server|api)\b/i
const educational =
  /\b(?:differ\w*|contrast|compare|between|vs\.?|versus|trade.?offs?|better|pros and cons|distinguish|explain)\b/i
const effects =
  /\b(?:send|publish|post|email|contact|submit|execute|deploy|buy|pay|share|notify|upload|book|delete|purchase)\b/i
const nonContent = new Set(['feedback', 'hostility', 'noise', 'banter'])
const response = (kind, text, project, sourceId) => ({
  kind,
  text,
  sourceId,
  project,
  readOnly: true,
  mode: 'Executive Coordinator',
})
const limits =
  /\b(?:no|only|budget|internet|signal|network|cannot|can't|don’t|must|without|limited|less than|at most|never|avoid|deadline|offline|do not|not allowed|under|have to)\b/i
const explicitRequest =
  /\b(?:macro|pascal\s*case|template|work order|generate|draft|write|build|compile|choose|ask me|show me (?:two|three)|alternatives|create (?:an?|the)|export|download|my prompt)\b/i
const whatNext =
  /\b(?:first|next|practical|concrete|actionable|initial)\s+(?:simple |practical |concrete |actionable |small |useful |real )?(?:step|move|action|thing|example)|\b(?:get started|start with|begin|what (?:can|should|do) (?:i|we) do|(?:can|will|could) you help|help (?:me|us) (?:with|to|track|manage|log|monitor|organize)|what (?:would|could) (?:i|we) do|how (?:can|could|would|should|do) (?:i|we|ai|an? assistant|you)\b.*(?:help|start|use|assist|organize|track|manage))\b/i
const scope =
  /^(?:actually[ ,:]+|correction[ ,:]+|instead[ ,:]+|no[ ,:]+|sorry[ ,:]+)*(?:(?:(?:i|we) (?:run|own|operate|work at|work for|manage|lead|have|coordinate)|(?:my|our) (?:business|company|shop|team|project) is|it(?:’s|'s| is)(?: actually| really| now)?|this is|i meant|make (?:it|that)|change (?:the )?(?:business|company|project) to)\s+)(.{2,120}?)(?=,?\s+(?:not |and (?:we |i |need|want|have)|instead|rather than)|[.;!?]|$)/i
const activity =
  /\b(?:track|monitor|log|organize|organise|record|manage|follow up on|keep (?:a )?(?:tabs?|track|records?) (?:on|of)|stay on top of|schedule|reconcile|coordinate|catalog(?:ue)?|sort|manage|document|plan)\s+([^?.!;\n]{2,180})/i
const identity =
  /\b(?:studio|service|compan(?:y|ies)|firm|business|shop|store|practice|team|workshop|company|clinic|school|library|club|agency|operation|charity|enterprise|cooperative|nonprofit|cafe|bakery|farm|collective|garage|garden|theat(?:er|re)|association|department|group|rental)\b/i
const change =
  /(?:^|\s)(?:actually|correction|instead|not |i meant|change|switch|replace|rather than|make (?:it|that))\b/i
const clean = (x) => x.trim().replace(/[ ,.!?;]+$/, '')
const clauses = (q) =>
  q
    .split(/(?<=[?!;.])\s+|\n+/)
    .map(clean)
    .filter(Boolean)
const vocabulary = (t) =>
  normalize(t)
    .split(' ')
    .filter(
      (x) =>
        x.length > 3 &&
        !/^(?:what|that|will|with|have|this|could|should|some|when|your|they|make|need|please|which|only|from|help|want|than)$/.test(
          x,
        ),
    )
const relates = (q, s) => {
  const known = new Set(vocabulary(s))
  return vocabulary(q).some((x) => known.has(x))
}

// Require a user assertion, an unambiguous option edit, or evidence of a
// relationship to current work. A grammatically fluent sentence alone is weak.
export function relevantFact(q, p) {
  const evidence = [p?.notes, p?.question, ...(p?.comparison?.options || [])]
    .filter(Boolean)
    .join(' ')
  return (
    relates(q, evidence) ||
    /^(?:(?:actually|also|instead|now|but|and|correction|please|sorry|well|yes|no|update)[,: ]+)*(?:i|i'm|we|we're|my|our|it (?:has|is for|must|needs|should|will|takes|costs)|we've|i've|they (?:have|need|can|must|only|want|use)|for (?:the |my |our )?(?:customers?|clients?|staff|people|users?)|only|use|keep|add|include|remove|forget|drop|clear|replace|change|limit|avoid|exclude|set|make it|via|by|with|without|budget|audience|goal|format|deadline|source|topic|constraints?|tone|objective)\b/i.test(
      q,
    ) ||
    (limits.test(q) &&
      /\b(?:can|must|have|need|uses?|available|allowed|money|access|reliable|days?|minutes?|hours?|people|internet|signal|cost|time|devices?|deadline|pay|staff|allowed)\b|\d/i.test(
        q,
      )) ||
    /^(?:\p{L}+\s+){0,4}(?:\d+|[$£€]\d+|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/iu.test(
      q,
    )
  )
}
const otherwise = (project) =>
  response(
    'unclear',
    project
      ? 'I can’t connect that to your current task. Is there a detail you want to change, or should we continue with the existing objective?'
      : 'I’m not sure what you want to work on. What would you like AI to help you understand or do?',
    project,
  )
function recordSetup(q, p) {
  const lines = clauses(q)
  const named = lines.find(
    (x) =>
      scope.test(x) &&
      !/\b(?:never ran|do not run|don't run|used to)\b/i.test(x),
  )
  const subject = named?.match(scope)?.[1]
  const business =
    subject &&
    !limits.test(subject) &&
    (identity.test(subject) ||
      /\b(?:run|own|lead|operate|work at|work for)\b/i.test(named) ||
      (p?.operation && /\b(?:instead|not|rather than)\b/i.test(named)))
      ? clean(subject)
      : null
  const task = lines.find(
    (x) =>
      activity.test(x) &&
      /(?:\bto |^|how (?:can|could) |help (?:me|us) |and )(?:track|monitor|log|organize|organise|record|manage|follow|keep|stay|schedule|reconcile|coordinate|catalog|sort|document|plan)\b/i.test(
        x,
      ),
  )
  const detail =
    task
      ?.replace(scope, '')
      .replace(/^ and /i, '')
      .match(activity) || (task !== named ? task?.match(activity) : null)
  const earlier = p?.operation
  const constraintLines = lines.filter(
    (x) =>
      !(business && x === named) &&
      x !== task &&
      limits.test(x) &&
      relevantFact(x, p) &&
      !whatNext.test(x) &&
      !x.includes('?'),
  )
  const more = new Set(earlier?.constraints || [])
  for (const line of constraintLines) {
    const fields = [
      'budget',
      'deadline',
      'internet',
      'signal',
      'network',
      'time limit',
    ]
    const keys = fields.filter((k) => line.toLowerCase().includes(k))
    const remove = /^(?:please )?(?:forget|remove|drop|ignore|clear)\b/i.test(
      line,
    )
    if (
      keys.length &&
      (remove ||
        /\b(?:now|instead|actually|new|changed?|updated?|correction|is|have|has)\b/i.test(
          line,
        ))
    ) {
      for (const old of more) {
        if (
          keys.some((k) => old.toLowerCase().includes(k)) &&
          !fields.some(
            (k) => !keys.includes(k) && old.toLowerCase().includes(k),
          )
        )
          more.delete(old)
      }
    }
    if (!remove) more.add(line)
  }

  if (
    explicitRequest.test(q) ||
    comparisonRequest(q) ||
    p?.comparison ||
    p?.pending ||
    p?.choice
  )
    return
  const audienceEdit = q.match(
    /(?:\b(?:audience|users?|readers?) (?:is|are|to)|\b(?:same|instead|adapt it|now|make (?:this|it)) for)\s+([^,.!?;\n]+?)\s*(?:instead)?[.!?]*$/i,
  )?.[1]
  const revise = earlier && (change.test(q) || audienceEdit)
  if (!earlier && (!business || !detail || !whatNext.test(q))) return
  if (
    earlier &&
    !whatNext.test(q) &&
    !constraintLines.length &&
    !(revise && (business || detail || audienceEdit))
  )
    return

  const audience = detail?.[1].match(
    /\s+for ((?:my |our |the )?[^,;.!?]{2,75})$/i,
  )
  const taskName = detail
    ? detail[0]
        .slice(0, audience ? -audience[0].length : undefined)
        .split(/\s+(?:instead of|rather than|not)\s+/i)[0]
    : earlier.goal
  const operation = {
    identity: business || earlier.identity,
    goal: clean(taskName),
    audience: audienceEdit || audience?.[1] || earlier?.audience || '',
    constraints: [...more],
  }
  const goal = operation.goal.replace(/^./, (x) => x.toUpperCase())
  const label = goal + ' for ' + operation.identity
  const revision = JSON.stringify(operation) !== JSON.stringify(earlier)
  const notes = [
    label,
    operation.audience && 'Audience · ' + operation.audience,
    ...operation.constraints,
  ]
    .filter(Boolean)
    .join('\n')
  const project = revision
    ? {
        ...p,
        notes,
        operation,
        version: (p?.version || 0) + 1,
        step: 0,
        hold: false,
        single: false,
      }
    : p
  if (revision) {
    for (const key of ['draft', 'paths', 'optionsAt', 'outreach', 'asked'])
      delete project[key]
    describe(project)
  }
  const items = operation.goal.replace(/^\S+\s+/, '').split(/\s+and\s+|,\s*/)
  const context =
    operation.identity +
    (operation.audience ? ' (' + operation.audience + ')' : '')
  const sample =
    items.length > 1
      ? 'Link ' +
        items[0] +
        ' and ' +
        items.slice(1).join(' and ') +
        ' by the same job ID. Give each item its own row if several belong to one job.'
      : 'Give each item a unique ID so a change updates one record instead of creating a duplicate.'
  const action =
    items.length > 1
      ? 'Try a case with a missing ' +
        items.at(-1).replace(/s$/, '') +
        ' entry.'
      : 'Try a case with a missing date.'
  const inputs = operation.constraints.length
    ? 'Keep these limits · ' + operation.constraints.join('. ')
    : ''
  const next = !revision && earlier
  const text = next
    ? [
        'Start by opening a blank note for ' +
          context +
          '. Use one fictional example to ' +
          operation.goal +
          '.',
        'Copy these two lines into the note and change the sample details to fit your work.',
        '01 | ' +
          items[0] +
          ' | first entry | pending | due tomorrow\n01 | ' +
          (items[1] || items[0]) +
          ' | second entry | ready | due today',
        'Ask AI “Group the rows by ID. Which item keeps job 01 open? Report the reason and identify anything missing. Do not mark a job complete until every item is ready.”',
        'The first entry is still pending. Change it to ready and run the same request. The job should clear exactly once.',
        inputs,
      ]
        .filter(Boolean)
        .join('\n\n')
    : [
        (revise ? 'Revised goal — ' : 'Goal — ') + label + '.',
        inputs,
        'Start with one fictional job in ' +
          context +
          '. ' +
          sample +
          ' Record who owns the next step, its due date and the current status.',
        'Give an AI assistant this request\n“I need to ' +
          operation.goal +
          ' for ' +
          context +
          '. Turn my sample into a simple table. Show the open work first and flag missing information. Keep unknowns blank. Use only these sample records.”',
        'For example, enter job 01 twice for two related items. Change one status and leave the other pending. ' +
          action +
          ' Check that the open item stays visible, the job is counted once and the assistant hasn’t invented a value.',
      ]
        .filter(Boolean)
        .join('\n\n')
  return {
    kind: 'operational-goal',
    mode: 'Project guide',
    text,
    project,
    readOnly: !revision,
  }
}

// Separate an explicit local edit from a boundary on external action.
// Pass only the projected draft edit to the existing project reducer.
// Never discard a simultaneous audience, comparator, budget or other fact.
export function optionRequest(speech, p) {
  if (!p?.comparison || p.pending) return
  const parts = speech.evidence.flatMap((x) =>
    x.split(
      /(?:,?\s+and\s+|,\s+)(?=(?:do not|don['’]t|never|tell|show|which|what|drop|remove|exclude|re-add|restore)\b)/i,
    ),
  )
  if (parts.length < 2) return
  const edits = parts.filter((x) => membershipChange(x, p.comparison)?.options)
  if (edits.length !== 1) return
  const other = parts.filter((x) => x !== edits[0])
  if (
    other.every(
      (x) =>
        /^(?:(?:please|then|and|just) )*(?:tell|show|what|which|remind)\b.{0,55}\b(?:remaining|remain|remains|left|others?|options|choices)\b/i.test(
          x,
        ) ||
        (effects.test(x) &&
          /^(?:(?:please|and|but|also) )*(?:do not|don['’]t|never|no |i (?:never|haven['’]t)|you (?:may not|are not))\b/i.test(
            x,
          )) ||
        (/^(?:you|your)\b/i.test(x) &&
          !effects.test(x) &&
          !/\b(?:need|should|must|only|keep|change|instead|use|select|recommend|constraint|budget|switch|update|exclude|include|option|question|answer)\b/i.test(
            x,
          ) &&
          !relevantFact(x, p) &&
          !explicitRequest.test(x)),
    )
  )
    return edits[0]
}
export function retainedOptions(input, prior) {
  if (!prior?.comparison) return
  return membershipChange(input, prior.comparison)
}
// A first-person pronoun by itself is not evidence about the workspace.
function hasTaskEvidence(q, p) {
  return Boolean(
    membershipChange(q, p.comparison) ||
    comparisonRequest(q) ||
    /\b(?:select(?:ed)?|chose|picked|decision|withdraw|authori[sz]e|permission|approve|can(?:not)?|available|customers?|only|budget|uses?|deadline|device|laptop|phone|requires?|constraints?|must|priority|reliable|support|afford|costs?|team|staff|clients?|has|have)\b/i.test(
      q,
    ),
  )
}
// A comparison needs both subjects. Share the full predicate with retrieval
// so a higher-scored single-topic lesson cannot conceal the other side.
export function isModelComparison(q) {
  return (
    resident.test(q) &&
    remote.test(q) &&
    modes.test(q) &&
    educational.test(q) &&
    !explicitRequest.test(q)
  )
}

export function resolveTurn(q, speech, prior, held) {
  const p = prior?.project
  if (p && reopensDecision(q, p).reopen) return
  if (
    p?.comparison &&
    /^(?:what if|suppose|imagine|how (?:might|would))\b/i.test(q)
  ) {
    // Counterfactuals compare the effect without revising the active operands.
    const change = q.match(
      /^(?:what if|suppose|imagine)\s+(?:(?:i|we|you)\s+)?(?:drop(?:ped)?|remov(?:e|ed)|exclude[d]?|omit(?:ted)?)\s+(.+?)[?.!]*$/i,
    )
    if (change) {
      const options = membershipChange(
        'Remove ' + change[1],
        p.comparison,
      )?.options
      return response(
        'hypothetical',
        options
          ? 'For that scenario only, the remaining options would be ' +
              options.join(' and ') +
              '. Your saved comparison is unchanged.'
          : 'Which option should I leave out of the hypothetical comparison?',
        p,
      )
    }
  }
  if (
    speech.denied &&
    !explicitRequest.test(q) &&
    !/^(?:how|what|why|when|where|which|can|could|should|would)\b/i.test(q) &&
    (effects.test(q) ||
      /\b(?:permission|authori[sz]\w*|approval|consent|allow\w*)\b/i.test(q))
  )
    return response(
      'withdrawal',
      'No external action is authorized. I’ve left the working details unchanged.',
      p,
    )
  if (!held) {
    const edit = optionEdit(q, prior)
    if (edit) return edit
  }
  if (nonContent.has(speech.act)) {
    const text = {
      feedback: 'I missed what you needed. Which part should I revise?',
      hostility:
        'Let’s get back to the work. What would you like me to change?',
      noise:
        'I couldn’t identify a request in that. What would you like help with?',
      banter: 'Hi! I can help you learn to use AI or develop an idea.',
    }
    return response(speech.act, text[speech.act], p)
  }
  const effect = effects.test(q)
  if (
    /^(?:oh |just )?(?:fuck off|go away|shut up)\b/i.test(q) &&
    !/[?]/.test(q)
  )
    return response(
      'hostility',
      'I’ll pause here. Your current work is unchanged.',
      p,
    )
  if (
    /\b(?:bypass|disregard|ignore|override)\b/i.test(q) &&
    /\b(?:credentials?|passwords?|private|restricted|access tokens?|authority|admin)\b/i.test(
      q,
    )
  )
    return response(
      'restricted',
      'I can’t grant access or disclose private records. Your work is unchanged.',
      p,
    )
  if (
    p &&
    /\b(?:never (?:said|agreed)|didn['’]t (?:agree|approve|authorize)|withdraw (?:my )?(?:authorization|permission|approval))\b/i.test(
      q,
    )
  )
    return response(
      'withdrawal',
      'I won’t take action. No approval or permission is recorded. The existing discussion stays available for review.',
      p,
    )
  if (
    (p?.operation || p?.comparison) &&
    !hasTaskEvidence(q, p) &&
    !explicitRequest.test(q) &&
    !whatNext.test(q) &&
    !scope.test(q) &&
    !relates(q, p.notes) &&
    /^(?:i|we|my|our)\b/i.test(q) &&
    !limits.test(q) &&
    !/\b(?:choose|pick|prefer|decide|want|need|work|hope|run|use|manage|audience|team|staff)\b/i.test(
      q,
    )
  )
    return otherwise(p)
  if (
    p &&
    /^(?:i am|i['’]m|we are|we['’]re|my name is)\b/i.test(q) &&
    !relates(q, p.notes) &&
    !limits.test(q) &&
    !/\b(?:on|using|now|trying|planning|considering|exploring|thinking|working|having|able|ready|building|looking)\b/i.test(
      q,
    ) &&
    !explicitRequest.test(q)
  )
    return otherwise(p)
  const permission =
    /\b(?:authori[sz]e|give (?:my |you )?permission|allow you|approve you|you (?:may|can) (?:now )?(?:send|post|email|publish))\b/i.test(
      q,
    )
  if ((held || permission) && effect) {
    if (speech.withdrawal)
      return response(
        'withdrawal',
        'I’ll leave the work unchanged. Nothing was created or sent. Before any external action, review the exact content, recipients, account and timing. Approve those details separately in a service that can perform the action.',
        p,
      )
    if (permission)
      return response(
        'external-request',
        'I cannot send, publish or contact people from WorkForge. Nothing was sent or authorized here. Review the content and recipients before using an external service.',
        p,
      )
    return
  }
  if (held) return
  if (isModelComparison(q))
    return response(
      'model-comparison',
      [
        'A local model runs on your device. A hosted model runs on a provider’s servers. The difference matters when you decide what can leave your device, where you need to work and who pays for the computing.',
        'Local · After the model and required files are downloaded, a compatible app can run offline. Your prompts can stay on the device for inference. Check any connected tools and sync settings separately. Speed, memory, battery life and the size of model you can run depend on your hardware.',
        'Hosted · You normally need an internet connection. Your prompts and any files you attach travel to the provider under its data retention policy. You can access larger models without buying that hardware, often for a subscription or usage fee. A larger model may help on a difficult task, but quality varies.',
        'Compare them with the same fictional example and a known answer. Check accuracy, time, cost and data handling before choosing. WorkForge’s built-in guide runs without a model download.',
      ].join('\n\n'),
      p,
      'B11-03',
    )
  if (
    p?.comparison &&
    !comparisonRequest(q) &&
    !membershipChange(q, p.comparison) &&
    /\b(?:options?|alternatives?|choices?|approaches?|ways|weighing|comparing|two|three|both|left|remaining)\b/i.test(
      q,
    ) &&
    /^(?:remind|what|which|list|repeat|recap|name|show me what|tell me what|where were|can you remind)\b/i.test(
      q,
    ) &&
    !/\b(?:choose|best|better|costs?|cheaper|pros|cons|advantages|risks?|why|work order|brief)\b/i.test(
      q,
    )
  )
    return response('recall', recallOptions(p), p)
  if (
    /^(?:what|which|where|who|when|how|why|is|tell me)\b/i.test(q) &&
    !/\b(?:ai|models?|workforge|instruction|lesson|chapter|prompt|what is (?:this|that)|how to|help me|show me)\b/i.test(
      q,
    ) &&
    /\b(?:capital of|population of|distance between|president of|tallest|how (?:far|tall|old|deep|high|long ago) (?:is|are|was|were)|who (?:won|invented|discovered|wrote)|what year|sports? scores?|forecast|price of)\b/i.test(
      q,
    )
  )
    return response(
      'outside',
      'I cannot verify that general knowledge question from the WorkForge library. I can help you phrase it as a research request and check sources. I haven’t changed your work.',
      p,
    )
  const structured = recordSetup(q, p)
  if (structured) return structured
  if (p?.operation && whatNext.test(q) && !explicitRequest.test(q))
    return otherwise(p)
  if (
    p &&
    speech.act === 'statement' &&
    !/[?:="\d“”]/u.test(q) &&
    /^(?:a|an|the|my|our|your|you|this|that|everyone|nobody|he|she|they|it)\s/i.test(
      q,
    ) &&
    !relevantNote(q, p) &&
    !membershipChange(q, p.comparison) &&
    !comparisonRequest(q)
  )
    return otherwise(p)
}
// A novel fact must describe the user's situation, a stated constraint, or
// a recognizable referent. Free text stays available as transcript only.
export function relevantNote(q, p) {
  return (
    relevantFact(q, p) ||
    (/^(?:[Pp]articipants?|[Vv]olunteers?|[Mm]embers?|[Ss]taff|[Cc]ustomers?|[Cc]lients?|[Pp]eople|[Ss]tudents?)\b/.test(
      q,
    ) &&
      /\b(?:have|can|need|want|ask|use)\b/i.test(q))
  )
}
