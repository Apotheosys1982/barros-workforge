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
export function everyday(q, a, prior = '') {
  if (
    /^(?:hi|hey|hello|good (?:morning|evening)|hi there|hey there|thanks?|thank you)[.! ]*$/i.test(
      q,
    )
  )
    return {
      text: /thank/i.test(q)
        ? 'You’re welcome. Your conversation is still here if you want to change the draft.'
        : 'Hello. You can start with an ordinary sentence, like “The Tuesday delivery moved to Friday. Draft a note for the warehouse team.” Nothing will be sent.',
    }
  if (
    /^(?:what can you do|how (?:can|do) (?:you help|i get started with workforge)|help)[?.! ]*$/i.test(
      q,
    )
  )
    return {
      text: 'Ask about this page, give me a message to rewrite or describe something you want to make. For example, “We need 46 seats and have 38 confirmed. Draft a note.” I can also make downloadable examples, compare two pasted reviews and prepare a handoff. I cannot send the message or check a live system.',
    }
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
    const [, artifact, method, proof] = directionFor(relevant)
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
      text: 'Decide whether reaching the limit counts. If the rule says “over 30 minutes”, 30 is still on time. “At least 30” includes 30. Give the assistant examples just below, exactly at and just above the limit. Ask it to show the unit and the time used for the comparison. Keep closed tickets out of the overdue queue.',
    }
}
