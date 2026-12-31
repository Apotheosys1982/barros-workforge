// Product orientation and open-ended discovery precede subject retrieval.
// A question about *using* AI may contain a profession, not an instruction
// to run a tool. Never promote our illustrations into the user's brief.
import { normalize } from './semantic-core.js'

// Each worked example has its own input, result and a check a reader can
// perform without an AI account. Select by the work, not the business name.
const practices = {
  explain: {
    purpose: 'Explain a difficult idea two ways and check where the analogy breaks down.',
    material: 'a concept someone struggles to explain',
    input: 'Why can the same amount of work take longer with two people?',
    instruction:
      'Explain this in everyday language with one example. Then show a case where the opposite is true.',
    example:
      'Two people writing the same paragraph may spend longer agreeing on edits than one writer would spend drafting it. If each person checks a different chapter, they can finish sooner.',
    check:
      'Look for the condition that changes the answer. Here it’s whether people can work independently. Try changing that condition and asking again.',
  },
  reply: {
    purpose: 'Turn a recurring question into a reply you can reuse without making a promise.',
    material: 'one common request and the facts you’re allowed to share',
    input: 'A customer asks about Friday pickup. We need the order size before we can confirm.',
    instruction:
      'Write a friendly two-sentence reply. Ask for the missing detail. Don’t promise availability or invent a price.',
    example:
      'Thanks for checking about Friday pickup! What size order do you have in mind so we can check availability?',
    check:
      'The draft asks for the size and leaves Friday unconfirmed. Try removing the day from the request. A good revision drops Friday too.',
  },
  followup: {
    purpose: 'Separate items that need a reminder from those that are still on schedule.',
    material: 'a few anonymized records with a promised date and current status',
    input:
      'Today is May 8. Proposal A was due May 6 and is open. B is due May 10. C was due May 5 and is complete.',
    instruction:
      'List only overdue, unfinished items. Show the reason for each. Draft one courteous follow-up. Never send it.',
    example:
      'A is two days overdue and still open. “Have you had a chance to review proposal A? I’m happy to clarify anything that would help you decide.”',
    check:
      'B is still on time and C is complete. Mark A complete too. The revised list should be empty, with no reminder to send.',
  },
  records: {
    purpose: 'Check two sets of records and isolate the differences for review.',
    material: 'three anonymous rows from each source with a common reference',
    input: 'Register A has 12 units of item X and 8 of Y. The second count shows 9 of X and 8 of Y.',
    instruction:
      'Match by item. Show only differences, with both quantities and the second count minus the first. Flag missing rows separately.',
    example: 'Item X · 12 recorded, 9 counted, difference −3. Y matches.',
    check:
      'Calculate 9 minus 12 yourself. Remove Y from the second count. It should be marked missing, never counted as zero.',
  },
  decision: {
    purpose: 'Compare two ways to solve a problem before spending time or money.',
    material: 'two possible approaches and a constraint you cannot change',
    input:
      'We share one tablet. A paper checklist takes no setup. A shared online checklist needs a connection. The site has no reception.',
    instruction:
      'Compare the options against the constraint. Name the strongest objection to each and what would change your recommendation.',
    example:
      'Paper works without reception but can be misplaced. The online list keeps a shared copy but a connection is missing. Check whether it can save changes offline before choosing.',
    check:
      'Change the constraint to reliable internet. The analysis should revisit the trade-off and leave the final choice to you.',
  },
  notes: {
    purpose: 'Turn rough notes into a short action list and flag missing decisions.',
    material: 'three lines of rough notes with names or private details removed',
    input:
      'We need three sample designs by Thursday. Printing can wait. Nobody has agreed to review the designs yet.',
    instruction:
      'Turn these notes into actions, deadlines and open questions. Use only the facts given. Leave unknowns blank.',
    example:
      'Prepare three designs by Thursday. Defer printing. Open question — who will review the designs?',
    check:
      'The notes give a deadline for designs only. Change Thursday to Monday. Printing should still have no deadline, and the reviewer should stay undecided.',
  },
}

const subjects = [
  ['followup', 'followup overdue chasing chase remind reminders proposals pending unanswered unpaid'],
  [
    'records',
    'inventory reconciliation reconcile invoices spreadsheet quantities counts receipts stock discrepancies',
  ],
  [
    'explain',
    'students teach teaching teacher tutor educator teachers learners class classroom tutoring training studying',
  ],
  [
    'reply',
    'customer customers emails email questions replies answering respond shop store service orders clients messages bookings',
  ],
  ['decision', 'compare options decisions choosing choose choices tradeoffs alternatives'],
]
function selectPractice(description) {
  const words = new Set(
    normalize(description)
      .replaceAll('follow up', 'followup')
      .split(/[^a-z]+/),
  )
  return subjects.find(([, tokens]) => tokens.split(' ').some((t) => words.has(t)))?.[0] || 'notes'
}

const tidy = (value) =>
  value
    ?.trim()
    .replace(/[?.,!]+$/, '')
    .slice(0, 100)
function circumstances(text) {
  // Store only the subject of a self-description. Keep the actual task and
  // any missing details distinct. Do not infer an occupation from a name.
  const owner = text.match(/\b(?:I |we )(?:run|own|operate|manage|work (?:at|as|for|in))\s+([^.,?!;]+)/i)
  const role = text.match(/\b(?:i['’]m|i am)\s+((?:an? |the )[^.,?!;]+)/i)
  const as = text.match(
    /\b(?:as|for|running|owning|managing|if (?:i|you) (?:ran|owned)|(?:run|manage|grow|in|for|with)(?= my ))\s+((?:an? |my |our )[^.,?!;]+)/i,
  )
  const subject = tidy(
    (owner || role || as)?.[1]?.split(
      /\s+(?:and|but|who|how|where|what|looking|trying|struggling|with)\b/i,
    )[0],
  )
  const work = tidy(
    text.match(
      /\b(?:spend(?:ing)? [^.!?]{0,24}?(?:hours?|time|minutes?|days?)|tired of|hardest part is|biggest problem is|keep(?= \w+ing\b)|stuck|struggle with|help (?:with|me with))\s+([^.,?!;]+)/i,
    )?.[1],
  )
  const clean =
    subject && !/^(?:my|our) (?:work|job|business|team|company|life|role)$/i.test(subject)
      ? subject
      : undefined
  return {
    subject: clean,
    work,
    role: !!(role || /\b(?:work|use ai) as\b/i.test(text)),
  }
}
function render(state, action) {
  const { subject, work, kind, practice, role } = state
  const entry = practices[practice]
  const job = work ? 'I need help with ' + work + '. ' : ''
  const subjectText = subject?.replace(/^(my|our) /i, 'your ')
  const context = subject ? (role ? 'I work as ' : 'My work involves ') + subject + '. ' : ''
  const prompt = context + job + entry.instruction + '\n\n' + entry.input
  const result = (text, copy) => ({
    state: {
      ...state,
      demo: action === 'example' || action === 'prompt' || state.demo,
    },
    text,
    prompt: copy,
  })
  if (action === 'verify')
    return result(
      'Check the draft against the original words.\n\n' +
        (state.demo ? '' : 'Example input · ' + entry.input + '\n\n') +
        entry.check +
        '\n\nIf it fails, point to the exact mismatch and ask for a revision that preserves everything else.',
    )
  if (action === 'prompt')
    return result(
      'Here’s a reusable prompt. Replace the sample details with your own before sharing.\n\n' + prompt,
      prompt,
    )
  if (action === 'example')
    return result(
      'Synthetic example · fictional details' +
        '\n\nYou could ask\n“' +
        prompt +
        '”\n\nOne possible answer\n' +
        entry.example +
        '\n\nHow to check it\n' +
        entry.check,
      prompt,
    )
  if (action === 'next')
    return result(
      'Start with ' +
        entry.material +
        '.\n\nAsk “' +
        entry.instruction +
        '”\n\nTry it once with a case you’ve already solved. Compare the result to your own before using it on new work.',
      context + job + entry.instruction + '\n\n[Add your example here.]',
    )
  if (kind === 'studio')
    return result(
      'WorkForge teaches you how to direct AI, from a first conversation to a set of instructions someone else can carry out.\n\nBring an idea here in plain language. Ask for alternatives, correct a detail and check what changes. You can also read a lesson, explore a working app in Playground or prepare a work order in Executive Coordinator.\n\nThe built-in guide works without a download. What would you like to try?',
    )
  if (kind === 'basics')
    return result(
      'An AI assistant reads your message and the context available to it, then predicts a response a piece at a time. It can explain an idea, suggest alternatives or draft something you can revise. A fluent answer can still be wrong.\n\nTry asking for an explanation and a counterexample. Check both against something you know. A draft is evidence of what it wrote, not proof that it took action.',
    )
  if (kind === 'start')
    return result(
      'Start by saying what’s on your mind. You can type or dictate a question, a problem or even a half-formed idea. You don’t need a finished plan.\n\nFor example, “I have scattered notes and can’t tell what needs doing first. Help me sort them out. Ask me one question at a time.”\n\nRead the response and correct one thing it assumed. You can change direction at any point. Want to see a short example?',
    )
  const alternative = practices[practice === 'notes' ? 'decision' : 'notes']
  const intro = work
    ? 'To save time on ' + work + ', give AI the first pass and keep the final decision.'
    : subject
      ? 'Here are two ways to use AI ' + (role ? 'as ' : 'in ') + subjectText + '.'
      : 'Start with a task you repeat and a result you can check in a minute.'
  const first = context + job + entry.instruction + '\n\n[Add ' + entry.material + '.]'
  return result(
    intro +
      '\n\n1. ' +
      entry.purpose +
      '\n2. ' +
      alternative.purpose +
      '\n\nTo try the first, take ' +
      entry.material +
      '. Ask “' +
      entry.instruction +
      '”\n\nWant to see a worked example, or try this with a task of your own?',
    first,
  )
}

// Returns guidance, never an operational edit. A new concrete deliverable,
// named subject, selected passage or active project keeps its own resolver.
export function discovery(input, turn, history) {
  if (turn.hold || turn.override || turn.moduleId || turn.pack || input.length > 420) return
  const q = normalize(input).replace(/\b(what|how|where)'s\b/g, '$1 is')
  const prior = history.at(-1)?.trace?.semantic?.discovery
  const words = new Set(q.split(/[^a-z]+/))
  const has = (terms) => terms.split(' ').some((word) => words.has(word))
  // Reserve counted requests, explicit decisions, domain lessons and actions
  // for the procedures that can satisfy them. "How can AI write…" and
  // "Write…" have different force even though they name the same activity.
  const abilityAt = q.search(
    /\b(?:how|where|what|why) (?:could|can|would|does|might|should|do) (?:an? )?(?:(?:i|we) (?:use|apply|try) )?(?:ai|artificial intelligence)\b/,
  )
  const capability = abilityAt >= 0
  const firstQuestion = /\bwhat (?:do|should|can) i (?:ask|say|type) first\b/.test(q)
  if (turn.shape === 'question' && !firstQuestion) return
  if (turn.count > 1 && !(prior && turn.count === 2 && has('ideas suggestions'))) return
  const { subject, work, role } = circumstances(input)
  const unscoped = normalize(input.replace(subject || '', ''))
  if (
    /\b(?:open knowledge|release|version|update|okf|website|web page|html|code|coding|programming|macros?|pascalcase|dashboard|work order|download|export|publish|local ai|chatgpt|models?|agents?|api|memory|lesson|chapter|project|prompt library|coordinator|compare|csv|data analysis|install|privacy|permission|security)\b/.test(
      unscoped,
    )
  )
    return
  if (
    /\b(?:forget|reset|revoke|undo|start over|new task|change topics?|switch topics?|stop|don't (?!know)|do not (?!know)|ignore|instead of)\b/.test(
      q,
    )
  )
    return
  // A new purpose supersedes the sample. Do not turn the exercise, a
  // previous role or the filled prompt into an operational instruction.
  if (prior && has('write create give make draft prepare need want build')) {
    const request = input.match(/\bprompt\s+(?:to|for|about|that|on)\s+(.+)$/i)
    const purpose = request?.[1].trim().replace(/[.!?]+$/, '')
    if (
      purpose &&
      !/^(?:that|this|it|me|the (?:same|previous) (?:example|task|one)|(?:this|that|the) (?:example|task|case|scenario))$/i.test(
        purpose,
      )
    ) {
      const objective = purpose.replace(/^help me /i, '')
      const prompt = [
        'Help me with this request — ' + objective + '.',
        'Audience and purpose — [who will use the result and what they need to do].',
        'Use these inputs — [paste relevant facts or an anonymized example].',
        'Respect these limits — [time, budget, scope and any exclusions].',
        'Return [format]. Flag missing facts and show how I can check the result against the inputs.',
      ].join('\n')
      return {
        state: { kind: 'custom', prompt },
        prompt,
        text: 'Fill in the brackets, then take this prompt to your preferred AI.\n\n' + prompt,
      }
    }
  }
  if (prior?.kind === 'custom' && q.length < 95 && has('it this that result answer prompt')) {
    if (has('check verify test validate trust'))
      return {
        state: prior,
        text: 'Compare each claim with your supplied facts. Try removing one fact and check that the answer flags the gap. Change one limit and verify that the result respects the new limit without changing the others.',
      }
    if (has('repeat again copy')) return { state: prior, text: prior.prompt, prompt: prior.prompt }
  }
  const ai = has('ai') || q.includes('artificial intelligence')
  const begin = has('first begin beginner start started starting new beginning never basics going')
  const question = has('tell how where what why could can would teach explain help show')
  const field = !!(
    subject ||
    work ||
    has(
      'job career work business occupation company profession industry office shop team employees running',
    )
  )
  const goalPattern =
    /\b(?:i|we) (?:need|want|must|plan) to (?!use ai|learn|start)|\b(?:create|make|design|build|write|draft|develop|calculate|summarize|track|automate|produce)\b/
  const goal = goalPattern.test(q)
  // An existing request before a capability question is still a request.
  const general =
    (!goal || (capability && !goalPattern.test(q.slice(0, abilityAt)))) &&
    (!turn.exact || firstQuestion) &&
    !/(?:[.!?]|\band)\s+(?:please )?(?:create|write|build|draft|give|make|send)\b|\b(?:step by step|specifically|what is the|what are the)\b/.test(
      q,
    )
  const demo = has('example demonstrate demo walkthrough')
  const orientation =
    question &&
    (has('workforge') ||
      q.includes('this app') ||
      q.includes('this platform') ||
      q.includes('this site') ||
      (has('this here you') &&
        has('do work works use are for') &&
        q.split(/\s+/).length <= 7 &&
        !ai &&
        !prior) ||
      (demo && !prior && q.split(/\s+/).length <= 6 && !has('of for with about')))
  const novice =
    begin &&
    (question || ai) &&
    (ai ||
      /\b(?:start|begin|get started|first step|first steps|beginning|started here|start here)[.?! ]*$/.test(
        q,
      ))
  const mechanism =
    ai &&
    /\b(?:how (?:does )?(?:an? )?(?:ai|artificial intelligence)(?: assistant)? works?|what (?:is|are) (?:an? )?(?:ai|artificial intelligence)(?: assistant)?s?\s*[?!.]*$)/.test(
      q,
    )
  let kind
  if (general) {
    if (orientation && !subject && !work) kind = 'studio'
    else if (mechanism) kind = 'basics'
    else if (field && (capability || novice || (question && has('save')))) kind = 'work'
    else if (novice) kind = 'start'
    else if (capability && has('use using apply help benefit save try assist do improve useful make'))
      kind = 'work'
    else if (ai && question && /\b(?:use ai|ai (?:help|do)|what can (?:i|we) do with ai)\b/.test(q))
      kind = 'work'
  }
  if (prior && !subject && !work && !ai && !has('workforge')) kind = undefined
  if (kind) {
    const practice =
      kind === 'basics' ? 'explain' : selectPractice([work, subject, q].filter(Boolean).join(' '))
    return render({ kind, subject, role, work, practice }, demo ? 'example' : 'orient')
  }
  if (!prior || q.split('?').length > 2 || q.length > 180 || !Object.hasOwn(practices, prior.practice))
    return
  if ((subject || work) && !question && (!goal || (work && q.includes('track of'))))
    return render(
      {
        kind: 'work',
        subject: subject || prior.subject,
        role: subject ? role : prior.role,
        work,
        practice: selectPractice(input),
      },
      'orient',
    )
  if (/\b(?:for|of|about|on|with|from) (?!this|that|it|me|the same|my work)\w+/.test(q)) return
  if (has('ideas suggestions') && !goal) return render({ ...prior, kind: 'work', demo: false }, 'orient')
  const action = has('example examples demonstrate illustrate sample demo')
    ? 'example'
    : has('verify check trust validate correct accurate')
      ? 'verify'
      : has('prompt instruction instructions')
        ? 'prompt'
        : has('step try next start begin second first another')
          ? 'next'
          : null
  if (action && !(action === 'verify' && has('correct') && !has('is was check verify'))) {
    const other = has('another different second else')
    return render(
      other
        ? { ...prior, demo: false, practice: prior.practice === 'notes' ? 'decision' : 'notes' }
        : prior,
      action,
    )
  }
  const practice = selectPractice(q)
  if (!goal && !question && practice !== 'notes' && q.length < 115)
    return render({ ...prior, kind: 'work', demo: false, practice }, 'example')
}
