// Parse the requested acts separately from the facts they operate on.
// The vocabulary describes operations and communication needs, not industries.
// Only explicit human choices carry forward. No guesses from assistant prose.
import { normalize } from '../../workforge-owners/cognitionforge/src/discourse.js'

import { comparisonRequest, membershipChange } from './comparison.js'
const tokens = (s) => normalize(s).split(' ').filter(Boolean)
const any = (words, vocabulary) =>
  vocabulary.split(' ').some((w) => words.includes(w))
const number = {
  one: 1,
  single: 1,
  1: 1,
  two: 2,
  both: 2,
  2: 2,
  three: 3,
  3: 3,
  four: 4,
  4: 4,
}
function quantity(words, nouns) {
  const i = words.findIndex((w) => nouns.includes(w))
  if (i < 0) return
  const candidates = words.slice(Math.max(0, i - 6), i)
  for (const w of candidates.reverse()) {
    if (Object.hasOwn(number, w)) return number[w]
    if (['and', 'then', 'or', 'about', 'for'].includes(w)) break
  }
  if (words[i] === 'question') return 1
}
const communications =
  'invitation invite message reply response template snippet snippets messages replies responses templates emails texts scripts answers'.split(
    ' ',
  )
const inquiry = 'question questions'.split(' ')
const choiceWords = new Set([
  'a',
  'an',
  'the',
  'to',
  'use',
  'try',
  'go',
  'with',
  'please',
  'lets',
  'want',
  'prefer',
  'id',
  'like',
  'we',
  'i',
  'would',
  'now',
  'exactly',
])
// Name resolution is confined to current proposals. Every substantive
// word must belong to a single option. Comparing or rejecting a
// proposal cannot select it, even when it names the full option.
function selectedOption(text, paths) {
  if (!paths?.length || /[?“”"]/.test(text)) return
  // A count belongs to the requested drafts, not a position on the menu.
  const counts = hasMessages(text)
  const words = tokens(text).filter(
    (w) => !choiceWords.has(w) && !(counts && Object.hasOwn(number, w)),
  )
  if (
    !words.length ||
    any(
      words,
      'not no dont without instead either or between if compare maybe unless',
    )
  )
    return
  const matches = paths.flatMap(([name], index) => {
    const label = tokens(name).filter((w) => !choiceWords.has(w))
    return (words.length >= 2 || label.length === 1) &&
      words.every((word) => label.includes(word))
      ? [index]
      : []
  })
  if (matches.length === 1) return matches[0]
}
function interviewRequest(words) {
  const position = words.findIndex((word) => inquiry.includes(word))
  if (position < 0) return false
  const head = words.slice(0, position)
  if (
    any(
      head,
      'customer customers client clients caller callers people they parents student students',
    )
  )
    return false
  if (
    any(head, 'ask asking interview') &&
    any(head, 'me us you we my') &&
    !any(head, 'keep keeps answering answered')
  )
    return true
  if (!quantity(words, inquiry)) return false
  return (
    ((head.length === 1 && Object.hasOwn(number, head[0])) ||
      any(head, 'give offer pose start begin') ||
      (any(head, 'i we id') && any(head, 'like want need'))) &&
    !any(
      head,
      'answer answers answering have had answered explain write contains about',
    )
  )
}

// Requests for a single suggestion have the same scope whether the
// guide answers directly or a model contributes a reviewed proposal.
const singular =
  'step action idea suggestion solution recommendation approach alternative option proposal strategy'.split(
    ' ',
  )
const ways =
  'actions things ideas suggestions solutions fixes recommendations strategies approaches alternatives options ways methods proposals'.split(
    ' ',
  )
const compose =
  'draft compose prepare produce give provide supply show generate make write create build design develop'
const decision =
  /^(?:(?:neither|actually|instead|okay|ok|now|please|yes)[., ]+)*(?:(?:i[’']m|we[’']re|i am|we are) (?:choosing|picking|selecting|going with)|(?:i|we) (?:choose|chose|pick|picked|select|selected|decided (?:on|to)|want to (?:try|go with)|would rather)|(?:i[’']ll|we[’']ll|let[’']?s) (?:try|go with|choose|take|use|do|pick)|(?:go|going) with|(?:my|our) (?:choice|decision) is)\s+(.+)/i
const ordinal =
  /^(?:(?:i|we|i[’']ll|let[’']s|please|now|ok)[, ]+)*(?:(?:pick|take|choose|select|try|use|decided on|go with|want) )?(?:the )?(?:option |path |choice |approach |number )?#?(first|second|third|fourth|fifth|sixth|one|two|three|four|five|six|[1-9]\d*|[abc])(?: one| option| approach| suggestion| solution)?[.!]?$/i
export function requestFrame(input, project) {
  const comparison =
    comparisonRequest(input) || membershipChange(input, project?.comparison)
  const clauses = (comparison?.rest ?? input)
    .split(
      /(?<=[.!?;])\s+|\n+|(?:,\s*|\s+(?:and|then)\s+|\s+[—–]\s+)(?=(?:(?:and|then|now|please|just)\s+)*(?:give|provide|ask|suggest|offer|propose|make|draft|write|generate|prepare|compose|create|show|list|build|turn|i choose|(?:i |we )?(?:want|need)(?: you to)? (?:draft|write|two|three|both)|let[’']s)\b)/i,
    )
    .map((x) => x.trim())
    .filter(Boolean)
  let preference,
    choice,
    index,
    questions,
    solutions,
    purpose,
    messages,
    halt = false,
    produce = false
  const facts = []
  // Facts next to a drafting instruction can supply a value. They do not
  // determine the requested topics unless the operator names them as such.
  const subjects = []

  for (const text of clauses) {
    const w = tokens(text)
    const stopAt = w.findIndex((t) =>
      ['no', 'dont', 'never', 'avoid', 'without', 'not'].includes(t),
    )
    const negative =
      stopAt >= 0 &&
      !any(w.slice(0, stopAt), compose + ' recommend suggest offer')
    const excluded = stopAt >= 0 ? w.slice(stopAt) : []
    const instruction =
      any(
        w.slice(0, 7),
        compose +
          ' propose recommend suggest compare list offer outline need want',
      ) || /^(how|what|which|can|could|would)\b/i.test(text)
    const loneRequest = Object.hasOwn(number, w[0])
    const interview =
      /^(?:(?:please|just|only|first|can you|would you|could you|start by|keep|begin by) )*(?:ask(?:ing)? (?:me|us|about|why|how|what|only|just|a|one|two|three|four|1|2|3|4|questions?)|interview me)\b/i.test(
        normalize(text),
      ) || interviewRequest(w)
    const leaning = text.match(
      /^(?:(?:i|we) (?:prefer|would rather)|(?:i am|we are|i[’']m|we[’']re) leaning (?:toward[s]?|to))\s+(.+)/i,
    )
    if (leaning && !text.includes('?')) {
      preference = leaning[1]
      continue
    }
    const selected = text.match(decision)?.[1]
    const ref =
      !text.includes('?') &&
      (selected ||
        project?.paths ||
        /option|choice|path|choose|pick|select/i.test(text)) &&
      (selected || text).match(ordinal)
    if (ref && (selected || w.length > 1 || project?.paths)) {
      choice = undefined
      const key = ref[1].toLowerCase()
      index = ['first', 'one', '1', 'a'].includes(key)
        ? 0
        : ['second', 'two', '2', 'b'].includes(key)
          ? 1
          : /^\d+$/.test(key)
            ? Number(key) - 1
            : {
                third: 2,
                three: 2,
                c: 2,
                fourth: 3,
                four: 3,
                five: 4,
                fifth: 4,
                six: 5,
                sixth: 5,
              }[key]
      continue
    }
    const named = selectedOption(text, project?.paths)
    if (named != null) {
      index = named
      choice = undefined
      const count = quantity(w, communications)
      if (count) {
        produce = true
        messages = count
      }
      continue
    }
    if (
      selected &&
      !text.includes('?') &&
      !/^(?:between|which|whether|either)\b|\b(?:if|unless|or)\b/i.test(
        selected,
      )
    ) {
      index = undefined
      choice = selected
      continue
    }
    if (interview && !/\b(?:dont|do not|never) ask\b/.test(normalize(text))) {
      questions = quantity(w, inquiry) || (any(w, 'questions') ? 2 : 1)
      if (
        !/\b(?:i|we) (?:own|manage|make|run|work|struggle|lead|operate|have)\b/i.test(
          text,
        )
      )
        continue
    }
    if (
      any(
        excluded,
        'draft drafts write compose messages replies suggestions solutions',
      )
    )
      halt = true
    // A plan to collect ideas is supplied context, not a request to
    // invent ideas. Keep it separate from an adjoining comparison request.
    if (
      /^(?:i|we) (?:want|need|plan|hope) to (?:gather|collect|seek|solicit|hear|survey|invite)\b/i.test(
        text,
      )
    ) {
      facts.push(text)
      continue
    }
    const firstAction =
      !negative &&
      /\b(?:(?:first|next) (?:thing|action|step)|(?:do|try|attempt|tackle) (?:first|next))\b/i.test(
        text,
      ) &&
      /\b(?:what|which|suggest|recommend|give)\b/i.test(text) &&
      !any(w, 'question ask')
    const explicitProposal =
      firstAction ||
      (instruction &&
        !negative &&
        any(
          w,
          'offer recommend propose suggest provide supply give show list',
        ) &&
        (any(w, singular.join(' ')) || any(w, 'steps')) &&
        !any(
          w,
          'explain instructions prompt write draft message email order specification',
        ) &&
        !w.includes('question'))
    const nouns = explicitProposal ? [...ways, ...singular, 'steps'] : ways
    if (
      (firstAction ||
        ((instruction || loneRequest) && any(w, nouns.join(' ')))) &&
      !halt &&
      !interview
    ) {
      solutions =
        quantity(w, nouns) ||
        (firstAction || (explicitProposal && any(w, singular.join(' ')))
          ? 1
          : 2)
      // Keep the task after the request for alternatives. The number and
      // command govern the answer, not the user's project facts.
      const parts = text.replace(/[.!?]+$/, '').split(/\s+/)
      const noun = parts.findIndex((part) => nouns.includes(normalize(part)))
      const following = parts.slice(noun + 1)
      const target =
        ['for', 'to', 'on', 'about'].includes(normalize(following[0] || '')) &&
        following.slice(1).join(' ').trim()
      if (
        target &&
        !/^(?:(?:help |improve |solve )?(?:me|us|this|it|that|the above|my situation|my problem))$/i.test(
          target,
        )
      ) {
        purpose = target
        // Keep a repeated channel in one place so a subsequent correction
        // updates a single, unambiguous project constraint.
        const medium = target.match(
          /\s+(?:by|via|over)\s+(?:the\s+)?([\w-]+)$/i,
        )
        const repeated =
          medium &&
          project?.notes &&
          outreachContext(project.notes).channel === medium[1].toLowerCase()
        const fact = repeated ? target.slice(0, medium.index) : target
        if (!(project?.notes || '').split('\n').includes(fact)) facts.push(fact)
      } else if (stopAt > 0 && !negative) {
        const extra = text.match(
          /\b(?:no|without|avoid|never|do not|don[’']t)\s+[^.!?]+/i,
        )
        if (extra) facts.push(extra[0])
      }
      if (!/\b(?:i|we) (?:run|own|manage|keep|have|spend)\b/i.test(text))
        continue
    }
    if (
      !negative &&
      (any(w, compose + ' shorten rewrite revise') ||
        (any(w, 'need want') && quantity(w, communications))) &&
      (any(w, communications.join(' ')) ||
        ((project?.choice || index != null) &&
          any(w, 'email script text') &&
          any(w, 'write draft compose')) ||
        ((project?.choice || choice || index != null) &&
          any(
            w,
            'them both those these ones drafts one two three four 1 2 3 4',
          )))
    ) {
      produce = true
      subjects.push(text)
      messages = any(w, 'each')
        ? 2
        : quantity(w, communications) ||
          quantity(w, ['ones', 'drafts', 'them']) ||
          (any(w, 'both') ? 2 : undefined)
    } else facts.push(text)
  }
  return {
    preference,
    comparison,
    choice,
    index,
    questions,
    solutions: comparison?.options?.length || solutions,
    purpose,
    messages,
    halt,
    produce,
    facts,
    subjects,
  }
}

const needs = [
  [
    'payment',
    'deposit deposits payments payment installment installments',
    'The payment terms for [service] are [confirmed amount and due date]. Please let me know if you need a copy of the terms.',
  ],
  [
    'stock',
    'stock inventory stockouts',
    'Which item and quantity do you need? I can check the current stock before you make a trip.',
  ],
  [
    'estimate',
    'price prices pricing cost costs estimate estimates quote quotes rates fees charge charges',
    'Could you share [scope or quantity] so I can give you an accurate price before you decide?',
  ],
  [
    'availability',
    'availability available slot slots appointment appointments booking bookings schedule scheduling dates opening openings',
    'Which two dates or times would suit you? I can check availability before we agree on a slot.',
  ],
  [
    'pickup',
    'pickup collection collect collecting',
    'Please check [pickup window] and [collection point] before you set out. Which pickup time works for you?',
  ],
  [
    'timing',
    'status turnaround update updates progress ready finish completion completed timeline delay delays',
    'The current status is [confirmed stage]. I can give you a fresh update by [confirmed follow-up time].',
  ],
  [
    'delivery',
    'shipping dispatch tracking arrival delivery deliveries',
    'Please share your order reference so I can check its delivery status and the latest arrival estimate.',
  ],
  [
    'hours',
    'hours closing open close',
    'Our hours for [day] are [verified hours]. Which day are you planning to visit?',
  ],
  [
    'location',
    'location address directions parking',
    'You can find us at [confirmed location]. Please use [arrival instructions] when you get here.',
  ],
  [
    'confirmation',
    'confirm confirmation confirmed',
    'Could you confirm [date and time] and let me know if anything has changed?',
  ],
  [
    'reminder',
    'remind reminder reminders missed late overdue',
    'A quick reminder about [agreed next step] on [date]. Please let me know if you need to change it.',
  ],
  [
    'follow-up',
    'followup following unanswered callbacks prospects',
    'Are you still interested in [request]? Let me know if you would like more details or would prefer to leave it here.',
  ],
  [
    'instructions',
    'instructions preparation prepare bring requirements details',
    'To get started, please have [required item] ready. Let me know if you need help with [step].',
  ],
  [
    'changes',
    'cancel cancellation refund reschedule returns',
    'Please share the reference and the change you need. I can check the available options before confirming anything.',
  ],
]
function topics(notes) {
  // Resolve compound subjects before assigning one need per reply.
  const w = tokens(
    notes
      .replace(
        /\b(?:opening|closing|operating|business|store) hours\b/gi,
        'hours',
      )
      .replace(/\b(?:shipping|delivery) (?:time|fees?|costs?)\b/gi, 'delivery')
      .replace(/\bpick[ -]up\b/gi, 'pickup')
      .replace(
        /\b(pickup|collection|delivery|shipping|arrival|dispatch) (?:dates?|times?)\b/gi,
        '$1',
      ),
  )
  // A duration spent answering a question is not business opening hours.
  const timeWords = new Set([
    'one',
    'two',
    'three',
    'four',
    'five',
    'six',
    'seven',
    'eight',
    'nine',
    'ten',
    'several',
    'many',
    'few',
    'more',
  ])
  for (let i = 0; i < w.length; i++)
    if (w[i] === 'hours' && (timeWords.has(w[i - 1]) || /^\d+$/.test(w[i - 1])))
      w[i] = 'duration'
  return needs
    .map(([name, terms, line]) => ({
      name,
      line,
      at: w.findIndex((x) => terms.split(' ').includes(x)),
    }))
    .filter((x) => x.at >= 0)
    .sort((a, b) => a.at - b.at)
}
const hasMessages = (s) =>
  any(
    tokens(s),
    'message reply response messages replies responses texts templates emails scripts snippets answers wording',
  )
function service(notes) {
  const words = tokens(notes)
  const audience = any(
    words,
    'customers customer clients client guests guest members students parents suppliers patients patrons buyers callers families volunteers people enquiries inquiries requests leads',
  )
  const conversation =
    /\b(?:tell|inform|notify|remind|update|explain to) (?:my |our |the )?(?:people|customers?|clients?|members?|them|everyone)\b/i.test(
      notes,
    ) ||
    any(
      words,
      'reply replies answer answering questions question text texts texting calls call calling email emails messaging messages dms asked ask asking chase followup contact contacting whatsapp respond responding',
    )
  const needs = topics(notes)
  const repeats =
    /\bevery (?:day|week|time|morning|afternoon|evening)\b/i.test(notes) ||
    any(
      words,
      'repeat repeated repeating repeatedly same often always keep keeps constantly frequent frequently common daily identical',
    )
  const speaker = any(
    words,
    'i we our my business shop company team store service',
  )
  return { audience, conversation, needs, repeats, speaker, words }
}

export function openingQuestion(notes) {
  const { speaker, audience, conversation, needs, words } = service(notes)
  if (conversation && audience)
    return 'Which request takes the most time to answer each time it comes in?'
  if (needs.length && audience)
    return (
      'Where in the ' + needs[0].name + ' process do people usually get stuck?'
    )
  if (
    speaker &&
    any(
      words,
      'own run business shop company store service practice firm studio workshop agency',
    )
  ) {
    return 'Think about the last person you served. Which part of getting them what they needed took the most effort?'
  }
}

// Asking people for input has a different direction from handling their
// incoming requests. Apply the channel to each method before ranking ideas.
export function outreachContext(notes) {
  const media = [
    ...notes.matchAll(
      /\b(phone(?:\s+calls?)?|telephone|voice calls?|email|e-mail|text messages?|sms|voicemail)\b/gi,
    ),
  ]
  const excluded = new Set()
  let channel = ''
  for (const medium of media.reverse()) {
    const prior = notes
      .slice(0, medium.index)
      .split(/[,.!?\n]/)
      .at(-1)
    const kind = /voicemail/i.test(medium[0])
      ? 'voicemail'
      : /voice|phone/i.test(medium[0])
        ? 'phone'
        : /mail/i.test(medium[0])
          ? 'email'
          : 'text'
    if (/\b(?:cannot|can't|can’t|no|without|not|avoid)\b[^,]*$/i.test(prior))
      excluded.add(kind)
    if (!excluded.has(kind)) {
      channel = kind
      break
    }
  }
  const asynchronous =
    /\b(?:without|no|avoid|cannot|can’t|can't|not)\b[\w\s]{0,40}\b(?:meeting|simultaneous|together|same time|live|group call)\b/i.test(
      notes,
    )
  return { channel, asynchronous }
}

function inputOptions(notes, words) {
  const gather = any(
    words,
    'gather gathering collect collecting solicit soliciting elicit eliciting poll polling hear hearing get getting invite inviting seek seeking survey surveying',
  )
  const contributions =
    /\b(?:hear|hearing) from\b/i.test(notes) ||
    any(
      words,
      'ideas opinions input feedback views suggestions priorities proposals preferences perspectives concerns',
    )
  if (!gather || !contributions) return
  const { channel, asynchronous } = outreachContext(notes)
  const contact =
    channel === 'phone'
      ? 'Phone each person separately'
      : channel
        ? 'Prepare an individual ' + channel + ' for each person'
        : 'Use a channel people can access individually'
  const paths = [
    [
      'Individual responses',
      contact +
        ' and ask “What one change would make this more useful to you?” Keep a short note without names. Ask AI to group similar ideas while preserving minority views. This gives everyone a private turn but takes more time.',
    ],
    [
      'Rank a short list',
      contact +
        ' with the same short list of proposals. Ask for a first choice and an alternative you missed. Let AI summarize reasons and check each count against your notes. This makes priorities comparable but the starting list may bias answers.',
    ],
    [
      'Two rounds of feedback',
      'Collect a suggestion from each participant' +
        (channel ? ' by ' + channel : ' separately') +
        '. Ask AI for an anonymous summary. Return it through the same channel and invite a correction before choosing. This catches misread ideas but needs a second contact.',
    ],
  ]
  if (channel === 'phone' && !asynchronous)
    paths.splice(1, 0, [
      'Group phone call',
      'If a group call is available, give each person a turn before any debate. Read back the proposals. Ask AI to organize your anonymous notes by theme and preserve disagreements. This gets fast reactions but everyone must be available together.',
    ])
  return {
    paths,
    rationale:
      'Choose how to collect input before deciding whose ideas to adopt. Compare the summary with the original notes and flag any proposal it omitted. No one has been contacted.',
  }
}

export function operatingOptions(notes) {
  const { conversation, audience, needs, repeats, words } = service(notes)
  const outreach = inputOptions(notes, words)
  if (outreach) return outreach
  const labels =
    new Intl.ListFormat('en').format(
      needs.slice(0, 3).map(
        (x) =>
          ({
            estimate: 'pricing',
            availability: 'booking',
            timing: 'progress updates',
            pickup: 'collection',
            hours: 'opening hours',
          })[x.name] || x.name,
      ),
    ) || 'the most frequent requests'
  const talks =
    (conversation && (audience || repeats || needs.length)) ||
    (audience && needs.length && repeats)
  const scheduling = any(
    words,
    'booking bookings schedule scheduling appointments reschedule shifts slots',
  )
  const tracking = any(
    words,
    'lost lose missing forget forgetting overlooked track scattered missing slips requests inbox spreadsheet',
  )
  const inventory = any(words, 'stock inventory supplies stockouts reorder')
  const options = []
  if (talks)
    options.push([
      'Reusable customer messages',
      'Save short replies for ' +
        labels +
        ' in your existing notes or keyboard shortcuts. Keep changing details in brackets. Select a reply, fill it from the current record and review it before sending. This saves typing but still needs a person to check each reply.',
    ])
  if (scheduling)
    options.push([
      'Availability list',
      'Keep a single list of open times, temporary holds and confirmed bookings. Check the list before offering a time and mark it taken only after confirmation. This reduces clashes but every person taking bookings must use the same list.',
    ])
  if (inventory)
    options.push(
      [
        'Reorder list',
        'Give each item a count, a minimum and an owner. When a count falls below its minimum, flag it for review before the next order. This catches shortages if counts stay current.',
      ],
      [
        'Count at handoff',
        'Record the amount taken when supplies change hands and compare with the shelf count at closing. This can reveal missing stock but adds a step for staff.',
      ],
    )
  if (tracking || (talks && !repeats) || (scheduling && !talks))
    options.push([
      'Shared follow-up list',
      'Record one line per incoming request with its owner, next action and due time. Review open rows at each handoff. This catches missed replies but takes upkeep. Keep personal information out of shared views.',
    ])
  if (talks)
    options.push([
      'Answer common questions up front',
      'Put a short guide to ' +
        labels +
        ' where people first contact you. Include the information you need from them, one example and a way to ask about exceptions. This can prevent repeat questions, but outdated details will mislead readers.',
    ])
  if (tracking && needs.length && !talks)
    options.unshift([
      'Reusable customer messages',
      'Keep short replies for ' +
        labels +
        ' with each request. Send only after confirming the details. Record the next follow-up date so unfinished requests stay visible. This reduces repeated typing but needs a current list.',
    ])
  if (tracking)
    options.push([
      'One intake point',
      'Give each new request a reference at the point of receipt. Return that reference to the requester and attach all changes to it. This reduces duplicate entries but depends on everyone using the same channel.',
    ])
  if (
    any(
      words,
      'pairs team teams helpers volunteers cohosts partners coworkers staff colleagues crews collaborators',
    )
  ) {
    options.push(
      [
        'Split responsibility by role',
        'Have one person record what is needed and another check the result against that request. Switch roles for the next item. This catches misunderstandings early but requires both people at once.',
      ],
      [
        'Give each item one owner',
        'Give each person an item to follow through from start to finish. Ask them to mark the next action on a shared card before handing off. Others can work in parallel, but unfinished items need a named backup.',
      ],
    )
  }
  if (options.length < 2) return
  return {
    paths: options,
    rationale:
      'Try each on the same small batch of past cases. Compare time spent, missed requests and errors before deciding what to keep.',
  }
}

export function messageDraft(project, frame, q, changed) {
  const choice = project.choice || ''
  const selected = hasMessages(choice)
  const context = service(project.notes)
  if (inputOptions(project.notes, context.words)) return
  const relevant =
    selected ||
    (frame.produce &&
      hasMessages(q) &&
      (context.audience ||
        context.conversation ||
        any(tokens(q), 'client customer clients customers reusable')))
  if (
    !relevant ||
    frame.halt ||
    project.hold ||
    project.pending ||
    !(
      frame.produce ||
      changed ||
      (selected && (frame.choice || frame.index != null))
    )
  )
    return
  const explicit = changed
    ? []
    : topics(
        [frame.choice, ...(frame.subjects || [])].filter(Boolean).join(' '),
      )
  const all = [...explicit, ...context.needs]
  const seen = new Set()
  const candidates = [
    ...all,
    {
      name: 'first reply',
      line: 'Thanks for reaching out about [request]. Could you share [missing detail] so I can check the right option for you?',
    },
    {
      name: 'follow-up',
      line: 'I’m following up on [request]. Is there anything you still need before deciding on the next step?',
    },
    {
      name: 'next step',
      line: 'Would [next step] work for you? Please let me know what you would change.',
    },
    {
      name: 'closing',
      line: 'Thanks for taking the time to discuss [request]. If anything changes, please reply with [reference].',
    },
  ].filter(({ name }) => !seen.has(name) && seen.add(name))
  const count = frame.messages || Math.max(2, Math.min(4, explicit.length))
  // Include supplied facts only when an explicitly stated value belongs to
  // the same subject. Never manufacture an available slot, price or date.
  const statements = project.notes.split(/[\n!;]|\.\s+/)
  const supplied = (name) => {
    const sources = statements.filter((line) => {
      const matched = topics(line)
      if (
        matched.length !== 1 ||
        matched[0].name !== name ||
        /[?]|\b(?:if|maybe|might|could|guess|estimate|unknown|used to|approximately|not sure|instead)\b/i.test(
          line,
        )
      )
        return false
      if (name === 'estimate')
        return /\b(?:our|we|i|my)\b.*\b(?:charge|cost|price|rate|pricing|rates|prices|start)\b.*[$€£]\s?\d/i.test(
          line,
        )
      return (
        name === 'hours' &&
        /\b(?:we|our|i)\b.*\b(?:open|hours|close)\b.*\d/i.test(line)
      )
    })
    if (sources.length !== 1) return
    const fact = sources[0].trim().replace(/\.$/, '') + '.'
    return (
      fact +
      ' ' +
      (name === 'estimate'
        ? 'Could you share what you need so I can check the total?'
        : 'Which day would you like to visit?')
    )
  }
  const drafts = candidates
    .slice(0, count)
    .map(
      ({ name, line }, i) =>
        i +
        1 +
        '. ' +
        name[0].toUpperCase() +
        name.slice(1) +
        '\nHi [name],\n' +
        (supplied(name) || line),
    )
  const body = drafts.join('\n\n')
  return {
    project: { ...project, draft: body },
    name: 'reusable-replies.txt',
    draftCopy: true,
    mode: 'Coordinator · editable drafts',
    body,
    text:
      body +
      '\n\nReplace brackets with confirmed details before use. These are local drafts. Nothing was sent.',
  }
}

// Keep actual decision acts in their conversation even on a specialist lesson.
// Mere topic vocabulary still belongs to the active article.
export function comparisonFollowup(input, project) {
  if (!project?.comparison) return false
  const frame = requestFrame(input, project)
  return !!(
    frame.comparison ||
    frame.preference ||
    frame.choice ||
    frame.index != null ||
    /^(?:(?:i|we|please|now|actually|then|also)\b[ ,]*)*(?:compare|contrast|weigh|reopen|withdraw|retract|change|replace|revise|correct|remove|add|reject|undo|clear|drop|switch|reconsider|show (?:the |my )?(?:options|alternatives)|(?:am |are )?(?:still )?undecided|(?:have not|haven[’']t) (?:decided|chosen))\b/i.test(
      input,
    )
  )
}
