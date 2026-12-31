// Typed facts only. No mail, live lookup, provider or file execution.
export const examples = [
  [
    'Correspondence',
    'Write a calm message to the project team. The Friday delivery moved to Monday. Ask for acknowledgement only. Do not send or invent a reason.',
    'Make it more formal. Preserve Monday and omit any reason.',
    'A date change is evidence of a new schedule. An explanation would require a separate source. The revision changes the greeting and request without assigning blame.',
  ],
  [
    'Proposal',
    'Draft a one-page proposal for a fictional repair shop to pilot AI-assisted appointment triage. Scope: classify fictional requests, draft replies, and produce a weekly exceptions report. No automated scheduling or external sends. Do not invent a budget.',
    'Make it shorter for the service manager. Keep the exclusions.',
    'A proposal asks for a decision. Put observable evidence ahead of an investment decision. An unknown budget stays open even when the pilot sounds promising.',
  ],
  [
    'SOP',
    'Write an SOP for reviewing incoming fictional repair requests. Missing addresses must remain unresolved. Do not send replies.',
    'Also hold requests with missing serial numbers.',
    'A standard operating procedure tells a second person exactly which source to read, what stops the work and how to resume. The additional condition applies before drafting.',
  ],
  [
    'Technical documentation',
    'Write technical documentation for an offline capacity dashboard. Include JSON recovery and input limits.',
    'Make it concise for a support technician.',
    'Separate the original HTML from the changing data. A fresh page starts with its authored values. A backup restores fields, never authority.',
  ],
  [
    'Evidence report',
    'Draft a factual report using only Record S1: 8 tickets received; Record S2: 5 resolved; Record S3: 3 awaiting review. Cite each fact. Do not infer SLA performance.',
    'S2 corrected to 4',
    'Every observation below has a source identifier. Reconciliation and division are separate operations. A mismatch leaves one ticket unexplained. It does not prove that ticket was resolved.',
  ],
]
const kinds = ['message', 'proposal', 'SOP', 'technical guide', 'report']
function kind(q) {
  if (
    /\b(?:report|summary|reconcile)\b/i.test(q) &&
    /\b[A-Z]+\d+\b|\[[A-Z][A-Z0-9_-]*\]/i.test(q)
  )
    return 4
  if (/\bproposal\b/i.test(q)) return 1
  if (/\bSOP\b|standard operating procedure/i.test(q)) return 2
  if (/technical (?:document|guide)|user manual|documentation/i.test(q))
    return 3
  if (/\b(?:note|email|message|correspondence|letter|memo)\b/i.test(q)) return 0
}
const date =
  '(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|\\d{4}-\\d{2}-\\d{2}|[A-Z][a-z]{2,8} \\d{1,2})'
function rows(q) {
  const hits = [
    ...q.matchAll(
      /(?:\b([a-z]{1,6}\d{1,5})|\[([a-z][a-z0-9_-]{0,30})\])\s*(?:[:=]|says|shows|records)?\s*(\d+)\s*(?:tickets?|cases?|items?|orders?|requests?)?\s*(received|resolved|closed|waiting|awaiting review|open|pending)\b/gi,
    ),
  ]
  return hits.map(([, id, bracket, n, word]) => ({
    id: bracket || id.toUpperCase(),
    n: Number(n),
    key: /received/i.test(word)
      ? 'received'
      : /resolved|closed/i.test(word)
        ? 'resolved'
        : 'pending',
  }))
}
const entity = (q, re) => q.match(re)?.[1]?.trim()
function render(d) {
  const { type, brief, formal, short, recipient, changes } = d
  const title = kinds[type]
  const constraints = [brief, ...changes].join('\n')
  if (type === 0) {
    const greeting = formal
      ? 'Dear ' + recipient + ','
      : d.warm
        ? 'Hi ' + recipient + ','
        : 'Hello ' + recipient + ','
    const line = d.from
      ? 'The ' +
        d.subject +
        (short
          ? ' has moved from ' + d.from + ' to '
          : ' originally planned for ' + d.from + ' has moved to ') +
        d.to +
        '.'
      : d.statement
    if (!line)
      return {
        text: 'What fact or schedule change should the message communicate? For example, “Draft a note to the team. The Friday delivery moved to Monday.”',
      }
    const request =
      d.request ||
      (d.noReply
        ? 'No reply is needed.'
        : formal
          ? 'Please acknowledge receipt of this update.'
          : /acknowledg|confirm receipt|reply to confirm/i.test(constraints)
            ? 'Please acknowledge this update when you have a chance.'
            : '')
    return [
      greeting,
      line,
      d.addendum,
      request,
      ...(short
        ? []
        : [d.warm ? 'Thanks for your flexibility.' : 'Thank you.']),
    ]
      .filter(Boolean)
      .join(short ? ' ' : '\n\n')
  }
  if (type === 4) {
    const rec = d.records
    if (
      rec.length !== 3 ||
      new Set(rec.map((r) => r.id.toLowerCase())).size !== 3 ||
      new Set(rec.map((r) => r.key)).size !== 3 ||
      rec.some((r) => !Number.isSafeInteger(r.n) || r.n > 100000000)
    )
      return {
        text:
          'I need three distinct record IDs with whole counts for received, resolved and pending in the same period. Keep the original source labels. Example · ' +
          examples[4][1],
      }
    const get = (k) => rec.find((r) => r.key === k)
    const a = get('received'),
      b = get('resolved'),
      c = get('pending'),
      gap = a.n - b.n - c.n
    const ids = rec.map((r) => '[' + r.id + ']').join(' ')
    return [
      'Ticket status · ' + recipient,
      a.n +
        ' received [' +
        a.id +
        ']. ' +
        b.n +
        ' resolved [' +
        b.id +
        ']. ' +
        c.n +
        ' awaiting review [' +
        c.id +
        '].',
      'Reconciliation · ' +
        b.n +
        ' + ' +
        c.n +
        ' = ' +
        (b.n + c.n) +
        ' against ' +
        a.n +
        '. ' +
        (gap
          ? Math.abs(gap) +
            (gap > 0
              ? ' unexplained. Keep the difference open.'
              : ' excess. Check overlap or duplicate rows.')
          : 'Counts reconcile assuming disjoint groups.') +
        ' ' +
        ids,
      'Resolved among received · ' +
        b.n +
        ' / ' +
        a.n +
        ' = ' +
        (a.n && b.n <= a.n
          ? Number(((100 * b.n) / a.n).toFixed(2)) + '%'
          : 'unknown') +
        ' [' +
        b.id +
        '] [' +
        a.id +
        '].',
      'No elapsed times, service target, satisfaction or individual outcomes were supplied. No SLA conclusion is supported.',
    ].join(short ? '\n' : '\n\n')
  }
  const scope = entity(brief, /\bscope\s*:\s*([^\n.]+)/i)
  const topic =
    entity(brief, /(?:\bfor |\bto pilot |\bon )([^.!?\n]+)/i) || brief
  const lead = (formal ? 'Prepared for ' : 'For ') + recipient + ' · ' + topic
  if (type === 1) {
    const work =
      scope || entity(brief, /\bto (?:pilot |implement )?([^.\n]+)/i) || topic
    return [
      'Proposal · ' + lead,
      'Decision requested · Authorize a reversible pilot limited to fictional inputs for ' +
        work +
        '.',
      'Workflow · Freeze a source copy. A coordinator prepares a draft for each input. A second reader compares the draft with the source and holds discrepancies before use.',
      'Deliverables · ' +
        work +
        '. Retain the input, proposed result and exception list together.',
      'Exclusions · No automated scheduling, external sends, live record changes or spending.',
      'Review · Every input must be accounted for exactly once. A missing field must enter the exception list. Restore the original copy if any draft loses a constraint.',
      'Next decision · Review the exception list and the recovered sample before deciding whether to proceed. Budget and authorization remain pending.',
    ].join(short ? '\n' : '\n\n')
  }
  if (type === 2) {
    const conditions = [
      ...constraints.matchAll(
        /(?:missing|without)\s+(?:a |an )?([a-z -]{2,42}?)(?=\s+(?:must|should|remain|stay|are|is|requests|or)|[.,;\n]|$)/gi,
      ),
    ].map((m) => m[1].trim())
    const hold =
      [...new Set(conditions)].join(' or ') || 'required source information'
    return [
      'Standard operating procedure · ' + lead,
      'Owner · An intake coordinator prepares each item. A separate reviewer controls release.',
      '1. Preserve the original request with its identifier and revision. Work only on a copy.',
      '2. Check the supplied fields against that copy. Missing ' +
        hold +
        ' means unresolved. Log the missing field and stop that item. Never fill it by inference.',
      '3. For a complete request, prepare an internal draft. Record the request ID, source revision, proposed response and status together.',
      '4. A human reviewer compares the draft with the original. Record the decision and date. Do not send, schedule or change records.',
      'Recovery · If a source changes, retire the previous draft, reopen the saved source and repeat from step 2.',
    ].join(short ? '\n' : '\n\n')
  }
  if (!/capacity|chairs|seats/i.test(brief))
    return [
      'Technical handoff · ' + lead,
      'Contract · ' + brief,
      'Operation · Preserve the supplied source and configuration as version 1. Work in an isolated copy. Record the exact input, output and dependency versions.',
      'Validation · Compare one known input with its documented result. Withhold use if the contract lacks inputs, expected output or a recovery path.',
      'Rollback · Restore version 1 and verify the known input again. Specific commands and platform requirements remain unconfirmed.',
    ].join('\n\n')
  return [
    'Capacity dashboard · ' + lead,
    'Open capacity.html in a browser. The page reads planned and confirmed counts locally. Each must be a whole number from 0 to 100,000,000.',
    'Difference = planned − confirmed. Positive means shortfall. Negative means surplus. The note is unsent.',
    'Choose Export JSON. Keep capacity.json with the original HTML. The file contains schema capacity/1, unit, planned and confirmed.',
    'Reopen the HTML and choose Reopen JSON. Select the backup. An invalid unit, schema or count leaves the current values intact.',
  ].join(short ? '\n' : '\n\n')
}
function resolve(q, last) {
  const revision =
    last &&
    !/(?:make|add|now|create|draft|write|compose) (?:a |an |the )?(?:new |sales |capacity )?(?:dashboard|graph|report|proposal|SOP|work order|email|message|letter|note|guide|council|macro)\b/i.test(
      q,
    ) &&
    /^(?:please )?(?:revise|rewrite|now |also |instead|make |shorten|shorter|more (?:formal|friendly|concise)|warmer|remove |drop |use |omit |change |add |keep |actually|correct|(?:[a-z]+\d+|\[[a-z][a-z0-9_-]*\]) (?:corrected|is|should))/i.test(
      q,
    )
  const type = revision ? last.type : kind(q)
  if (
    type === undefined ||
    (!revision &&
      !/\b(?:draft|write|create|prepare|compose|produce|generate|make|report using)\b/i.test(
        q,
      ))
  )
    return
  if (
    !revision &&
    /\b(?:how|explain|help me understand)\b/i.test(q.slice(0, 22))
  )
    return
  if (
    !revision &&
    type === 0 &&
    /\b(?:planned|ordered|received)\b.{0,12}\d|\d+ (?:confirmed|received|planned)/i.test(
      q,
    )
  )
    return
  return { type, revision }
}
export const isDocument = (q, last) => !!resolve(q, last)
export function compose(q, last) {
  const fields = resolve(q, last)
  if (!fields) return
  const { type, revision } = fields
  const d = revision
    ? structuredClone(last)
    : {
        type,
        brief: q,
        changes: [],
        recipient: type === 0 ? 'Team' : 'internal review',
        records: rows(q),
      }
  if (revision) d.changes.push(q)
  const recipient = entity(
    q,
    /(?:\bto |\bfor )(?:a |an |the |a fictional )?([a-z -]{0,35}?\b(?:team|manager|director|staff|members|technician|board|volunteers|customers))\b/i,
  )
  if (recipient)
    d.recipient = recipient
      .split(/\s+(?:to|for)\s+/i)
      .at(-1)
      .replace(/^(fictional |the )/i, '')
  if (/formal|professional/i.test(q)) {
    d.formal = true
    d.warm = false
  }
  if (/warm|casual|friendl|less formal/i.test(q)) {
    d.formal = false
    d.warm = true
  }
  if (/short|briefly|concise/i.test(q)) d.short = true
  if (/no reply|no response/i.test(q)) {
    d.noReply = true
    d.request = ''
  }
  if (
    /(?:remove|omit|drop|without|don.t ask for) .*?(?:reply|acknowledg|confirm)/i.test(
      q,
    )
  ) {
    d.noReply = false
    d.request = ''
  }

  if (type === 0) {
    if (!recipient) {
      const name = entity(
        q,
        /\b(?:to|for) ([A-Z][a-z]{1,24}(?: [A-Z][a-z]{1,24})?)(?=[\s.,:!])/,
      )
      if (name && !new RegExp('^' + date + '$', 'i').test(name))
        d.recipient = name
    }
    const requested = entity(
      q,
      /\b(?:ask(?:ing)? (?:them |everyone |her |him )?to |request (?:that )?(?:they |we )?)([^.!?\n]+)/i,
    )
    if (requested && !/acknowledge|confirm receipt/i.test(requested))
      d.request = 'Please ' + requested + '.'
    const move =
      q.match(
        new RegExp(
          '(' +
            date +
            ')\\s+([a-z -]{2,30}?)\\s+(?:has |was |is )?(?:moved|shifted|rescheduled|changed)(?: from)? to (' +
            date +
            ')',
          'i',
        ),
      ) || q.match(new RegExp('from (' + date + ')() to (' + date + ')', 'i'))
    if (move) {
      d.from = move[1]
      d.to = move[3]
      d.subject =
        move[2] ||
        entity(q, /\b(delivery|meeting|pickup|session|event|workshop)\b/i) ||
        'schedule'
    } else if (revision) {
      const change = q.match(
        new RegExp('(?:to |instead |now )(' + date + ')', 'i'),
      )
      if (change) d.to = change[1]
      if (!d.from && d.statement && change)
        d.statement = d.statement.replace(new RegExp(date, 'i'), change[1])
      const added = entity(
        q,
        /^(?:also )?(?:include|mention|add)(?: that)? (.+?)[.?!]?$/i,
      )
      if (added && !/send|approve|claim|reason|invent|budget/i.test(added))
        d.addendum = added.charAt(0).toUpperCase() + added.slice(1) + '.'
    } else {
      const fact =
        entity(
          q,
          /(?:about|that|saying|to let (?:them|her|him) know|to explain)\s+([^.!?\n]+)/i,
        ) ||
        q
          .split(/[.!?:]\s+/)
          .slice(1)
          .find(
            (x) =>
              !/^((do|don.t|please|leave|no|ask|keep|make|avoid|only)\b)/i.test(
                x,
              ),
          )
      if (fact)
        d.statement = (fact.charAt(0).toUpperCase() + fact.slice(1)).replace(
          /[.!?]?$/,
          '.',
        )
      if (!d.statement && /\bw(?:elcome|elcoming)\b/i.test(q)) {
        d.statement = 'Welcome! We’re glad to have you with us.'
      }
      if (!d.statement && requested) d.statement = 'I’m writing with a request.'
    }
  }
  if (revision && type === 4) {
    const m = q.match(
      /(?:\b([a-z]+\d+)|\[([a-z][a-z0-9_-]*)\])\s+(?:corrected to|is now|should be|is|to)\s+(\d+)\b(?![.,]\d)/i,
    )
    const row =
      m &&
      d.records.find((r) => r.id.toUpperCase() === (m[1] || m[2]).toUpperCase())
    if (row) row.n = +m[3]
    else if (!/short|formal|concise|audience/i.test(q))
      return {
        text: 'Which existing record changed? Use its ID and replacement count, for example “S2 corrected to 4”. I have kept the original report.',
      }
  }
  const body = render(d)
  if (typeof body !== 'string') return body
  const version = 1 + d.changes.length
  const text = 'Draft only · ' + kinds[type] + ' · v' + version + '\n\n' + body
  const prompt = [
    'Create a complete ' +
      kinds[type] +
      ' for ' +
      d.recipient +
      '. Use only this brief and its ordered updates. Preserve source IDs and mark missing facts. Do not take any external action.',
    d.brief,
    ...d.changes,
  ].join('\n')
  return { text, body: text, name: 'draft-v' + version + '.md', doc: d, prompt }
}
