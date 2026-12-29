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
    const d = v.resolved ?? (v.lost === undefined ? undefined : w + v.lost)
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
          ' resolved. Count wins and losses independently and exclude waiting cases.') +
      (all != null
        ? ' All cases · ' + w + ' ÷ ' + all + ' = ' + percent(w, all) + '.'
        : '')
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
            (v.unit || 'units') +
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
    won: 'won|wins?|victories|on time',
    lost: 'lost|losses|loss|late',
    waiting: 'open|pending|waiting|unresolved',
    resolved: 'resolved|closed',
    total: 'all|total',
  },
  attendance: {
    reservations: 'reservations?|bookings?',
    visits: 'visits?|attended|arrivals?',
    cancellations: 'cancell?ations?|cancel+ed',
  },
  counts: {
    planned:
      'planned|reserved|ordered|requested|expected|scheduled|required|needed|baseline|source|original',
    observed:
      'have|actual|confirmed|received|counted|arrived|delivered|shipped|proposed|billed|invoiced',
  },
}
function slots(q, group) {
  const values = {},
    units = new Set(),
    used = new Set()
  for (const [key, labels] of Object.entries(groups[group])) {
    const re = new RegExp('\\b(?:' + labels + ')\\b', 'gi')
    for (const match of q.matchAll(re)) {
      const left = q.slice(0, match.index),
        right = q.slice(match.index + match[0].length)
      const prev = left.match(/(\d+)(?:\s+([a-z]+))?\s*$/i)
      const next = right.match(
        /^(?:\s+(?:record|count|says|is|was|of|are|quantity|equals|to))*(?:\s*[:=,]\s*|\s+)(\d+)\b(?:\s+([a-z]+))?/i,
      )
      const before =
        prev &&
        !used.has(prev.index) &&
        !/^(?:and|but|over|or|the|at|of|with|to)$/i.test(prev[2] || '')
      const num = before ? prev : next
      if (!num) continue
      const pos = before
        ? prev.index
        : match.index + match[0].length + next[0].indexOf(next[1])
      if (used.has(pos)) continue
      used.add(pos)
      if (values[key] != null || +num[1] > 100000000)
        need('Supply one consistent value per field.')
      values[key] = Number(num[1])
      if (
        group === 'counts' &&
        num[2] &&
        !/^(?:and|or|at|with|but|were|was|is|are|out|in|of|per|instead|today|now|against|on|for|from|to|so|while|yet|then|only|which|the)$/i.test(
          num[2],
        )
      )
        units.add(num[2].toLowerCase())
    }
  }
  if (units.size > 1) need('Use the same unit for both counts.')
  if (units.size) values.unit = [...units][0]
  return values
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
  for (const part of q.toLowerCase().split(/[,;]|\band\b|\bplus\b/)) {
    const amounts = part.match(/\d+(?:\.\d+)?/g)
    if (!amounts) continue
    const key = Object.keys(fields).find((k) => fields[k].test(part))
    if (!key || amounts.length !== 1 || !/^\d+(?:\.\d{1,2})?$/.test(amounts[0]))
      need(
        'Separate amounts with commas and give one settlement status and currency per amount.',
      )
    const [whole, fraction = ''] = amounts[0].split('.')
    v[key] += Number(whole) * 100 + Number(fraction.padEnd(2, '0'))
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
    else if (/\b(?:won|lost|losses|wins?|victories|on time)\b/.test(q))
      kind = 'rate'
    else if (/reservations?|bookings?/.test(q)) kind = 'attendance'
    else if (
      (id === 'B04-04' || /cash|refunded|settled|forecast/.test(q)) &&
      /\$|dollars?|income|spent/.test(q)
    )
      kind = 'cash'
    else if (
      /\b(?:billed|invoiced|proposed quantity|unit price|per unit)\b/.test(q) &&
      /\$|price|per unit/.test(q)
    )
      kind = 'variance'
    else if (
      /\b(?:planned|confirmed|reserved|ordered|expected|requested|delivered|arrived|received|counted|shipped|scheduled|shortage)\b/.test(
        q,
      ) &&
      !/(?:\$|percent|%|date|version|assertion|time zone|days?|minutes?|build|tests?)/.test(
        q,
      )
    )
      kind = 'counts'
    if (!kind) return
    if (/[$€£]/.test(q) && kind === 'cash' && /[€£]/.test(q))
      need('Use dollar amounts only.')
    if (
      /[-−]\d|\d,\d|\b(?:not|never) (?:ordered|received|delivered|won|lost)|\d+ (?:not|never) /.test(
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
      v = slots(q, family)
      if (kind === 'variance') {
        const price = q.match(/\$\s*(\d+(?:\.\d{1,2})?)\b/)
        if (!price || /\d\.\d/.test(q.replace(price[0], '')))
          need('Give two whole quantities and one unit price in dollars.')
        v.price = Math.round(Number(price[1]) * 100)
      }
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
            v = { won: old.won, lost: old.lost, ...v }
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
