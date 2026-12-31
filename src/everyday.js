import { mount } from './portable.js'
import { directionFor } from './plan.js'

const counters = /\b(?:tally|counter|increment|clicks?|counting|add button)\b/i
const prompt =
  /\b(?:prompt|wording|instructions?|what (?:do|should|can) i (?:tell|ask|say)|how (?:do|can|should|would) i ask)\b/i
const browser =
  /\b(?:browser|dashboard|website|web ?app|application|tracker|counter|coding agent|html|calculator|webpage|web tool)\b/i
const exploring =
  /\b(?:brainstorm\w*|let['’]?s (?:discuss|explore|talk|think)|explor(?:e|ing)|think(?:ing)? (?:through|about|of)|considering|wondering|weighing|ideas? for|possibilities|where (?:do|could|would|should) (?:i|we) start|what (?:could|might) (?:we|i) (?:try|do|build)|talk (?:it|this|that) through|what are my options|not ready to build)\b/i
const ref = /\b(?:this|above|that|those|it|same|we discussed|earlier)\b/i
function counter(q, a) {
  if (a.id !== 'B03-01' && !counters.test(q)) return
  const baseline = q.match(
    /\b(?:start(?:s|ing)?|begin(?:s|ning)?|initial(?:ly| count)?|from|reset(?:s)?)\s*(?:to |at |with |of |from |is |[:=] )?(\d+)\b/i,
  )
  const step = q.match(
    /\b(?:add(?:s|ing)?|increment(?:s|ing)?|increas(?:e|ing)|step|plus)\s*(?:by |of |is |[:=] )?(\d+)\b/i,
  )
  if (!baseline && !step) return
  if (/\d[.,]\d|[-−]\s*\d/.test(q))
    return {
      text: 'The counter accepts nonnegative whole numbers. Use a different rule for decimals or negative counts.',
    }
  const n = +(baseline?.[1] ?? 0),
    inc = +(step?.[1] ?? 1)
  if (!Number.isSafeInteger(n + inc) || inc < 1 || n + inc > 100000)
    return {
      text: 'Use a positive step and starting count that leave the first result at or below 100,000.',
    }
  const text = [
    n +
      ' + ' +
      inc +
      ' = ' +
      (n + inc) +
      ' after one click. Reset returns to ' +
      n +
      '.' +
      (!baseline ? ' I used zero as the starting value.' : '') +
      (!step ? ' I used a step of one.' : ''),
    'Give a coding assistant this request',
    'Build a self-contained offline HTML counter. Start at ' +
      n +
      '. Show a labelled count, an Add ' +
      inc +
      ' button, Undo and Reset. Each click must add exactly ' +
      inc +
      ' once. Undo restores the previous count and Reset restores ' +
      n +
      '. Reject blanks, fractions, negative counts and values above 100000. Disable adding before overflow. Support a narrow phone screen and keyboard use. Return the complete HTML file and tell me how to open it.',
    'Open counter.html and click Add once. A picture cannot change its value. Here the HTML button calls JavaScript to update the displayed number.',
  ].join('\n\n')
  const body =
    '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Counter</title><style>body{margin:7vh auto;max-width:40rem;color:#143528;background:#faf9f4;font:18px/1.6 system-ui;padding:16px}input,button{font:inherit;padding:.6rem;border:1px solid #436a56;border-radius:.55rem;margin:4px;max-width:90%}button{background:#174b3b;color:white}button:disabled{opacity:.55}.tool-result{font-size:1.45rem}</style><h1>Counter</h1><p>Start at ' +
    n +
    ' and add ' +
    inc +
    ' each time.</p><main></main><script>(' +
    mount.toString() +
    ')(document.querySelector("main"),"counter","B03-01",true,' +
    n +
    ',' +
    inc +
    ')</script></html>'
  return { text, body, name: 'counter.html' }
}
// A social turn has no payload. In mixed turns trim only a salutation
// at the edge. Keep the substantive request, including quotes and negations.
const greeting =
  /^(?:(?:hi|hello|hey|greetings)(?: there| again)?|good (?:morning|afternoon|evening))(?:[, ]+workforge)?(?=$|[\s,.:;!?—–])/i
const gratitude =
  /^(?:many thanks|thanks|thank you)(?: (?:very much|a lot|so much|again|for (?:this|that|your help)))?(?=$|[\s,.:;!?—–])/i
const opening =
  /^(?:please|could|would|can|what|how|when|where|why|who|which|i|we|my|our|let|give|show|ask|choose|write|draft|make|create|prepare|help|send|change|replace|keep|tell|explain|teach|use|compare|build|update|revise)\b/i
const tidy = (s) => s.trim().replace(/\s+/g, ' ')
// Parse only introductory clauses at the left boundary. The remainder keeps
// quotes, negations and task wording. A spoken name is a form of address,
// never authentication or a grant of authority.
const wellbeing =
  /^(?:how(?:'s|’s| is) it going|how(?: are|['’]re)? you(?: doing| today| feeling)?|how(?:'s|’s| is) your day|what['’]s up|nice to meet you)(?=$|[\s,.:;!?—–])/iu
const introduce =
  /^(my name(?: is|['’]s)|call me|i am|i['’]m)\s+([\p{L}][\p{L}\p{M}'’\-]{0,39})(?=$|[\s,.:;!?—–])/iu
const edge = /^[\s,.:;!?—–]+/
const recall =
  /^(?:what(?: is|['’]s) my name|(?:do you )?(?:know|remember) my name|what did i (?:say|tell you) my name (?:is|was))[.!? ]*$/iu
export function introduction(message) {
  if (typeof message !== 'string') return null
  let tail = message.trim(),
    name = '',
    asked = false,
    greeted = false,
    thanks = false
  for (let i = 0; i < 4 && tail; i++) {
    const clause =
      tail.match(greeting) ||
      tail.match(gratitude) ||
      tail.match(wellbeing) ||
      tail.match(introduce)
    if (!clause) break
    let rest = tail.slice(clause[0].length)
    const next = rest.replace(edge, '')
    if (clause[2]) {
      const explicit = /^(?:my|call)/i.test(clause[1])
      if (
        name ||
        (!explicit &&
          (!/^\p{Lu}/u.test(clause[2]) ||
            /^(?:new|learning|looking|trying|doing|interested|working|curious|ready|thinking|here|not|just|a|an|having|fine|good|okay|ok|well|great|from|unsure|stuck|sorry)$/i.test(
              clause[2],
            )))
      )
        break
      if (
        next &&
        !opening.test(next) &&
        !wellbeing.test(next) &&
        !greeting.test(next) &&
        !/^(?:and|but)\s+/i.test(next) &&
        !/^\s*[,.:;!?—–]/.test(rest)
      )
        break
      name = clause[2]
    } else {
      if (
        next &&
        !opening.test(next) &&
        !wellbeing.test(next) &&
        !introduce.test(next) &&
        !/^\s*[,.:;!?—–]/.test(rest)
      )
        break
      if (wellbeing.test(tail)) asked = true
      else if (gratitude.test(tail)) thanks = true
      else greeted = true
    }
    tail = next.replace(
      /^(?:and|but)\s+(?=I |can |could |would |please |help |how |what )/i,
      '',
    )
  }
  const remember = recall.test(tail)
  if (!name && !asked && !greeted && !thanks && !remember) return null
  return { name, asked, thanks, remember, tail: remember ? '' : tail }
}
export function bareGreeting(question) {
  const intro = introduction(question)
  return !!intro && !intro.thanks && !intro.tail && !intro.remember
}
export function stripCourtesy(question) {
  const text = question.trim()
  return introduction(text)?.tail || text
}
export function coordinatorWelcome(
  question,
  history,
  module,
  continuing = false,
) {
  const intro = introduction(question)
  if (!intro || intro.tail || intro.thanks) return
  const name =
    intro.name ||
    history
      .slice()
      .reverse()
      .map((t) => introduction(t.question)?.name)
      .find(Boolean)
  if (intro.remember)
    return name
      ? 'You introduced yourself as ' + name + '.'
      : 'You haven’t shared a name in this conversation.'
  const hello = name ? 'Hi, ' + name + '! ' : 'Hello! '
  const greeting = hello + (intro.asked ? 'I’m here and ready to help. ' : '')
  if (module)
    return (
      greeting +
      'Welcome to “' +
      module.title +
      '” in WorkForge.\n\n' +
      module.objective +
      '\n\nWhat would you like to explore?'
    )
  return (
    greeting +
    (continuing
      ? 'We can pick up where we left off or start something new. What’s on your mind?'
      : 'Welcome to WorkForge. I can help you explore an idea, learn how to use AI, or turn a conversation into a prompt, a draft or a plan. What would you like to work on?')
  )
}
export function socialReply(question, returning = false) {
  if (typeof question !== 'string') return
  const text = tidy(question)
  const address = introduction(text)
  const orientation =
    /^(?:help|what (?:are you (?:for|good (?:at|for))|can you (?:do|help (?:me )?with)|is (?:this app|workforge)|does (?:this app|workforge) do|can (?:i do (?:here|with workforge)|workforge do))|how (?:(?:can|do) (?:you help(?: me)?|i (?:use|get started with) workforge)|does workforge work))[?.! ]*$/i
  const plainStart =
    /^(?:(?:i know (?:nothing|very little) about ai|i(?:’m|'m| am) new to (?:ai|this))[.,! ]+)?(?:can|could|may) (?:i|we) (?:just )?(?:talk|speak|chat|ask questions)(?: (?:to you|with you|normally|naturally|here|in plain (?:language|english)))?[?.! ]*$/i.test(
      address?.tail || text,
    )
  if (plainStart)
    return {
      mode: 'Conversation',
      text: 'Yes. Type or dictate what you’re thinking, even if it’s unfinished. You can ask me to explore options, explain a term or write an example, then correct anything I misunderstood. The built-in WorkForge guide works from the library and supported tools. Open-ended conversation is available with optional Local AI or a separate assistant.',
    }
  const intro = orientation.test(address?.tail || text)
  const greetingOnly = address && !address.tail
  if (!intro && !greetingOnly) return
  const welcome =
    'Welcome to WorkForge! I can help you learn to work with AI, from exploring a rough idea to writing reusable instructions, building a prototype and checking the result. You can type or dictate in your own words, or open a subject and ask about it. What’s on your mind?'
  const response = intro
    ? 'WorkForge is a studio for learning how to direct AI. Explore an idea in chat, read a chapter with worked examples, or turn a decision into instructions for another agent. The built-in guide can explain lessons, make supported drafts and files, and help you check the result. Local AI is optional. You control what to share or send.'
    : address.thanks
      ? 'You’re welcome!'
      : returning
        ? 'Welcome back. We can pick up where we left off, or explore something new.'
        : welcome
  return { mode: 'Conversation', text: response }
}
export function everyday(q, a, prior = '') {
  const social = socialReply(q, !!prior)
  if (social) return social
  const relevant = ref.test(q) && prior ? prior + '\n' + q : q
  const changed = counter(q, a)
  if (changed) return changed
  if (
    prompt.test(q) &&
    browser.test(relevant) &&
    !/^what (?:is|does)/i.test(q)
  ) {
    const [owner, artifact, method, proof] = directionFor(relevant)
    const task = relevant.replace(
      /^(?:(?:can you |please )?(?:give|write|generate|create|draft|make|show)(?: me)? (?:an? |the )?(?:simple |direct |copyable |complete )*(?:prompt|instruction)(?: to| for)?\s+)/i,
      '',
    )
    const text = [
      'Act as the ' +
        owner.toLowerCase() +
        '. ' +
        task.charAt(0).toUpperCase() +
        task.slice(1),
      'Build a working browser application. Use semantic HTML for structure, CSS for readable responsive layout, and JavaScript to update the actual result on edits. Return a complete self-contained HTML file that works offline. No sending, uploading, credentials or live changes.',
      'Use fictional records only. State any missing field or rule before relying on it. ' +
        method,
      'Delivery · ' +
        artifact +
        '. Explain how to save and open the file, change a sample and restore the starting state. Show expected and observed values separately. ' +
        proof,
    ].join('\n\n')
    return { text, name: 'browser-prompt.txt', body: text }
  }
  const broad =
    /^(?:i (?:want|need|would like|wish)|we (?:want|need)|our (?:problem|goal) is)\b/i.test(
      q,
    ) &&
    !/[?]|\b(?:draft|write|email|message|make a dashboard|create|what|why|how|calculate|build|order|graph)\b/i.test(
      q,
    )
  if (exploring.test(q) || broad) {
    const [owner, artifact, method, proof] = directionFor(relevant)
    const paths = [
      [
        /appoint|schedul|rota|shift|booking|calendar/i,
        'A daily list of unfilled slots is enough when coverage is the problem. A conflict view is better when the same person gets booked twice.',
        'Compare two fictional shifts with one overlapping hour. Flag the overlap and leave the assignments alone.',
      ],
      [
        /sales|crm|lead|follow.?up|prospect/i,
        'A follow-up list helps when people forget calls. A funnel by stage helps when nobody knows where deals stall.',
        'Walk through one fictional lead with a missing owner. Keep it separate from overdue calls and leave outreach on hold.',
      ],
      [
        /document|invoice|order|inventory|stock|receipt|scan/i,
        'Start by showing the source beside the proposed values. A short exception list is easier to scan than every row, but it still needs a way back to the original.',
        'Try two matching rows and one mismatch. Keep the mismatch visible and leave the source unchanged.',
      ],
      [
        /employee|training|onboard|teaching|induction/i,
        'One option is a short worked example at the desk. Another is a searchable guide for less frequent decisions.',
        'Show a changed fact in the same task and make both versions available. A page view cannot show whether someone could use it.',
      ],
      [
        /support|service|ticket|intake|queue/i,
        'A queue by age helps with delays. A view grouped by missing information is better for repeated handoffs.',
        'Take one fictional request with no contact detail. Flag what is missing instead of inventing an address.',
      ],
      [
        /event|seat|chair|capacity/i,
        'A simple remaining-capacity view can answer whether there is room. A second option is a list of unresolved requests when confirmations come from different sources.',
        'Compare a reservation with a later confirmation. Show the gap and keep its cause open.',
      ],
    ].find(([pat]) => pat.test(relevant))
    return {
      text: paths
        ? paths[1] +
          '\n\nA low-cost way to explore it · ' +
          paths[2] +
          '\n\nWhich delay or mistake matters most in your situation?'
        : owner === 'Project coordinator'
          ? 'Start with a small trial. Pick something you can try with what you already have and decide what you want to learn from it.\n\nHere’s how to ask an AI for help with your idea.\n\n“' +
            relevant.trim() +
            ' Help me design a first attempt. Describe what I could do, what to observe and how to change course if it doesn’t work. Leave any missing details open.”'
          : 'One possible starting point is ' +
            artifact[0].toLowerCase() +
            artifact.slice(1) +
            '. ' +
            method +
            '\n\nA second option is to walk through one example before building anything. ' +
            proof +
            '\n\nWhich part of the current process takes the most time?',
    }
  }
  if (
    a.id === 'B04-02' &&
    /rate|percent|wins?|denominator|conversion/i.test(q) &&
    !/\d/.test(q)
  )
    return {
      text: 'The denominator is the group you divide by. A team with two wins, two losses and four pending deals has won 2 of 4 resolved deals (50%) but only 2 of 8 total deals (25%). Label each rate and show its counts. Pending deals are still open. With no resolved deals, the resolved rate is unknown.',
    }
  if (
    a.id === 'B04-03' &&
    /overdue|threshold|equal|late|boundary|limit/i.test(q) &&
    !/\d/.test(q)
  )
    return {
      text: 'Decide whether reaching the limit counts. If the rule says “over 30 minutes”, 30 is still on time. “At least 30” includes 30. For a strict 30-minute limit, 29 is on time, 30 is on time and 31 is overdue. For an inclusive rule, 30 and 31 are overdue. Ask it to show the unit and the time used for the comparison. Keep closed tickets out of the overdue queue.',
    }
}
