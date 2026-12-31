// The reader and guide share these typed arithmetic operations. Inputs have no effects.
export const formulas = {
  counts: 'planned − observed = shortfall, in one unit',
  variance:
    '(proposed − source) × unit price = signed effect. Gross sums absolute effects.',
  rate: 'resolved rate = wins ÷ (wins + losses). Overall rate = wins ÷ all cases.',
  cash: 'cash = settled receipts − spending − refunds. Forecast = cash + pending receipts − pending expenses.',
  threshold: 'strict > excludes equality. Inclusive ≥ includes equality.',
  attendance:
    'unclassified = reservations − visits − cancellations, assuming disjoint groups.',
}
const percent = (a, b) =>
  b ? ((a * 100) / b).toFixed(2) + '%' : 'Unknown (zero denominator)'
const money = (c) => (c < 0 ? '−' : '') + '$' + (Math.abs(c) / 100).toFixed(2)
const need = (reason) => {
  throw Error(reason)
}
export function calculate(kind, v) {
  const required = (...keys) =>
    keys.map((k) => {
      if (!Number.isSafeInteger(v[k]) || v[k] < 0 || v[k] > 100000000)
        need(
          'Give a nonnegative whole value for ' +
            k +
            ' within the supported range.',
        )
      return v[k]
    })
  if (kind === 'rate') {
    const [w] = required('won')
    for (const key of ['lost', 'waiting', 'resolved', 'total'])
      if (v[key] !== undefined) required(key)
    const d =
      v.resolved ??
      (v.lost !== undefined
        ? w + v.lost
        : v.total !== undefined && v.waiting !== undefined
          ? v.total - v.waiting
          : undefined)
    if (
      d != null &&
      (!Number.isSafeInteger(d) ||
        d < w ||
        (v.lost != null && d !== w + v.lost))
    )
      need('Check wins and losses against resolved cases.')
    const all =
      v.total ?? (d != null && v.waiting != null ? d + v.waiting : undefined)
    if (
      all != null &&
      (all < (d ?? w) ||
        (v.waiting != null && d != null && all !== d + v.waiting))
    )
      need('Check the total against the same period and population.')
    return (
      (d == null
        ? 'Resolved rate unknown. Supply losses or the resolved total.'
        : w +
          ' ÷ ' +
          d +
          ' = ' +
          percent(w, d) +
          ' resolved-case win rate. Count wins and losses independently and exclude waiting cases.') +
      (all != null
        ? ' All cases · ' + w + ' ÷ ' + all + ' = ' + percent(w, all) + '.'
        : ' Overall rate unknown. Supply the total or the waiting count.')
    )
  }
  if (kind === 'attendance') {
    const [n, a, c] = required('reservations', 'visits', 'cancellations')
    if (a + c > n) need('Check for overlap in this period.')
    return (
      n +
      ' − ' +
      a +
      ' − ' +
      c +
      ' = ' +
      (n - a - c) +
      ' unclassified. Do not infer no-shows. All · ' +
      percent(a, n) +
      '. Excluding cancellations · ' +
      percent(a, n - c) +
      '.'
    )
  }
  if (kind === 'cash') {
    const [i, o, r, p, f] = required(
      'received',
      'spent',
      'refund',
      'pending',
      'future',
    )
    const current = i - o - r
    return (
      'Settled cash · ' +
      money(i) +
      ' − ' +
      money(o) +
      ' − ' +
      money(r) +
      ' = ' +
      money(current) +
      '. Pending income ' +
      money(p) +
      ' and future costs ' +
      money(f) +
      ' are separate. Forecast · ' +
      money(current + p - f) +
      '.'
    )
  }
  if (kind === 'variance' || kind === 'counts') {
    const [b, a] = required('planned', 'observed')
    if (kind === 'counts')
      return (
        b +
        ' expected − ' +
        a +
        ' actual = ' +
        (b - a) +
        '. ' +
        (b === a
          ? 'Counts match.'
          : 'Hold ' +
            Math.abs(b - a) +
            ' ' +
            (Math.abs(b - a) === 1
              ? unitKey(v.unit || 'units')
              : v.unit || 'units') +
            ' for review (' +
            (b > a ? 'short' : 'over') +
            ').') +
        ' Cause unknown. Do not send or approve. Stop for human review.'
      )
    const [price] = required('price')
    const diff = (a - b) * price
    if (!Number.isSafeInteger(diff)) need('Amount exceeds the exact range.')
    return (
      a +
      ' − ' +
      b +
      ' = ' +
      (a - b) +
      ' units. Signed effect · ' +
      (a - b) +
      ' × ' +
      money(price) +
      ' = ' +
      money(diff) +
      '. Gross for this row · ' +
      money(Math.abs(diff)) +
      '. Preserve the original and hold differences for review.'
    )
  }
  if (kind === 'threshold') {
    const [t] = required('limit')
    return (
      'Exactly ' +
      t +
      ' is ' +
      (v.inclusive ? 'included' : 'excluded') +
      '. Test ' +
      (t - 1) +
      ', ' +
      t +
      ' and ' +
      (t + 1) +
      ' in the same unit. Strict > ' +
      t +
      ' flags only ' +
      (t + 1) +
      '. Inclusive ≥ ' +
      t +
      ' also flags ' +
      t +
      '.'
    )
  }
  need('Unknown calculation.')
}
const groups = {
  rate: {
    won: 'won|wins?|victor(?:y|ies)|on time|successful|successes',
    lost: 'lost|losses|loss|late|unsuccessful',
    waiting: 'open|pending|waiting|unresolved|undecided|in progress',
    resolved: 'resolved|closed|decided',
    total: 'total|overall|all',
  },
  attendance: {
    reservations: 'reservations?|bookings?',
    visits: 'visits?|attended|arrivals?',
    cancellations: 'cancell?ations?|cancel+ed',
  },
  counts: {
    planned:
      'planned|reserved|booked|ordered|requested|expected|scheduled|required|needed|baseline|target|source|original|budgeted|promised',
    observed:
      'actual|confirmed|received|counted|arrived|delivered|shipped|proposed|billed|invoiced|got|observed|on hand|available|found|supplied|have',
  },
}
const unitStop =
  /^(?:and|or|vs|versus|at|with|but|were|was|is|are|out|in|of|per|instead|today|now|against|on|for|from|to|so|while|yet|then|only|which|the|by|as|we|i|they|it|you|he|she|had|has|just|actually|already|still|also|more|than|less|each|remaining|not|this|same|earlier|that|here|there|please|what|how|why|draft|write|send)$/i
const unitKey = (word) =>
  word
    .replace(/(box|batch|class|bus|dress|brush)es$/, '$1')
    .replace(/(?<!s)s$/, '')
// Attach each number to its neighboring status, independent of field order.
// An isolated field or quantity cannot be silently paired with the next record.
function slots(q, group) {
  const values = {}
  const labels = Object.entries(groups[group])
  const anyLabel = new RegExp(
    '^(?:' + Object.values(groups[group]).join('|') + ')$',
    'i',
  )
  const positions = []
  const records = [
    ...q.matchAll(
      /\b(?:record|order|row|item|case)\s*(?:id\s*)?[#:]?\s*([a-z]\d+|[a-z](?=:))\b/gi,
    ),
  ]
  if (
    records.length > 1 ||
    [
      ...q.matchAll(
        /(?:^|[\n;,.]\s*)[a-z]\d*:\s*(?=\d|(?:ordered|billed|expected|received|planned|actual|won|lost)\b)/gi,
      ),
    ].length > 1
  )
    need('Use one record at a time and retain its identifier.')
  for (const number of q.matchAll(/\b\d+\b/g)) {
    const left = q.slice(0, number.index)
    const right = q.slice(number.index + number[0].length)
    if (
      /\bnot\s*$/.test(left) &&
      /\b(?:actually|correction|instead|update)\b/.test(q)
    )
      continue
    if (
      /\b(?:record|row|version|page|revision|id|order id|item id)\s*#?\s*$/.test(
        left,
      )
    )
      continue
    const possible = []
    for (const [key, pattern] of labels) {
      const before =
        left.match(
          new RegExp(
            '\\b(' +
              pattern +
              ')(?:\\s+(?:record|count|says|is|was|of|are|quantity|equals|to|for|only|just|a total of|actually|now|exactly|at|as|amount|deals?|cases?|opportunities|sales|tickets?|total))*\\s*[:=]?\\s+$',
            'i',
          ),
        ) || left.match(new RegExp('\\b(' + pattern + ')\\s*[:=]\\s*$', 'i'))
      const after = right.match(
        new RegExp(
          '^\\s+(?:([a-z]+)\\s+)?(?:(?:were|was|are|is|have|has|been|actually|still|currently|remain|remained|are still|have been|in)\\s+)*(' +
            pattern +
            ')\\b',
          'i',
        ),
      )
      if (before)
        possible.push({ key, weak: /^(?:have|all)$/i.test(before[1]) })
      if (
        after &&
        (!after[1] ||
          !unitStop.test(after[1]) ||
          /^(?:were|was|are|is|have|has|still|actually|in)$/i.test(after[1]))
      )
        possible.push({ key })
    }
    if (!possible.length) {
      if (
        (/\b(?:from|to|or|and|versus|vs)\s*$/.test(left) && positions.length) ||
        /^\s*(?:or|to)\s+\d/.test(right)
      )
        need('Separate alternatives from the final count.')
      continue
    }
    if (+number[0] > 100000000)
      need('The quantity is beyond the supported range.')
    const cleaned = right.replace(
      /^\s+(?:delivered|counted|received|ordered|planned|actual|confirmed|billed|expected)\b/i,
      '',
    )
    const word = cleaned.match(/^\s+([a-z]+)\b/i)?.[1]
    const unit =
      word && !anyLabel.test(word) && !unitStop.test(word) ? word : ''
    positions.push({ n: +number[0], possible, unit })
  }
  if (positions.length > labels.length)
    need('Supply one consistent value per field.')
  // At most five distinct fields. Reject competing readings rather than
  // resolving ties by the order in which a regex happened to run.
  const solutions = new Map()
  function visit(i) {
    if (i === positions.length) {
      solutions.set(JSON.stringify(values, Object.keys(groups[group])), {
        ...values,
      })
      return
    }
    const { n, possible } = positions[i]
    const strong = possible.filter((m) => !m.weak)
    for (const { key } of strong.length ? strong : possible) {
      if (values[key] !== undefined) continue
      values[key] = n
      visit(i + 1)
      delete values[key]
    }
  }
  visit(0)
  if (solutions.size !== 1) need('Supply one consistent value per field.')
  const parsed = solutions.values().next().value
  if (group === 'counts') {
    const units = positions.map((p) => p.unit).filter(Boolean)
    if (new Set(units.map(unitKey)).size > 1)
      need('Use the same unit for both counts.')
    if (units.some((unit) => unit.length > 36)) need('Use a short unit label.')
    if (units.length) parsed.unit = units.sort((a, b) => b.length - a.length)[0]
  }
  return parsed
}

export function countDraft(q, values = {}) {
  const role = q.match(
    /\b(?:for|to)\s+(?:(?:our|the|my|a)\s+)?((?:[a-z-]+\s+){0,3}?(?:manager|lead|director|supervisor|coordinator|team|crew|staff|organizer|contact|colleague|supplier|vendor|customer|client|reviewer|planner|desk|office|buyer|volunteers?))\b/i,
  )?.[1]
  const recipient = role ? ' · ' + role : ''
  const title = 'Draft only' + recipient + '\n'
  const { planned, observed, unit } = values || {}
  if (
    ![planned, observed].every(
      (n) => Number.isSafeInteger(n) && n >= 0 && n <= 100000000,
    )
  )
    return (
      title +
      'The counts are not confirmed. Please check the expected and actual quantities for the same item and unit before any change.'
    )
  const d = planned - observed
  const noun =
    typeof unit === 'string' && /^[a-z-]{1,45}$/i.test(unit) ? unit : 'units'
  const finding =
    d === 0
      ? 'the counts match'
      : d > 0
        ? 'a shortfall of ' + d
        : 'a surplus of ' + -d
  const action = /client|customer/i.test(role || '')
    ? 'Please confirm the figures so we can review the next step.'
    : 'Please check the source records before any change.'
  return (
    title +
    'We expected ' +
    planned +
    ' ' +
    (planned === 1 ? unitKey(noun) : noun) +
    ' and recorded ' +
    observed +
    ' — ' +
    finding +
    (d ? ' (cause unknown)' : '') +
    '. ' +
    action
  )
}

function cash(q) {
  const v = { received: 0, spent: 0, refund: 0, pending: 0, future: 0 }
  const fields = {
    future: /payable|future cost|pending (?:cost|expense)/,
    pending: /promis|pending|unpaid|expected/,
    refund: /refund|returned/,
    spent: /spent|paid|expense|cost|outflow/,
    received: /received|income|collected|deposit|inflow/,
  }
  const seen = new Set()
  for (const part of q.toLowerCase().split(/[,;]|\band\b|\bplus\b/)) {
    const amounts = part.match(/\d+(?:\.\d+)?/g)
    if (!amounts) continue
    const key = Object.keys(fields).find((k) => fields[k].test(part))
    if (!key || amounts.length !== 1 || !/^\d+(?:\.\d{1,2})?$/.test(amounts[0]))
      need(
        'Separate amounts with commas and give one settlement status and currency per amount.',
      )
    const [whole, fraction = ''] = amounts[0].split('.')
    const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'))
    const label = key + '-' + cents
    if (seen.has(label))
      need(
        'A repeated amount has the same status. Confirm distinct records before adding it twice.',
      )
    seen.add(label)
    v[key] += cents
  }
  return v
}
export function inspectValues(input, prior = '', id = '') {
  if (!/\d/.test(input)) return
  const q = input.toLowerCase()
  const correction =
    /\b(?:actually|instead|now|correction|change|same|update)\b/.test(q) &&
    !/\b(?:another|different|new) (?:case|example|record|order)/.test(q)
  const bound = q.match(
    /(?:over|above|greater than|at least|threshold(?: is| of)?|>=?)\s*(\d+)\b/,
  )
  let kind
  try {
    if (
      bound &&
      (/alert|threshold|strict|inclusive|minutes?|days?|greater than|at least/.test(
        q,
      ) ||
        id === 'B04-03')
    )
      kind = 'threshold'
    else if (
      /\b(?:won|lost|losses|wins?|victories|on time|successful|unsuccessful)\b/.test(
        q,
      ) ||
      (correction &&
        /\b(?:closed|pending|waiting|open|unresolved|total)\b/.test(q) &&
        /\b(?:won|wins?)\b/i.test(prior))
    )
      kind = 'rate'
    else if (
      /\b(?:reservations?|bookings?)\b/.test(q) &&
      !/\b(?:received|confirmed|got)\b/.test(q)
    )
      kind = 'attendance'
    else if (
      /\b(?:billed|invoiced|proposed quantity|unit price|per unit|each|apiece)\b/.test(
        q,
      ) &&
      /[$€£]|\b(?:usd|dollars?|price|per unit)\b/.test(q)
    )
      kind = 'variance'
    else if (
      (id === 'B04-04' ||
        /cash|refunded|settled|forecast|spent|expenses?|pending income/.test(
          q,
        )) &&
      /\$|dollars?|income|spent/.test(q)
    )
      kind = 'cash'
    else if (
      /\b(?:planned|confirmed|reserved|booked|ordered|expected|requested|delivered|arrived|received|counted|shipped|scheduled|shortage|got|observed|shortfall|on hand|billed|invoiced|actual|target|needed|budgeted)\b/.test(
        q,
      ) &&
      !/(?:\$|%|\b(?:percent|date|version|assertion|time zone|days?|minutes?|build|tests?)\b)/.test(
        q,
      )
    )
      kind = 'counts'
    if (!kind) return
    if (
      (kind === 'counts' || kind === 'variance') &&
      /\b(?:not|never|no)\s+\d|\b(?:between|roughly|about|approximately|around|nearly|under|more than|up to|at most)\s+\d|\d\s*\/\s*\d/.test(
        q,
      ) &&
      !correction
    )
      need('Use final whole quantities rather than alternatives or estimates.')
    if (
      (kind === 'cash' || kind === 'variance') &&
      /[€£]|\b(?:eur|gbp|cad|aud|yen|euros?|pounds?)\b/.test(q)
    )
      need('Use dollar amounts only.')
    if (
      /[-−]\s*(?:\$|usd)?\s*\d|\$\s*[−-]|\d,\d|\(\$\s*\d|\b(?:not|never|no|didn’t|didn\x27t) (?:ordered|received|delivered|won|lost|planned|confirmed|booked|got|billed|counted)|\d+ (?:not|never) /.test(
        q,
      ) ||
      (kind !== 'cash' && kind !== 'variance' && /\d\.\d/.test(q))
    )
      need('Check signs, units and whole counts before comparing.')
    let v
    if (kind === 'threshold')
      v = {
        limit: +bound[1],
        inclusive: /at least|>=|inclusive/.test(q) && !/not inclusive/.test(q),
      }
    else if (kind === 'cash') v = cash(q)
    else {
      const family = kind === 'variance' ? 'counts' : kind
      if (kind === 'variance') {
        const amounts = [
          ...q.matchAll(
            /(?:\$|\busd\b)\s*(\d+(?:\.\d+)?)\b|\b(\d+(?:\.\d+)?)\s+(?:dollars?|usd)\b/g,
          ),
        ]
        if (
          amounts.length !== 1 ||
          !/^\d+(?:\.\d{1,2})?$/.test(amounts[0][1] || amounts[0][2])
        )
          need('Give two whole quantities and one unit price in dollars.')
        const quantities = q
          .replace(amounts[0][0], ' ')
          .replace(
            /\bdollar (?:effect|impact|difference|discrepancy|amount)\b/g,
            ' ',
          )
        if (/\d\.\d|\$|\b(?:usd|dollars?)\b/.test(quantities))
          need('Use one exact price and whole quantities.')
        const [whole, cents = ''] = (amounts[0][1] || amounts[0][2]).split('.')
        v = slots(quantities, family)
        v.price = Number(whole) * 100 + Number(cents.padEnd(2, '0'))
      } else v = slots(q, family)
      if (kind === 'rate' || kind === 'counts') {
        const old =
          correction || (kind === 'rate' && v.total != null)
            ? slots(prior.toLowerCase(), family)
            : {}
        if (
          kind === 'rate' &&
          v.total != null &&
          v.lost == null &&
          v.won === old.won &&
          old.won + old.lost + old.waiting === v.total
        )
          v = { ...old, ...v }
        else if (correction && (!v.unit || old.unit === v.unit)) {
          if (kind === 'counts' && old.planned != null && old.observed != null)
            v = { ...old, ...v }
          if (kind === 'rate' && old.lost != null && old.won != null)
            v = {
              won: old.won,
              lost: old.lost,
              ...(old.waiting != null && { waiting: old.waiting }),
              ...v,
            }
        }
      }
    }
    return { kind, text: calculate(kind, v), values: v }
  } catch (e) {
    return {
      kind,
      text:
        (kind === 'counts'
          ? 'Which quantities belong to one record? Give expected and received counts in the same unit before drafting. '
          : '') +
        e.message +
        ' Hold for clarification.',
    }
  }
}

const fields = {
  'WF-M01': ['counts', 'planned observed'],
  'B04-01': ['variance', 'planned observed price'],
  'B04-02': ['rate', 'won lost waiting'],
  'B04-03': ['threshold', 'limit'],
  'B04-04': ['cash', 'received spent refund pending future'],
}
export function inspector(id) {
  const spec = fields[id]
  if (!spec) return ''
  const [kind, keys] = spec
  return `<details class="number-check"><summary>Check your assistant’s math independently</summary>
 <p>${formulas[kind]}. Use whole counts in the same unit. Enter money in dollars. Use 0 for a category only when you know there were none.</p>
 ${keys
   .split(' ')
   .map(
     (key) =>
       `<label>${{ planned: 'Planned or source quantity', observed: 'Actual or billed quantity', price: 'Unit price ($)', future: 'Future costs ($)', pending: 'Pending receipts ($)', spent: 'Paid expenses ($)', received: 'Settled receipts ($)', refund: 'Refunds paid ($)', limit: 'Threshold' }[key] || key}<input inputmode="decimal" data-amount="${key}"></label>`,
   )
   .join('')}
 <button type="button" class="outline" id="number-check">Calculate</button><p id="number-result" role="status"></p></details>`
}
export function bindInspector(root, id) {
  if (!fields[id]) return
  const out = root.querySelector('#number-result')
  const kind = fields[id][0]
  const inputs = root.querySelectorAll('[data-amount]')
  for (const field of inputs)
    field.oninput = () => {
      out.textContent = ''
    }
  root.querySelector('#number-check').onclick = () => {
    try {
      const values = {}
      for (const field of inputs) {
        const name = field.dataset.amount,
          amount = field.value.trim()
        const cash = name === 'price' || kind === 'cash'
        if (
          !(cash ? /^\d+(?:\.\d{1,2})?$/ : /^\d+$/).test(amount) ||
          +amount > (cash ? 1000000 : 100000000)
        )
          need(
            'Check ' +
              name +
              '. Give a nonnegative value within range, with no currency symbol.',
          )
        values[name] = Math.round(Number(amount) * (cash ? 100 : 1))
      }
      out.textContent = calculate(kind, values)
    } catch (e) {
      out.textContent = e.message
    }
  }
}
