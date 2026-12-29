import { articles, findArticle } from './books.js'
const tokens = (s) =>
  new Set(
    (s.toLowerCase().match(/[a-z0-9]+/g) || [])
      .filter(
        (x) =>
          x.length > 2 &&
          !'what how when why can does this the that with from your should about tell explain change will where first and not into are for you one who ask before which after have would'
            .split(' ')
            .includes(x),
      )
      .map((x) => x.replace(/s$/, '')),
  )
const index = articles.map((a) => ({
  a,
  head: tokens(a.title + ' ' + a.coach.focus),
  body: tokens(a.coach.explanation + ' ' + a.coach.counterexample),
}))
const frequency = new Map()
for (const r of index)
  for (const t of new Set([...r.head, ...r.body]))
    frequency.set(t, (frequency.get(t) || 0) + 1)
function resolve(q, current) {
  if (
    /(?:revise|correct|fix|change).{0,16}(?:one|only|single).{0,10}(?:fact|detail|word|line)/i.test(
      q,
    )
  )
    return findArticle('WF-M07')
  if (
    /text replacement|keyboard shortcut|iphone.+shortcut|phone.+expand/i.test(q)
  )
    return findArticle('WF-M05')
  if (/dashboard/i.test(q) && !/forecast|closing|threshold/i.test(q))
    return findArticle('B04-01')
  const id = q.match(/\b(?:WF-M\d\d|B\d\d-\d\d)\b/i)?.[0]
  if (id) return findArticle(id.toUpperCase()) || current
  const query = tokens(q)
  const ranked = index
    .map((r) => {
      let score = 0
      for (const t of query)
        if (r.head.has(t) || r.body.has(t))
          score += (r.head.has(t) ? 2 : 1) * Math.log(61 / frequency.get(t))
      return { a: r.a, score }
    })
    .sort((a, b) => b.score - a.score)
  const local = ranked.find((r) => r.a === current)
  return ranked[0].score > Math.max(7, (local?.score || 0) + 13)
    ? ranked[0].a
    : current
}
function calculation(q, prior) {
  const read = (text, label) =>
    text?.match(new RegExp('(\\d+)\\s+(?:' + label + ')\\b', 'i'))?.[1]
  const count = (label) =>
    read(q, label) ??
    (/instead|now|same|correction|change/i.test(q)
      ? read(prior, label)
      : undefined)
  const w = Number(count('wins?|won|victories')),
    l = Number(count('loss(?:es)?|lost|defeats?'))
  if (![w, l, w + l].every(Number.isSafeInteger) || /[.\-]\d/.test(q)) return
  return w + l
    ? w +
        ' ÷ (' +
        w +
        ' + ' +
        l +
        ') = ' +
        ((100 * w) / (w + l)).toFixed(2) +
        '% of resolved opportunities. Exclude pending deals.'
    : 'Unknown. No resolved opportunities to divide by.'
}
function chapter(q, a, prior) {
  const { focus, explanation, counterexample } = a.coach
  const amount = calculation(q, prior)
  if (amount) return { id: 'B04-02', text: amount }
  const bound = q.match(
    /(?:over|greater than|more than|at least)\s+(\d+)\b(?!\.\d)/i,
  )
  if (bound && Number.isSafeInteger(+bound[1]) && +bound[1] < 1e9) {
    const n = +bound[1],
      inclusive = /at least/i.test(bound[0])
    return {
      id: 'B04-03',
      text:
        'Exactly ' +
        n +
        ' is ' +
        (inclusive ? 'included' : 'excluded') +
        '. Ask the coding assistant to use age ' +
        (inclusive ? '>=' : '>') +
        ' ' +
        n +
        '. Test ' +
        (n - 1) +
        ', ' +
        n +
        ' and ' +
        (n + 1) +
        '. To ' +
        (inclusive ? 'exclude equality use >' : 'include equality use >=') +
        ' ' +
        n +
        '.',
    }
  }
  return {
    id: a.id,
    text: focus + ' · ' + explanation + '\n\nTry this · ' + counterexample,
  }
}

const concepts = [
  [
    'WF-M01',
    /\b(?:what(?:'s| is| does)|define|explain|meaning of|describe) (?:an? |the |ai )?prompt\b(?! (?:should|do|would|can|to))|prompt mean\b/i,
    'A prompt is a message that tells an AI what you want it to do. Synthetic example · “Draft a two-line note for the supervisor. We ordered 10 and received 8. State the gap and ask for review. Do not send.” Check for two missing units.',
  ],
  [
    'B03-01',
    /\b(?:html|css|java\s?script|js)\b/i,
    'HTML gives the page its structure, such as a button. CSS controls its appearance, such as a green background. JavaScript gives it behavior. A click on Add one changes Packed from 2 to 3. If only the color changes, the calculation is still missing.',
  ],
  [
    'B06-02',
    /json[ -]?ld|linked data|social (?:card|preview)|open graph/i,
    'JSON-LD describes metadata for machines. A WebApplication can be named Desk Notes. Plain JSON carries values. JSON Schema specifies allowed fields and types. A validator checks a record against the schema. JSON-LD does not validate the numbers or create a social preview. Check the Open Graph and X image URLs separately.',
  ],
  [
    'B03-02',
    /\bjson\b|schema|validator/i,
    'JSON stores data such as {"count":2}. JSON Schema describes its required shape. A validator must run to reject an invalid type such as {"count":"two"}. A file that parses can still contain the wrong count. Restore a valid backup and compare the actual value.',
  ],
  [
    'B04-01',
    /\bgross\b|net (?:is |of )?(?:zero|0)|cancel (?:each|out)|offsetting|absolute (?:amount|difference)/i,
    'Net adds signed differences. In the cancellation test, A adds $50 because (12 − 10) × $25 = $50. B subtracts $50 because (0 − 5) × $10 = −$50. Net is $0. Gross exposure adds the absolute values, $50 + $50 = $100. Both rows need review.',
  ],
  [
    'B04-02',
    /denominator|win rate|divide by|open deals|closed deals/i,
    'The denominator is the group you divide by. One win and one loss give 1 ÷ 2 = 50% of closed deals. Including one open deal gives 1 ÷ 3 = 33.33% of all deals. With no closed deals the closed rate is Unknown, not zero.',
  ],
  [
    'B04-04',
    /pending (?:cash|income|receipt)|cash (?:and|vs)|forecast/i,
    'Pending money has not arrived. Count $80 received minus $90 spent for −$10 cash. Add the pending $35 once for a +$25 forecast. When it arrives, move it to received and remove it from pending.',
  ],
  [
    'B04-03',
    /at the boundary|inclusive threshold|strict threshold/i,
    'Over 30 means greater than 30. Exactly 30 does not qualify until you include equality. Changing the rule changes the flagged rows, not the mean.',
  ],
]
export function instruction(q, a, prior) {
  if (!a) return
  if (
    /weather forecast|lottery|football score|capital of|price of bitcoin|who (?:won|invented)|currency exchange|live stock|current price|moon|mars|recipe|temperature|what time is it|who is the president|medical diagnosis/i.test(
      q,
    )
  )
    return {
      id: a.id,
      text: 'I cannot verify that from the instructional library.',
    }
  const original = a
  const navigation =
    /exact (prompt|request|instruction)|verbatim|first step|do i click first|next step|which button|(?:test|check) this independently|after the second run|what is a prompt|show (?:me )?(?:an? )?example|go back|original lesson/i.test(
      q,
    )
  if (!navigation) a = resolve(q, a)
  const at = a.id,
    w = a.workedExample,
    g = a.tryWithGuidance
  const here = (text) => ({ id: at, text })
  if (
    /what (?:is|are) (?:a |an )?(?:planet|weather|capital)|weather forecast|lottery|football score/i.test(
      q,
    )
  )
    return here('I cannot verify that from the instructional library.')
  if (
    /dashboard/i.test(q) &&
    /no.code|without|non.?coder|can.t code|don't code|do not code|beginner|build|make|create/i.test(
      q,
    )
  )
    return {
      id: 'B04-01',
      text:
        'Start with one decision and fictional rows. In Observe choose Copy prompt and paste it in an approved coding assistant. Ask for one complete HTML file.\n' +
        findArticle('B04-01').workedExample.fullCopyReadyPrompt +
        '\nReview code before opening it. Compare the displayed rows with your own calculation. Without a coding assistant use Build to inspect the provided example only.',
    }
  if (/reservations?|bookings?/i.test(q)) {
    const counts = [
      'reservations?|bookings?',
      'visits?|attended|arrivals?',
      'cancell?ations?|cancel+ed',
    ].map((label) =>
      Number(q.match(new RegExp('(\\d+)\\s+(?:' + label + ')\\b', 'i'))?.[1]),
    )
    const [n, v, c] = counts
    if (!counts.every(Number.isSafeInteger) || /[.\-]\d/.test(q) || v + c > n)
      return {
        id: 'B04-02',
        text: 'Check the period and supply three consistent whole counts for reservations, visits and cancellations. Are any records counted twice?',
      }
    return {
      id: 'B04-02',
      text:
        'Assuming one period and disjoint groups, ' +
        n +
        ' reservations − ' +
        v +
        ' visits − ' +
        c +
        ' cancellations = ' +
        (n - v - c) +
        ' unclassified. Do not assume no-shows. Attendance among all reservations is ' +
        (n ? ((100 * v) / n).toFixed(2) + '%' : 'unknown') +
        '. Excluding cancellations gives ' +
        (n > c ? ((100 * v) / (n - c)).toFixed(2) + '%' : 'unknown') +
        '. Ask for the remaining statuses and label the denominator before reporting.',
    }
  }
  const terms = [...tokens(q)].filter(
    (t) =>
      ![
        'this',
        'give',
        'how',
        'the',
        'why',
        'one',
        'next',
        'about',
        'tutorial',
        'tell',
        'show',
        'example',
        'get',
        'make',
        'explain',
        'find',
        'use',
        'need',
        'please',
      ].includes(t),
  )
  if (
    !navigation &&
    terms.length &&
    !terms.some(
      (t) =>
        (frequency.has(t) && !/^what is the .+est /i.test(q)) ||
        tokens(
          a.coach.focus +
            ' ' +
            a.coach.explanation +
            ' ' +
            a.coach.counterexample,
        ).has(t) ||
        tokens(
          a.plainLanguageSummary + ' ' + a.workedExample.fullCopyReadyPrompt,
        ).has(t),
    ) &&
    !/source|exercise|json|validator|example|verify|click|revision|paste|prompt|after|file|first|wrong|next|step|fix|explain this|again|earlier|changed|before|return|back|\d/i.test(
      q,
    )
  ) {
    return here(
      'I cannot verify that from this library. The closest available chapter is “' +
        a.title +
        '”. Ask for its example or open the Library to choose a different technique.',
    )
  }
  if (
    !navigation &&
    /\b(?:how|why|what|where|can|which|tell|does|should|if|is|my|explain|give|do|who|could|help|ask|show|would)\b|[?]/i.test(
      q,
    ) &&
    !/paste|copy prompt|what.{0,12}(?:click|next)|begin|expected (?:output|result)|what should i see|how.{0,12}verify this|sources? for|source of|draft work order|fixture check|complete flag|(?:save|open).{0,20}(?:html|file)|example prompt|what (?:is|are) (?:an? )?prompt|define a prompt|what should i type|what do i type|show me (?:the |a )?prompt/i.test(
      q,
    )
  ) {
    if (
      at !== 'B11-01' &&
      /html|javascript|json.ld|json schema|gross|offsetting|denominator/i.test(
        q,
      ) &&
      !/display|screen|missing required|quotation|picture/i.test(q) &&
      !calculation(q, prior)
    ) {
      for (const [id, re, text] of concepts) if (re.test(q)) return { id, text }
    }
    const clauses = q.split(/\?\s+(?=[A-Z])/).slice(0, 3)
    const first = chapter(
      q,
      clauses.length > 1 ? resolve(clauses[0], original) : a,
      prior,
    )
    const other = clauses
      .slice(1)
      .map((c) => resolve(c, original))
      .find((x) => x.id !== first.id)
    if (other) first.text += '\n\n' + other.id + ' · ' + other.coach.explanation
    return first
  }
  if (
    /exact (?:prompt|request|instruction)|(?:what|which).{0,24}(?:paste|type|copy)|(?:show|give|copy|repeat|see).{0,24}(?:prompt|request|instruction)|prompt verbatim/i.test(
      q,
    ) &&
    !/what is a prompt|define a prompt/i.test(q)
  )
    return here(
      /revis|second|follow.up/i.test(q) ? g.walkthrough : w.fullCopyReadyPrompt,
    )
  if (
    /expected (?:output|result|return)|what.{0,30}(?:expect|should (?:i see|i get|it return|the result|the answer|my output|appear|come)|look like)|correct (?:answer|output)/i.test(
      q,
    ) &&
    !/click|type|do first|do next/i.test(q)
  )
    return here(
      'Synthetic example · ' +
        (/revis|second|after|new version/i.test(q)
          ? g.expectedResult
          : w.expectedOutput) +
        '\nCheck · ' +
        a.oracle,
    )
  if (
    /(?:save|open|run|download|create|local|offline|without|no coding|\.txt).{0,45}(?:file|html|coding|agent|assistant|offline|locally|download)|(?:file|html).{0,35}(?:save|open|local|offline|download|\.txt)/i.test(
      q,
    )
  )
    return here(
      'Without a coding assistant, open Build and choose ' +
        (w.artifact !== 'text'
          ? 'Original HTML'
          : a.book === 'B06'
            ? 'the original reference files'
            : 'Download example under Observe') +
        '. Find the file in Downloads. Open a supplied .html file with a browser. For reviewed code use a plain-text editor, remove Markdown fences and save as demo.html, not demo.html.txt. Never run unknown code. Reopen offline and check the example. A supplied file is reference study only.',
    )
  if (
    /(?:do i|click|choose|press|action|step|start|begin|where).{0,20}first|first (?:step|action|click|button)|how (?:can|do|should) i (?:get )?(?:start|begin)|which button|where.{0,12}click/i.test(
      q,
    ) &&
    !/first.time|first draft|first version|first name/i.test(q)
  )
    return here(
      'First, open Observe and choose Copy prompt. Read the supplied facts before pasting into an approved assistant. Without one, compare the authored example below the button.',
    )
  if (
    /what.{0,14}next|next step|after (?:that|this|copy|paste)|how.{0,14}revis/i.test(
      q,
    )
  )
    return here(
      'Keep the first result. Choose Load revision, then Copy my draft. Ask for a second output and check this change · ' +
        g.expectedResult,
    )
  if (/recover|restore|undo|troubleshoot|doesn.t work|went wrong/i.test(q))
    return here(
      'Choose Restore example to reset the prompt. ' +
        w.exportRecoveryOrJustification +
        ' Check the result against the original · ' +
        w.expectedOutput,
    )
  for (const [id, re, text] of concepts)
    if (re.test(q)) {
      const limits = /fixture|assess|proficien|complete flag/i.test(q)
        ? ' Fixture checks cover the supplied data and configuration only. Human proficiency remains unassessed. Verify the changed case independently.'
        : ''
      return { id, text: text + limits }
    }
  if (
    /how.{0,25}(verify|test|check|teach)|prove (it|this)|know.{0,14}(right|correct)|verification mean/i.test(
      q,
    )
  )
    return here(
      'Predict a result without using the assistant’s answer. ' +
        a.oracle +
        ' Ask someone to repeat the test with a changed input and explain any difference. A correct sample alone cannot prove proficiency.',
    )
  if (
    /show (?:me )?(?:an? |another )?example|worked example|give (?:me )?an example/i.test(
      q,
    )
  )
    return here(
      'Synthetic example · ' +
        w.fullCopyReadyPrompt +
        '\nReference · ' +
        w.expectedOutput,
    )
  if (
    /why (?:does (?:it|this)|is (?:it|this)|that|so)|explain (?:this|that)|what does (?:this|that) mean|in simpler words/i.test(
      q,
    )
  )
    return here(a.plainLanguageSummary + ' ' + a.oracle)
  if (
    !/source|provenance|net (?:change|vs)|fixture check|draft work order|complete flag|unrelated/i.test(
      q,
    )
  )
    return chapter(q, a, prior)
}
