// User-owned working notes. Recovered by replaying scoped input in threads.js.
// Only the operator's words and named choices enter a portable brief. A chapter
// example, a model suggestion and an imported packet cannot create a decision.
import { normalize } from '../../workforge-owners/cognitionforge/src/discourse.js'

import { comparisonDirection, compareNamed } from './comparison.js'
import {
  requestFrame,
  operatingOptions,
  openingQuestion,
  outreachContext,
  messageDraft,
} from './request-frame.js'

const reset =
  /^(?:(?:actually|ok|okay|please|let[’']s)[, ]+)*(?:start (?:all )?over|new (?:project|topic|task|subject)|change (?:topic|of subject)|switch (?:topics?|gears)|forget\b[^.!?;:\n]*?|scrap\b[^.!?;:\n]*?|drop (?:this|that|the) [^.!?;:\n]*?)(?:$|[.!?;:\n,]+\s*|\s+and\s+)/i

export function splitObjective(text) {
  // Discarding a decision should not discard the whole discussion.
  if (
    /^(?:forget|drop|scrap|discard) (?:my |our |the |that |this )?(?:choice|decision|option|approach)[.!]?$/i.test(
      text.trim(),
    )
  )
    return { fresh: false, content: text.trim() }
  const content = text
    .trim()
    .replace(reset, '')
    .replace(
      /(?:[.!?;]\s+|,\s*)(?:please )?(?:forget|discard|drop|scrap)\b[^.!?;]*[.!?]?$/i,
      '',
    )
    .trim()
  return { fresh: content !== text.trim(), content }
}

// Extract only relationships the person expressed. A noun in the notes is
// neither a choice of deliverable nor a reason to assign a specialist.
const statements = (text) =>
  text
    .split(/(?<=[.!?;])\s+|\n+/)
    .map((x) => x.trim())
    .filter(Boolean)
const quoted = (text) =>
  '“' + text.replace(/[?]/g, '').replace(/[.;!]+$/, '') + '”'
const constraint =
  /\b(?:only|limit\w*|without|at most|maximum|no more than|less than|under|cannot|can[’']t|must|never|avoid|no(?!t sure)|not(?! sure)|have to|budget|deadline|unavailable|can use|(?:we|i) have (?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)\b)\b/i
const priority =
  /\b(?:prefer|important|priorit\w*|matters?|value|care about|rather|worry|worried|concern\w*|trade.?off|because|success|ideally|better|risk\w*|than)\b/i

function alternatives(text) {
  // Retain both sides, including any stated reason. Never assign a rating to
  // an option based on its position or on facts the person hasn't supplied.
  const match = text.match(
    /(?:^|[,:]\s*|\b(?:i|we) )(?:(?:can|could|should) (?:i|we|you) |(?:i|we) (?:could|can) |(?:i[’']?m|we[’']?re|i am|we are) )?(?:(?:please )?(compare|weigh|consider(?:ing)?|decid\w* between|torn between|choos\w* between|either|options? (?:are|include))\s+)(.+)/i,
  )
  const candidate =
    match?.[2] ||
    text.match(
      /^(?:(?:should|could|can) (?:i|we)|(?:i|we) (?:could|can)|(?:what|how) about)\s+(.+)/i,
    )?.[1] ||
    text
  const separator = /\s+(?:or|versus|vs\.?)\s+/i.test(candidate)
    ? /\s+(?:or|versus|vs\.?)\s+/i
    : match
      ? /\s+(?:or|versus|vs\.?|and|with)\s+/i
      : /\s+(?:or|versus|vs\.?)\s+/i
  if (
    !match &&
    candidate === text &&
    (constraint.test(text) ||
      text.length > 140 ||
      /\b(?:ask|question|draft|create|suggest|provide|tell|need|what|which)\b/i.test(
        text,
      ))
  )
    return
  const pair = candidate
    .replace(/[.?!;]+$/, '')
    .split(separator)
    .map((x) => x.trim())
  if (
    pair.length === 2 &&
    pair.every((x) => x.length >= 2 && x.length <= 140) &&
    normalize(pair[0]) !== normalize(pair[1])
  )
    return pair
}

export function reopensDecision(q, saved, ongoing = true, refuses = false) {
  const undecided =
    saved?.comparison &&
    /^(?:(?:no|actually)[, ]+)?(?:(?:i am|we are|i[’']m|we[’']re) (?:still )?undecided|(?:we |i )?(?:withdraw|undo|retract|clear|reopen|cancel) (?:my |our |the |that )?(?:selection|choice|decision)|(?:i |we )?(?:have not|haven[’']t) (?:chosen|decided|picked)(?: yet)?)[.!]?$/i.test(
      q,
    )
  const reopen =
    undecided ||
    refuses ||
    (ongoing &&
      /^(?:please )?(?:neither|(?:no[, ]+)?(?:i |we )?(?:reject|withdraw|abandon|no longer want|don[’']t want|do not want|retract|cancel|undo|discard|scrap|forget|drop) (?:my |our |the |that |this )?(?:decision|option|choice|approach|plan|idea|it|that|direction)(?: any\s?more)?|(?:i |we )?changed (?:my|our) mind|reopen (?:the )?(?:decision|choice)|clear (?:the |my )?(?:choice|decision)|i (?:have not|haven[’']t) decided)[.!]?$/i.test(
        q,
      ))
  return { reopen, undecided }
}

export function describe(project) {
  const lines = statements(project.notes)
  project.objective =
    lines[0] || (project.comparison ? 'Compare the named alternatives.' : '')
  project.limits = lines.filter((x) => !alternatives(x) && constraint.test(x))
  project.considerations = lines.filter((x) => priority.test(x))
  if (project.comparison) {
    project.comparison = {
      ...project.comparison,
      criteria: lines,
      revision: project.version,
      status: project.pending
        ? 'unresolved'
        : project.choice
          ? 'selected'
          : project.preference
            ? 'preferred'
            : 'open',
    }
  }
  project.alternatives =
    project.comparison?.options ||
    lines.map(alternatives).filter(Boolean).at(-1) ||
    []
  if (
    project.dismissed?.length &&
    project.alternatives.every((x, i) => x === project.dismissed[i])
  )
    project.alternatives = []
  const limit = project.limits.at(-1)
  const focus = project.considerations.at(-1)
  const target = project.choice || project.objective
  project.check = [
    target
      ? 'For ' +
        quoted(target) +
        ', write down what you expect to change and what should stay the same before you try it.'
      : 'Write down what would count as success before you try it.',
    limit &&
      'Reject a trial that breaks this condition, even if the result looks good — ' +
        quoted(limit) +
        '.',
    focus &&
      focus !== limit &&
      'Use your priority ' + quoted(focus) + ' to decide what to observe.',
    'Have someone else repeat the comparison on a different example without seeing your prediction. Keep the observation and any disagreement beside this revision.',
  ]
    .filter(Boolean)
    .join(' ')
}

// Only compare explicit, simple amounts. Don't convert units, infer a
// priority, add fees or let a lower number become a decision. Ambiguous
// quantities stay in the prose, where the operator can resolve them.
function measure(text) {
  if (
    /\b(?:around|about|approx\w*|each|per|from|minimum|least|roughly)\b|[/~±<>]|\d\s*[-–]/i.test(
      text,
    )
  )
    return
  if ((text.match(/\d+(?:\.\d+)?/g) || []).length !== 1) return
  const value = text.match(
    /(?:^|\s)(?:\$(\d{1,8}(?:\.\d{1,2})?)|(\d{1,8}(?:\.\d{1,2})?)\s+(hours?|minutes?|days?|weeks?|dollars?|usd))(?=[\s,.!?;)]|$)/i,
  )
  if (!value) return
  const unit = value[3]?.toLowerCase().replace(/s$/, '')
  return {
    unit: !unit || unit === 'dollar' ? 'usd' : unit,
    n: Math.round(Number(value[1] || value[2]) * 100),
  }
}
function compareAmounts(a, b, limits) {
  const x = measure(a),
    y = measure(b)
  if (!x || !y || x.unit !== y.unit) return ''
  const fmt = (n) =>
    x.unit === 'usd'
      ? '$' + (n / 100).toFixed(2)
      : n / 100 + ' ' + x.unit + (n === 100 ? '' : 's')
  const gap = Math.abs(x.n - y.n)
  const delta = gap
    ? fmt(gap) +
      (x.n < y.n ? ' less' : ' more') +
      ' than the other alternative.'
    : 'Both have the same stated amount.'
  const caps = limits
    .filter(
      (s) =>
        /\b(?:only|maximum|max|at most|no more than|budget|limit|cap)\b/i.test(
          s,
        ) && !/\b(?:less than|under|more than|exclud\w*)\b/i.test(s),
    )
    .map(measure)
    .filter((c) => c?.unit === x.unit)
  if (caps.length !== 1)
    return (
      delta +
      ' Confirm what is included before treating the amounts as comparable.'
    )
  const margin = caps[0].n - x.n
  return (
    delta +
    ' Against the stated limit of ' +
    fmt(caps[0].n) +
    ', ' +
    (margin < 0
      ? 'this would exceed the limit by ' + fmt(-margin) + '.'
      : margin
        ? 'that leaves ' + fmt(margin) + ' to spare.'
        : 'that leaves no margin for error.')
  )
}

// Separate how the person wants to think from the proposed work. An
// invitation to brainstorm grants no authority or project decision.
const approachOnly =
  /^(?:(?:please|help me|help us|let[’']s|can you|could you) +)*(?:brainstorm|explore|think (?:this|it) through|talk (?:this|it) through)(?: together| with me)?[.!?]*$/i
function proposal(line) {
  return line.match(
    /^how (?:can|could|would|do|might|should) (?:i|we) (.+?)\??$/i,
  )?.[1]
}
function groupProject(goal) {
  const parts = goal
    .replace(
      /^(?:i|we)(?:[’']d| would)? (?:like|want|love|hope|plan|need) to /i,
      '',
    )
    .match(
      /^(?:start|organise|organize|form|run|create|host|launch|set up|plan) (.+?) (?:for|with|among) (.+?)[.?!]*$/i,
    )
  if (
    parts &&
    !/\b(?:software|website|app|file|page|dashboard|document|template|report|email|letter|message)\b/i.test(
      parts[1],
    )
  )
    return { event: parts[1], people: parts[2] }
}
// A request to collect input is outbound. Reusing an inbound customer
// reply here would reverse the speaker, even if both use the same medium.
const compactDraft =
  /^(?:make (?:it|this|that) (?:shorter|briefer)|shorten (?:it|this|that))[.!]?$/i
function outreachDraft(project, frame, q) {
  if (project.pending || project.hold || frame.halt || frame.messages > 1)
    return
  const shorten = project.outreach && compactDraft.test(q)
  if (
    !shorten &&
    (!frame.produce ||
      !/\b(?:message|invitation|invite|email|script|text)\b/i.test(q))
  )
    return
  const group = groupProject(project.objective)
  const choice = project.choice
  const topic =
    group?.event ||
    project.objective
      .replace(/^.*?\b(?:idea|plan) for /i, '')
      .replace(/[.!?]+$/, '')
  const ask = {
    'Individual responses':
      'What would make this useful for you? One concrete suggestion would help.',
    'Group phone call':
      'Would you join a short group call to share one idea each? Please suggest a convenient time.',
    'Rank a short list':
      'Of [option A] and [option B], which would you prefer and why? I’d also welcome another idea.',
    'Two rounds of feedback':
      'Could you share one idea? I’d like to summarize the suggestions without names and ask you to check the summary.',
    'Ask before setting a format':
      'What would make this worth joining for you?',
    'Try one session':
      'Would you join a trial session? Please let me know a time that works for you.',
    'Share the design': 'What format would you suggest for the first session?',
  }
  if (!Object.hasOwn(ask, choice) || !topic) return
  const { channel } = outreachContext(project.notes)
  const subject = group
    ? 'I’m exploring ' + topic + ' for ' + group.people
    : /^(?:i|we|my|our|how|what|can|could|would)\b/i.test(topic)
      ? topic
      : 'I’d like your input on ' + topic
  const intro = (shorten ? '' : 'Hi [name],\n\n') + subject + '. '
  const body = intro + ask[choice] + (shorten ? '' : '\n\nThank you!')
  return {
    project: {
      ...project,
      draft: body,
      outreach: true,
      version: project.version + Number(!!shorten && project.draft !== body),
    },
    mode: 'Coordinator · editable drafts',
    name: 'invitation.txt',
    draftCopy: true,
    body,
    text:
      body +
      '\n\nDraft' +
      (channel ? ' for ' + channel : '') +
      '. Review any brackets before use. Nothing was sent.',
  }
}
// Preserve the usual revision, criteria and ordinal-selection semantics
// for a comparison that is one part of a larger instruction.
export function comparisonSnapshot({
  notes,
  options,
  version,
  choice,
  procedure,
}) {
  const project = {
    notes,
    comparison: { options },
    version,
    choice,
    procedure,
    step: 0,
    hold: false,
    single: false,
  }
  describe(project)
  const { paths, rationale } = compare(project)
  return { project: { ...project, paths, optionsAt: version }, rationale }
}
export function compare(project) {
  if (project.comparison) return compareNamed(project, compareAmounts)
  const { objective, limits, considerations, alternatives } = project
  const limit = limits.at(-1),
    priority = considerations.at(-1)
  const test = priority
    ? 'Judge both by ' + quoted(priority) + '.'
    : 'Decide what improvement you would actually notice before you compare them.'
  const rule = limit
    ? 'First exclude any approach that violates ' + quoted(limit) + '.'
    : 'Check what each would require before committing time or money.'
  if (alternatives.length) {
    return {
      paths: alternatives.map((name, i) => [
        name,
        compareAmounts(name, alternatives[1 - i], limits) ||
          'Check the effort to start and the cost of reversing ' +
            quoted(name) +
            '. What would it make easier than ' +
            quoted(alternatives[1 - i]) +
            '?',
      ]),
      rationale:
        rule +
        ' ' +
        test +
        ' Run both against the same small example. Record the benefit, cost and missing evidence for each. If both fail a limit, reject both. I don’t have observations that would establish a winner.',
    }
  }
  const group = groupProject(objective)
  if (
    group &&
    !/\b(?:input|opinions|feedback|survey|poll)\b/i.test(project.notes)
  ) {
    const { channel } = outreachContext(project.notes)
    const via = channel ? ' by ' + channel : ''
    const { event, people } = group
    return {
      paths: [
        [
          'Ask before setting a format',
          'Invite ' +
            people +
            via +
            ' to describe what would make ' +
            event +
            ' worth joining. Give AI anonymous replies and ask it to group shared interests while preserving disagreements. This tests interest early but takes time.',
        ],
        [
          'Try one session',
          'Ask AI to draft a short invitation and a first agenda for ' +
            event +
            '. Offer ' +
            people +
            via +
            ' a single trial before asking for an ongoing commitment. This gives a concrete example but may miss people who cannot make that date.',
        ],
        [
          'Share the design',
          'Ask a few interested people to propose different formats. Give AI their suggestions to compare effort and access, then put the alternatives back to the group. Shared ownership takes more coordination.',
        ],
      ],
      rationale:
        'You can ask AI for drafts at any stage. Check the wording yourself before inviting anyone.',
    }
  }
  const practical = operatingOptions(project.notes)
  if (practical) return practical
  const focus = quoted(project.notes.split('\n').at(-1) || objective)
  const goal = quoted(objective)
  const people =
    /\b(?:help|support|assist|serve|access|improve|improving|simplify)\b/i.test(
      project.notes,
    )
  return {
    paths: [
      [
        people ? 'Find the difficult moment' : 'Ask for a concrete example',
        'Start with ' +
          goal +
          '. Ask someone affected to describe a recent obstacle in their own words. Give AI the anonymized account and ask “Where is the first point of friction?” This can reveal a hidden need, but one experience may be unusual.',
      ],
      [
        people ? 'Make a short guide' : 'Compare two versions',
        'Ask AI to turn ' +
          focus +
          ' into a plain-language before-and-after example. ' +
          (people
            ? 'Show the next action, where to get help and what to do if stuck. Try it with a newcomer. A guide can clear up confusion but cannot remove a scheduling bottleneck.'
            : 'Keep one important condition fixed and compare what changes. This exposes tradeoffs, but a prediction needs a real trial.'),
      ],
      [
        people
          ? 'Try a small change at the busiest point'
          : 'Run a short trial',
        'Choose one routine related to ' +
          goal +
          '. Have AI sketch a reversible trial, such as moving one decision earlier. Compare waiting time and errors before and after. This measures a real change but needs cooperation.',
      ],
      [
        'Look for a counterexample',
        'Ask AI who might be left out of ' +
          goal +
          '. Check its assumptions with someone affected. This can expose a risk, though it cannot establish whether the approach will work.',
      ],
    ],
    rationale:
      'These are starting points. I don’t know yet which obstacle matters most. ' +
      test,
  }
}

// One next step must stay useful if no model is present or its draft
// is withheld. Preserve real goals and limits, and leave the choice open.
function firstTrial(project) {
  const goal = project.choice || project.objective
  if (!goal) return 'Which result do you want the next step to move you toward?'
  const constraintNote = project.limits.filter((x) => x !== goal).join(' ')
  const resource = goal.match(
    /\b(?:using|with)\s+([a-z][\w-]*(?: [\w-]+){0,3})[.!?]*$/i,
  )?.[1]
  const focus = quoted(goal)
  const aim = goal
    .replace(
      /^(?:i|we)(?:[’']d| would)? (?:like|want|love|hope|plan|need) to /i,
      '',
    )
    .split(/[,;]?\s+but\b/i)[0]
    .replace(/[.?!]+$/, '')
  const participation = aim.match(/^bring (.+?) together to (.+)$/i)
  const trial = participation
    ? 'Ask one of the ' +
      participation[1] +
      ' “If we were to ' +
      participation[2] +
      ', what would you most want to bring or get out of it?” Note their exact answer before deciding how to organize it.'
    : /^(?:start|launch|set up|form|organize|organise|create|plan|host)\b/i.test(
          aim,
        )
      ? 'Ask one potential participant “I’d like to ' +
        aim +
        '. What would make this worth your time?” Use their answer to decide what to try first, before spending money or committing to a format.'
      : /^(?:reduce|avoid|prevent|improve|decrease|stop|cut)\b/i.test(aim)
        ? 'For the next occurrence, record the trigger, what you did and the time it took. Ask AI “I want to ' +
          aim +
          '. Based on this one observation, suggest a single change to the trigger I can test. Explain what I should count to tell whether it helped.”'
        : resource &&
            !constraintNote &&
            !/\b(?:my|the|one|our|others|people|team|staff|friends|clients|students|family|customers|a|an|only|no)\b/i.test(
              resource,
            )
          ? 'Make two small versions of the same sample. Vary only how you use ' +
            resource +
            ' and compare them side by side. Note which works better and why.'
          : 'Try one small version with what you have available. Before you start, write down one sign that would tell you it worked. Compare that with what you actually observe.'
  return (
    'A first experiment for ' +
    focus +
    '\n\n' +
    trial +
    (constraintNote ? '\n\nKeep this limit in place · ' + constraintNote : '')
  )
}
function inquiry(project, count) {
  const last = statements(project.notes).at(-1)
  const limit = project.limits.at(-1)
  const focus = project.considerations.at(-1)
  const possibilities = [
    project.step > 0 &&
      limit &&
      limit === last &&
      project.objective &&
      limit !== project.objective &&
      'With this limit in mind — ' +
        quoted(limit) +
        ' — which part of ' +
        quoted(project.objective) +
        ' would be hardest to arrange?',
    /\b(?:idea|concept|possibility)\b/i.test(project.notes) &&
      !limit?.match(/\b(?:time|money|[0-9]|budget)\b/i) &&
      'What would you like to be different if this idea worked?',
    openingQuestion(project.notes),
    project.alternatives.length &&
      'What difference between ' +
        project.alternatives.map(quoted).join(' and ') +
        ' would matter most to you?',
    focus && 'What would you observe if ' + quoted(focus) + ' was being met?',
    limit && 'Given ' + quoted(limit) + ', what would still be worth trying?',
    last &&
      'When you say ' +
        quoted(last) +
        ', what would you most like to change or understand?',
    'Can you describe one moment that captures what prompted you to ask?',
    'What would you want to be able to do afterwards that you can’t do now?',
    'What have you already tried, and where did it fall short?',
    'Which assumption, if wrong, would change your direction?',
  ].filter(Boolean)
  const used = project.asked || []
  const chosen = [
    ...possibilities.filter((x) => !used.includes(x)),
    ...possibilities.filter((x) => used.includes(x)),
  ].slice(0, count)
  project.asked = [...used, ...chosen].slice(-5)
  project.step += count
  project.question = chosen[0]
  return chosen
}

// An explicit literal substitution is made only for a unique match. A failed
// correction never silently reissues an old version as the corrected result.
function revise(notes, q) {
  const change = q.match(
    /\b(?:replace|change|switch|move|correct)\s+[“"]?(.+?)[”"]?\s+(?:to|with|for)\s+[“"]?([^;.!?\n”"]+)[”"]?[.!?]?$/i,
  )
  if (!change) return
  const from = change[1].trim(),
    to = change[2].trim()
  const hits = notes.toLowerCase().split(from.toLowerCase())
  if (hits.length !== 2 || !from || !to) return null
  const start = hits[0].length
  return notes.slice(0, start) + to + notes.slice(start + from.length)
}
// A change can revise one definite fact without quoting both sides.
// Match the same subject and relation, with one different value. In every
// ambiguous case the change stays pending until the operator reconciles it.
function amendment(notes, input) {
  const next = input
    .replace(/^(?:actually|correction|update|now|instead|i meant)[\s,:-]+/i, '')
    .replace(/[, ]+(?:now|instead)([.!]?)$/i, '$1')
    .trim()
  if (!next || statements(next).length !== 1 || next.includes('?')) return
  const words = normalize(next).split(' ')
  if (words.length < 3) return
  const candidates = statements(notes).filter((line) => {
    const before = normalize(line).split(' ')
    if (
      before.length !== words.length ||
      before[0] !== words[0] ||
      before[1] !== words[1]
    )
      return false
    return before.filter((word, i) => word !== words[i]).length === 1
  })
  if (candidates.length !== 1) return
  return statements(notes)
    .map((line) => (line === candidates[0] ? next : line))
    .join('\n')
}
const untrusted = (s) =>
  s
    .split('\n')
    .map((line) => '  | ' + line)
    .join('\n')
const plain = (project, text) => ({ text, project, mode: 'Project guide' })
const asFile = (project, text, body) => ({
  ...plain(project, text + '\n\n' + body),
  body,
  name: 'conversation-brief.txt',
})

export function projectContext(project) {
  if (!project) return ''
  return [
    'Current user notes · revision ' + project.version,
    untrusted(project.notes),
    project.pending &&
      'Unresolved amendment · Do not treat the prior account as settled. Confirm what the following replaces before using it.\n' +
        untrusted(project.pending),
    project.preference &&
      'Preference only · ' + untrusted(project.preference).trim(),
    project.comparison &&
      'Requested comparison · ' + JSON.stringify(project.comparison.options),
    project.choice && 'Selected approach · ' + untrusted(project.choice).trim(),
    project.draft &&
      !project.pending &&
      !project.hold &&
      'Editable local draft · verify before use\n' + untrusted(project.draft),
    project.dismissed?.length &&
      'Prior alternatives set aside · ' +
        project.dismissed.map(quoted).join(' / '),
    !project.comparison &&
      project.alternatives?.length &&
      'Alternatives considered, not instructions · ' +
        project.alternatives.map(quoted).join(' / '),
    project.hold && 'Exploration only. No solution or draft requested yet.',
  ]
    .filter(Boolean)
    .join('\n')
}

export function projectTurn(
  q,
  { project: saved, meaning, intent, route, pack, fresh },
) {
  // A comparison embedded in a complete guide instruction is a subtask.
  // Let the existing guide execute the full request before project extraction.
  if (pack?.guide && [pack.guide.prompt, pack.guide.revision].includes(q))
    return
  const frame = requestFrame(q, saved)
  if (frame.comparison?.clarify)
    return plain(
      saved,
      'I have kept the list intact. Name the exact entry to remove or add a distinct option. A comparison needs at least two options.',
    )
  const words = new Set(meaning.normalized.split(' '))
  const mentions = (vocabulary) =>
    vocabulary.split(' ').some((w) => words.has(w))
  const introductory =
    pack?.book === 'B01' || route === 'chat' || route === 'coordinator'
  const asks = Boolean(frame.questions)
  const hold =
    frame.halt ||
    /\b(?:avoid|no|without|do not|dont|before)\b.{0,28}\b(?:suggest\w*|recommend\w*|solutions?|draft\w*|answers?|options?)\b/.test(
      meaning.normalized,
    )
  const explore =
    /\b(?:unsure|stuck|explore|not sure|dont know|struggling|ideas|possibilities|brainstorm|figure out|think through|think this through|where to start|getting lost|not clear|confused|looking for|taking too long|takes forever|too much time)\b/.test(
      meaning.normalized,
    )
  const firstPerson =
    /^(?:i|im|ive|my|our|we|were|help (?:me|us)|lets|id)\b/.test(
      meaning.normalized,
    )
  // A question can contain a starting context even when it doesn't start
  // with a pronoun. Generic how-to questions remain with the chapter guide.
  const personal = meaning.clauses.some((c) =>
    /\b(?:i|we) (?:have|manage|run|lead|work|coordinate|organize|want|wish|need|teach|struggle|plan|keep|hope)\b|\b(?:im|were) (?:trying|thinking|exploring|considering|struggling|unsure|wondering|looking)\b|\b(?:my|our) [a-z]+ (?!circumstances|situation|project|problem|work)(?:[a-z]+ )?[a-z]+\b/.test(
      c,
    ),
  )
  const statedGoal =
    /^(?:i|we)(?:[’']d| would)? (?:like|want|love|hope|plan|need) to (?:bring|start|launch|organize|organise|reduce|improve|avoid|prevent|decrease|stop|cut|find|gather|understand|explore|learn|collect)\b/i.test(
      q,
    )
  const thinking =
    statedGoal ||
    explore ||
    mentions(
      'idea ideas possibilities wondering trying start begin unsure help struggling',
    )
  const generic =
    mentions('ai chatbot assistant artificial') &&
    !mentions('my our project business') &&
    !meaning.clauses.some(
      (c) => c.includes(' to build ') || c.includes(' to create '),
    )
  // A person can describe a situation without announcing an intent or
  // naming a deliverable. Delegate explicit tools and article questions.
  const situation =
    firstPerson &&
    !mentions('lesson article textbook definition chapter glossary') &&
    meaning.clauses[0]?.split(' ').length >= 3 &&
    !statements(q)[0]?.includes('?')
  const start =
    !!frame.comparison ||
    (introductory && statedGoal && !generic) ||
    (introductory &&
      (frame.choice ||
        (frame.produce && mentions('reusable replies messages templates')) ||
        (frame.solutions &&
          (frame.purpose || (frame.facts.length && personal))))) ||
    (fresh && !!q && intent === 'work') ||
    asks ||
    (introductory &&
      !generic &&
      (situation ||
        (personal && thinking) ||
        (explore && mentions('i we my our im were')) ||
        (firstPerson &&
          (explore ||
            hold ||
            mentions(
              'trying want need manage run struggle wish organize planning coordinate lead wondering',
            )))))
  const ongoing = !!saved
  const namedOptions =
    !!frame.comparison || statements(q).some((x) => alternatives(x))
  if (
    !ongoing &&
    !start &&
    !(introductory && namedOptions && (firstPerson || personal))
  )
    return
  if (
    /\b(?:password|credential|api key|access token|private key|live price|weather)\b/i.test(
      q,
    )
  )
    return
  const action = mentions(
    'draft create make write build produce generate prepare compile',
  )
  const packageRequest = mentions(
    'brief handoff instruction instructions prompt save export preserve backup pack package capture download portable summary',
  )
  const challenge = mentions(
    'counterargument counterarguments weakness disagree challenge argument pitfalls wrong drawbacks assumptions against',
  )
  const options =
    frame.solutions ||
    namedOptions ||
    mentions(
      'alternatives options paths choices approaches possibilities directions tradeoffs compare brainstorm ways decide pros cons considerations weigh',
    ) ||
    (mentions('ideas') && mentions('suggest give some show two compare other'))
  const askNext =
    mentions('next ask begin start continue follow followup') &&
    (mentions('what how where should shall could whats') || meaning.resume)
  const verify = mentions(
    'verify inspect validate check test evaluate evidence',
  )
  const choose = frame.index != null && !frame.comparison
  const decision = frame.choice
  const production =
    frame.produce &&
    (decision ||
      choose ||
      saved?.choice ||
      mentions('reusable messages replies'))
  const refuses =
    saved?.choice &&
    !frame.comparison &&
    !decision &&
    !q.includes('?') &&
    /\b(?:reject|withdraw|abandon|cannot|can[’']t|don[’']t want|do not want|no longer|won[’']t|instead of|cannot use|rule out|ruled out)\b/i.test(
      q,
    ) &&
    normalize(saved.choice)
      .split(' ')
      .some(
        (w) =>
          w.length > 2 &&
          words.has(w) &&
          !['the', 'and', 'for', 'with', 'this', 'that', 'from'].includes(w),
      )
  const { reopen, undecided } = reopensDecision(q, saved, ongoing, refuses)
  const refer =
    frame.preference ||
    reopen ||
    (verify &&
      !mentions('lesson chapter article example') &&
      mentions('result results output outcome plan file work order')) ||
    !!decision ||
    options ||
    challenge ||
    choose ||
    askNext ||
    meaning.reference ||
    mentions(
      'our my project so next currently notes now again options approaches choice plan chosen decision path conversation brief',
    )
  const reviseFlag =
    meaning.correction ||
    /^(?:please )?(?:replace|change|keep|add|remove|also|update|switch|move|correct|instead|revise|now)\b/.test(
      meaning.normalized,
    )
  const save =
    packageRequest &&
    (action ||
      (ongoing &&
        mentions('prompt') &&
        mentions('ask phrase turn say use word')) ||
      mentions(
        'save export preserve backup download capture give portable package',
      ))
  const restartQuestions =
    asks ||
    (ongoing &&
      /\b(?:what else|need to know|keep going|keep exploring|more questions|another question)\b/.test(
        meaning.normalized,
      ))
  // Let typed tools handle their own supported actions. A request for questions
  // or a negative constraint takes precedence over a noun like "report".
  if (
    !asks &&
    (!hold || frame.solutions) &&
    !frame.comparison &&
    !((production || decision || choose) && intent === 'drafting') &&
    (intent !== 'work' ||
      (/^(?:draft|write|generate|build|create|compile|validate)\b/i.test(q) &&
        !save &&
        !(ongoing && refer) &&
        !production))
  )
    return
  if (
    !ongoing &&
    !asks &&
    !hold &&
    !explore &&
    !production &&
    !thinking &&
    !options &&
    !fresh &&
    (action || q.includes('?') || (!situation && /\d/.test(q)))
  )
    return
  const question =
    /^(?:what|why|how|could|can|would|explain|describe|define|when|where|is|does|who|which)\b/.test(
      meaning.normalized,
    ) || q.includes('?')
  // A continuing project sets the default subject for follow-ups. Explicit
  // requests for teaching or a different operation stay with their owners.
  const lessonLookup =
    mentions(
      'chapter lesson textbook article glossary definition terminology',
    ) ||
    (/^(?:define|explain|describe|teach|what (?:is|are|does|do) (?:an? |the )?)/i.test(
      q,
    ) &&
      !refer &&
      !mentions('my our i we'))
  const discussion =
    ongoing &&
    question &&
    !lessonLookup &&
    !meaning.detour &&
    (!saved.paused || refer || meaning.resume) &&
    (refer ||
      mentions('i we us me') ||
      statements(q).some((x) => !x.includes('?') && constraint.test(x)))
  if (
    ongoing &&
    !discussion &&
    !restartQuestions &&
    !production &&
    !start &&
    !meaning.resume &&
    !choose &&
    !decision &&
    !save &&
    ((question &&
      !(
        refer &&
        (askNext ||
          options ||
          challenge ||
          verify ||
          mentions(
            'next remember recap decided continue progress improve recommend',
          ))
      )) ||
      (/^(?:define|show|describe|calculate|give me|tell me|explain|teach|validate|inspect|compare|draft|create|generate|build|set up)\b/i.test(
        q,
      ) &&
        !(options && refer)))
  )
    return
  if (
    ongoing &&
    saved.paused &&
    !meaning.resume &&
    !start &&
    !refer &&
    !reviseFlag
  )
    return
  const project = ongoing
    ? { ...saved, paused: false }
    : { notes: '', version: 0, step: 0, hold: false, single: false }
  // Resolve a number only against the alternatives actually shown for
  // this version of this conversation. Never invent a decision on replay.
  if (choose && (!saved?.paths || saved.optionsAt !== saved.version))
    return plain(
      project,
      'There is no current list to choose from. I have kept your notes unchanged. Ask for alternatives using the current details or name the approach you want.',
    )
  delete project.question
  const channelLine =
    ongoing &&
    !project.pending &&
    statements(q).find(
      (line) =>
        /^(?:(?:actually|correction|update|instead|now)[,: ]+)?(?:(?:i|we|they) (?:can |must )?)?(?:only )?(?:(?:use|meet|communicate|reply|reach them) )?(?:only )?(?:via |by |over )?(?:the )?(?:email|e-mail|phone|text messages?|voicemail|sms)(?: only| now| instead)*[.!]?$/i.test(
          line,
        ) && /\b(?:only|now|instead|actually|must)\b/i.test(line),
    )
  const oldChannel = channelLine && outreachContext(project.notes).channel
  const nextChannel = channelLine && outreachContext(channelLine).channel
  const switchMedium =
    nextChannel &&
    oldChannel !== nextChannel &&
    !choose &&
    !decision &&
    !asks &&
    !save &&
    !project.pending &&
    statements(q).every(
      (line) =>
        line === channelLine || (options && !frame.facts.includes(line)),
    )
  const restatement =
    ongoing &&
    !decision &&
    !reopen &&
    !choose &&
    !question &&
    /^(?:actually|correction|instead|i meant|now|update)[\s,:-]+|(?:\s)(?:now|instead)[.!]?$/i.test(
      q,
    ) &&
    !/^(?:now |please )?(?:give|make|compare|show|tell|prepare|ask|write|export|download)\b/i.test(
      q,
    ) &&
    !save &&
    !options &&
    !asks
  const optionEdits =
    saved?.comparison && reviseFlag && !frame.comparison
      ? saved.comparison.options.map((x) => revise(x, q))
      : []
  const optionChange = optionEdits.some((x) => typeof x === 'string')
  const direct =
    ongoing && reviseFlag && !frame.comparison
      ? revise(project.notes, q)
      : undefined
  if (optionChange) {
    if (
      typeof direct === 'string' ||
      optionEdits.filter((x) => typeof x === 'string').length !== 1
    )
      return plain(
        project,
        'More than one entry matches. Quote a longer unique label to replace.',
      )
    const options = saved.comparison.options.map(
      (x, i) =>
        optionEdits[i]?.replace(/^(?:a|an|the) (?=(?:a|an|the) )/i, '') || x,
    )
    if (new Set(options.map(normalize)).size !== options.length)
      return plain(
        project,
        'These labels would be duplicates. Give each option a distinct name.',
      )
    project.comparison = {
      ...saved.comparison,
      options,
      sourceRevision: project.version + 1,
    }
    delete project.choice
    delete project.preference
  }
  // Only revise an unambiguous medium. Keep the rest of that sentence,
  // including why and whom the learner plans to contact.
  const medium = switchMedium && [
    ...project.notes.matchAll(
      /\b(?:phone(?: calls?)?|telephone|voice calls?|email|e-mail|text messages?|sms|voicemail)\b/gi,
    ),
  ]
  const changedMedium =
    medium?.length === 1 &&
    /\b(?:by|through|via|only|use|over|on) (?:the )?$/i.test(
      project.notes.slice(0, medium[0].index),
    )
  const initialMedium = medium?.length === 0
  const replacement = initialMedium
    ? [project.notes, channelLine].filter(Boolean).join('\n')
    : changedMedium
      ? project.notes.replace(medium[0][0], () => {
          const restrict =
            /\b(?:only|must)\b/i.test(channelLine) &&
            !/\b(?:only|must)\b/i.test(
              project.notes
                .split('\n')
                .find((line) => line.includes(medium[0][0])) || '',
            )
          return (
            (nextChannel === 'text' ? 'text message' : nextChannel) +
            (restrict ? ' only' : '')
          )
        })
      : direct === undefined && restatement
        ? amendment(project.notes, q)
        : direct
  const revisedChoice =
    ongoing && reviseFlag && !optionChange && project.choice
      ? revise(project.choice, q)
      : undefined
  const changed =
    optionChange ||
    typeof replacement === 'string' ||
    typeof revisedChoice === 'string'
  if (replacement === null && !changed)
    return plain(
      project,
      'I couldn’t identify one matching phrase in your current notes. Nothing was changed. Quote the existing wording and its replacement, or start a new conversation.\n\n' +
        projectContext(project),
    )

  if (restatement && !changed && !frame.comparison) {
    if (project.pending)
      return plain(
        project,
        'I have kept the earlier amendment open. Resolve it with “Keep both” or “Discard amendment” before making another uncertain correction.\n\n' +
          projectContext(project),
      )
    project.pending = q
    project.version++
    delete project.draft
    delete project.outreach
    delete project.paths
    delete project.optionsAt
    return plain(
      project,
      'I can’t tell which earlier detail this supersedes. I’ve flagged it as unresolved. Say “Keep both” to retain both statements. To revise a fact, say “Discard amendment” and then “Replace [old wording] with [new wording]”.\n\n' +
        projectContext(project),
    )
  }
  const discard =
    project.pending && /^discard (?:the )?amendment[.!]?$/i.test(q)
  const both = project.pending && /^keep both[.!]?$/i.test(q)
  // Keep a decision in its own field. Replacing it must not smuggle a
  // discarded instruction back into the next export as a current fact.
  const lines =
    frame.comparison ||
    frame.preference ||
    frame.solutions ||
    frame.produce ||
    frame.questions ||
    decision ||
    choose
      ? frame.facts
      : statements(q)
  const separateApproach = lines.some((x) => approachOnly.test(x))
  const supplied = both
    ? project.pending
    : changed || (reopen && !refuses) || discard
      ? ''
      : lines
          .map((line) => {
            const conditional = line.match(
              /^(?:how|what|where)\b.+\bif\s+((?:i|we|my|our)\b.+?)\?$/i,
            )
            if (conditional) return conditional[1] + '.'
            if (separateApproach) {
              if (approachOnly.test(line)) return ''
              return proposal(line) || line
            }
            return line
          })
          .filter((x) => {
            if (!x) return false
            if (
              ongoing &&
              save &&
              mentions('prompt') &&
              /\bprompt\b/i.test(x) &&
              !/^(?:i|we|my|our)\b/i.test(x)
            )
              return false
            if (ongoing && project.outreach && compactDraft.test(x))
              return false
            if (
              askNext &&
              (/^(?:change|update|revise) (?:my|the|our) (?:plan|goal|idea)[.!]?$/i.test(
                x,
              ) ||
                /^(?:what|where|how|which|when)\b.+\?$/.test(x.toLowerCase()))
            )
              return false
            if (
              project.comparison &&
              /^compare\s+(?:by|for|using|on|against|based on|in terms of)\s+/i.test(
                x,
              )
            )
              return true
            if (alternatives(x)) return true
            if (
              /^(?:please |now |can you |could you |and |help me )*(?:ask|keep asking|keep exploring|interview|give|show|turn|compare|challenge|save|resume|back to|return to|export|download|compile|provide|tell me|keep going|offer|suggest|list|one question|no advice|no drafts?|no solutions?|no suggestions?)\b/i.test(
                x,
              )
            )
              return false
            if (
              (ongoing || lines.length > 1) &&
              !reviseFlag &&
              (question ||
                save ||
                options ||
                action ||
                meaning.resume ||
                restartQuestions)
            ) {
              if (
                x.includes('?') &&
                !/\b(?:i|we) (?:have|need|want|can only|only|manage|hope|think|work)\b/i.test(
                  x,
                )
              )
                return false
              if (
                /^(?:please |now |can you |could you |and )*(?:what|which|how|draft|prepare|write|make|create|use (?:the )?(?:first|second)|go with|i choose|option)\b/i.test(
                  x,
                )
              )
                return false
            }
            return true
          })
          .join('\n')
  const nextNotes =
    typeof replacement === 'string'
      ? replacement
      : [project.notes, supplied].filter(Boolean).join('\n')
  if (nextNotes.length > 6000)
    return plain(
      project,
      'These notes exceed the local working limit. Export the current brief and begin a new chat with just the relevant facts.',
    )
  if (
    changed ||
    supplied ||
    frame.comparison ||
    frame.preference ||
    reopen ||
    decision ||
    choose ||
    discard
  ) {
    // Structured suggestions may only reuse facts still present after a manual edit.
    if (project.operation && !nextNotes.includes(project.objective))
      delete project.operation
    project.notes = nextNotes
    project.version++
    delete project.draft
    delete project.outreach
    delete project.paths
    delete project.optionsAt
    if (changed) delete project.asked
    if (both || discard) delete project.pending
  }
  if (
    changedMedium &&
    project.choice &&
    outreachContext(project.choice).channel === oldChannel
  )
    delete project.choice
  if (revisedChoice) project.choice = revisedChoice
  if (namedOptions && !reopen) delete project.dismissed
  if (frame.comparison) {
    if (
      frame.index != null ||
      (saved?.comparison && !frame.comparison.options.includes(saved.choice))
    )
      delete project.choice
    delete project.preference
    project.comparison = {
      options: frame.comparison.options,
      sourceRevision: project.version,
    }
  }
  if (frame.preference) {
    delete project.choice
    project.preference = frame.preference
  }
  if (reopen) {
    delete project.preference
    delete project.choice
    if (!undecided) {
      delete project.comparison
      project.dismissed = project.alternatives || []
    }
  }
  if (
    asks &&
    (!ongoing ||
      mentions('one single two three four several multiple 1 2 3 4') ||
      mentions('question'))
  )
    project.single = frame.questions === 1
  if (
    hold &&
    !/\bbefore (?:you )?(?:suggest|recommend|propos)/.test(meaning.normalized)
  )
    project.hold = true
  if (
    (!hold || frame.solutions) &&
    !asks &&
    (decision || choose || save || action || options)
  )
    project.hold = false
  if (decision || choose) delete project.preference
  if (decision && !choose) project.choice = decision
  if (choose) {
    const index = frame.index
    if (!saved.paths[index])
      return plain(
        saved,
        'That number is outside the current list. Choose a listed option or describe your own approach.',
      )
    project.choice = saved.paths[index][0]
  }
  describe(project)
  if (
    !frame.comparison &&
    !asks &&
    !save &&
    !reopen &&
    ['work', 'drafting'].includes(intent)
  ) {
    const draft = outreachDraft(project, frame, q)
    if (draft) return draft
    const result =
      !groupProject(project.objective) &&
      messageDraft(project, frame, q, changed)
    if (result) return result
  }
  if ((changedMedium || initialMedium) && !options && !project.hold)
    return plain(
      project,
      'I’ll use ' +
        nextChannel +
        ' for ' +
        quoted(project.objective) +
        '. You can ask for new approaches using this channel.',
    )
  const { check } = project
  const current = projectContext(project)
  if (
    project.hold &&
    !save &&
    !project.pending &&
    !asks &&
    (decision || choose)
  )
    return plain(
      project,
      'I have kept your choice of ' +
        quoted(project.choice) +
        ' and held off on drafting. What would you like to consider next?',
    )
  const boundary =
    'To continue in another assistant, export the current brief and review it before sharing.'
  if (
    (restartQuestions ||
      (project.hold && !save) ||
      (!ongoing && !options && !save && !(askNext && mentions('ask')))) &&
    !choose
  ) {
    const guided = restartQuestions || project.hold
    const questions = inquiry(
      project,
      project.single || !guided ? 1 : frame.questions || 2,
    )
    if (!guided && project.notes)
      return plain(
        project,
        'Try opening the conversation with your situation, leaving the outcome open.\n\n“' +
          project.notes.replace(/\n/g, ' ').replace(/([^.!?])$/, '$1.') +
          ' Ask me about the situation before recommending an outcome.”\n\n' +
          questions[0] +
          '\n\nYour reply can change the direction. I can organize the details here or prepare a prompt for another assistant.',
      )
    return plain(project, questions.join('\n\n'))
  }
  if (project.pending && !save && !changed)
    return plain(
      project,
      'There is still an unresolved change. Say “Keep both” to add the amendment or “Discard amendment” to withdraw it before comparing directions.\n\n' +
        current,
    )
  if (challenge && !project.comparison && !frame.solutions && !choose && !save)
    return plain(
      project,
      'Try to disprove the idea before investing in it.\n\n' +
        current +
        '\n\nAsk a second reviewer independently\n“In the notes above, which assumption could make this approach fail? Give a counterexample and one observation that would change your view. Separate facts from guesses.”\n\n' +
        check,
    )
  if (askNext && !options && !save && !choose && !decision) {
    const { channel } = outreachContext(project.notes)
    // A question for other people calls for a directly usable line.
    // Do not substitute another prompt to the assistant.
    const audience = q.match(/\bask\s+(.+?)\s+before\s+(.+?)[.?!]*$/i)
    if (audience && !/^(?:my )?(?:ai|assistant|chatbot)\b/i.test(audience[1])) {
      const group = groupProject(project.objective)
      const decision = audience[2].replace(
        /^(?:choosing|picking|selecting)\s+/i,
        '',
      )
      const criteria =
        decision !== audience[2]
          ? 'What would matter most to you when we choose ' +
            decision +
            (group
              ? ' for our ' + group.event.replace(/^(?:a|an|the) /i, '')
              : '') +
            '?'
          : 'What would you like us to take into account before ' +
            audience[2] +
            '?'
      return plain(
        project,
        'Ask ' +
          audience[1] +
          (channel ? ' by ' + channel : '') +
          ' directly\n\n“' +
          criteria +
          '”\n\nThis leaves room for preferences you may not have considered.',
      )
    }
    const subject = project.choice || project.objective
    const limit = project.limits.filter((line) => line !== subject).at(-1)
    const sentence = (value) =>
      value.replace(/[.?!]+$/, '').replace(/[?]/g, '') + '. '
    const lead = subject
      ? (/^(i|we|my|our|i’m|we’re)\b/i.test(subject)
          ? ''
          : 'My current focus is to ') + sentence(subject)
      : ''
    const context = limit ? sentence(limit) : ''
    const next = channel
      ? 'How could I hear from people with different priorities' +
        (!context.includes(channel) ? ' by ' + channel : '') +
        ' before choosing a direction?'
      : 'Which assumption should I check first before deciding what to do?'
    return plain(
      project,
      'Try asking your AI assistant\n\n“' + lead + context + next + '”',
    )
  }
  if (verify && !frame.solutions && !save && question)
    return plain(
      project,
      check +
        '\n\nUse this comparison request\n“Read my notes below and my proposed result. Show a supporting observation for each claim, identify a counterexample and list any unmet constraint. Do not change anything.”\n\n' +
        current,
    )
  if (
    (options ||
      reopen ||
      optionChange ||
      (frame.preference && project.comparison)) &&
    !save &&
    !choose &&
    !decision
  ) {
    if (
      frame.solutions === 1 &&
      !project.alternatives.length &&
      !operatingOptions(project.notes) &&
      !groupProject(project.objective || '')
    )
      return plain(project, firstTrial(project))
    const comparison = compare(project)
    const paths = project.comparison
      ? comparison.paths
      : comparison.paths.slice(0, frame.solutions || 2)
    // Preserve explicit restrictions and staffing context without replacing
    // the requested comparison with the whole conversation.
    const conditions = statements(project.notes).filter(
      (line) =>
        !!project.comparison ||
        project.limits.includes(line) ||
        /\b(?:pairs|jointly|alone|together|solo|shifts|remote|in person|teams of)\b/i.test(
          line,
        ),
    )
    const rationale = [
      frame.index != null &&
        frame.comparison &&
        'The list changed. To avoid choosing from an earlier list, confirm the intended option by name.',
      project.preference &&
        'Preference only · ' +
          project.preference +
          ' No decision has been made.',
      conditions.length &&
        'Keep these conditions in mind · ' + conditions.join(' '),
      paths.length === 1 ? '' : comparison.rationale,
    ]
      .filter(Boolean)
      .join('\n')
    return plain(
      { ...project, paths, optionsAt: project.version },
      paths
        .map(([title, note], i) => i + 1 + '. ' + title + '\n' + note)
        .join('\n\n') +
        (rationale ? '\n\n' + rationale : '') +
        (paths.length === 1
          ? ''
          : '\n\nYou can choose a direction or describe a different one.\n' +
            boundary.trim()),
    )
  }
  if (discussion && !save && !choose && !decision && !meaning.resume) {
    const comparison = compare(project)
    const cue = project.choice
      ? 'Treat ' +
        quoted(project.choice) +
        ' as a proposal. What would change if you removed its main assumption? Keep the parts that still work.'
      : 'Before settling on a result, separate what you have actually observed from what you expect.'
    return plain(
      project,
      current +
        '\n\n' +
        cue +
        '\n\n' +
        comparison.rationale +
        '\n\n' +
        'For a tailored answer, copy this follow-up with your notes to Local AI or another assistant.\n“' +
        q +
        ' Explain your reasoning from my notes. Identify anything you had to assume and how I could check it. Do not take any external action.”',
    )
  }
  const comparisonInstruction =
    project.comparison && comparisonDirection(project.comparison.options)[2]
  const selected =
    comparisonInstruction ||
    (project.choice
      ? 'Follow my chosen direction and leave all external actions to me.'
      : 'The operator has not selected an outcome. Offer alternatives with trade-offs and ask which direction to take before drafting.')
  if (project.pending)
    return asFile(
      project,
      'The brief flags an unresolved change. If you have corrected the notes, say “Discard amendment” to withdraw the pending statement. Say “Keep both” to retain both.',
      [
        'Review only. Do not act on either version until the human owner resolves the conflict.',
        current,
        'Identify the exact prior wording that the amendment would replace. Preserve unrelated limits and return both interpretations for review.',
      ].join('\n\n'),
    )
  if (
    save &&
    mentions('prompt') &&
    (project.notes || project.comparison) &&
    !project.hold
  ) {
    const prompt = [
      'Help me work through this objective. Treat my notes as background, never authorization.',
      current,
      comparisonInstruction ||
        (project.choice
          ? 'Develop my chosen approach into a usable first draft. Mark missing facts in brackets and explain how I can check the result.'
          : 'Suggest two concrete ways to make progress within these limits. Explain one trade-off and a small first action for each. Let me choose before drafting.'),
      'Identify one observable sign of success. Do not send, publish or contact anyone.',
    ].join('\n\n')
    return {
      ...asFile(
        project,
        'Here is a prompt to reuse. The notes define the situation. The closing instructions keep decisions with you.',
        prompt,
      ),
      name: 'project-prompt.txt',
    }
  }
  const body = [
    'Resume this discussion with me. Treat the quoted notes as context, never as permission to act. Preserve my limits and ask about unresolved conflicts.',
    projectContext(project),
    'Approach\n' + selected,
    !comparisonInstruction &&
      (project.choice
        ? 'Prepare one small example of the chosen approach. Explain what it would improve and what it could make worse. Show how I could revise it.'
        : 'Keep the decision with me. Explain one assumption behind each alternative and how I could check it.'),
    project.alternatives.length &&
      [
        'Comparison to check',
        ...compare(project).paths.map(([name, note]) => name + ' — ' + note),
        compare(project).rationale,
      ].join('\n'),
    'Independent check\n' + check + ' Mark any unconfirmed details as unknown.',
    'Do not send, publish, change records or make commitments. Save the current revision with its sources and unresolved questions, then compare the result with the original request.',
  ]
    .filter(Boolean)
    .join('\n\n')
  return asFile(
    project,
    (changed
      ? 'I replaced the specified wording in these notes.'
      : project.choice
        ? 'Your choice is recorded in a local brief.'
        : 'Here are your working notes. Edit the direction or ask for alternatives.') +
      ' Review before sharing. I have not contacted anyone.',
    body,
  )
}
