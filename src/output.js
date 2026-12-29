import { capacity } from './capacity.js'
import { inspectValues } from './inspect.js'
import { evaluate } from './practicum.js'
import { requestsEffect } from './teaching.js'
export const baseSales = [
  ['January', 120],
  ['February', 180],
  ['March', 200],
]
export const salesPrompt =
  'Create one self-contained HTML file with embedded CSS and JavaScript for a responsive fictional sales dashboard. Data: January $120, February $180, March $200. Show total, monthly table and accessible bar chart. No external libraries/network calls, no customer records. Return the entire HTML.'
export const follow =
  'Add April $100 while keeping the existing months and recompute the total.'
export function sales(rows) {
  const sum = rows.reduce((s, [, n]) => s + n, 0),
    max = Math.max(1, ...rows.map((r) => r[1]))
  if (
    !rows.length ||
    rows.some(
      ([m, n]) =>
        !/^([A-Za-z]+)$/.test(m) ||
        !Number.isSafeInteger(n) ||
        n < 0 ||
        n > 100000000,
    ) ||
    new Set(rows.map((r) => r[0].toLowerCase())).size !== rows.length
  )
    throw Error('Use one whole dollar amount per distinct month.')
  const table =
    '<table><caption>Sales by month · fictional</caption><thead><tr><th>Month</th><th>USD</th><th>Relative sales</th></tr></thead><tbody>' +
    rows
      .map(
        ([m, n]) =>
          '<tr><th scope="row">' +
          m +
          '</th><td>$' +
          n +
          '</td><td><meter aria-label="' +
          m +
          ' sales" max="' +
          max +
          '" value="' +
          n +
          '">$' +
          n +
          '</meter></td></tr>',
      )
      .join('') +
    '</tbody></table>'
  const html =
    '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Monthly sales</title><style>body{max-width:42rem;margin:6vw auto;padding:1rem;font:1rem/1.6 system-ui;color:#104732;background:#faf9f4}table{width:100%}th,td{text-align:left;padding:.5rem;border-bottom:1px solid #b4c8be}meter{width:100%}caption{text-align:left}</style><h1>Monthly sales</h1>' +
    table +
    '<h2 id="total">Total $' +
    sum +
    '</h2><button>Sort by sales</button><script>const body=document.querySelector("tbody");document.querySelector("button").onclick=()=>{const rows=Array.from(body.rows);const amount=row=>Number(row.cells[1].textContent.slice(1));rows.sort((a,b)=>amount(b)-amount(a));body.append(...rows);document.getElementById("total").textContent="Total $"+rows.reduce((sum,row)=>sum+amount(row),0)}</script></html>'
  return { html, table, sum }
}
export function prepare(task) {
  const q = task.question.trim()
  if (requestsEffect(q) || task.app) return null
  const a = task.article
  if (!a) return null
  if (
    /capacity|shortfall|confirmed|planned/i.test(q) &&
    /dashboard|file|capacity/i.test(q)
  ) {
    const checked = inspectValues(q)
    if (checked?.kind === 'counts' && checked.values)
      return capacity(checked.values)
    return {
      text: 'For a capacity page provide both whole counts in the same unit. For example, “Create a capacity dashboard with 36 seats planned and 29 confirmed.”',
    }
  }
  const addition =
    /^(please )?add\s+/i.test(q) &&
    (task.monthly || a.id === 'B04-01') &&
    /\$/.test(q)
  if (
    addition ||
    (/dashboard/i.test(q) && /build|create|make|generate|produce/i.test(q))
  ) {
    const pairs = [
      ...q.matchAll(
        /\b(January|February|March|April|May|June|July|August|September|October|November|December)\s*(?:[:=]|was)?\s*\$?(\d+)\b/gi,
      ),
    ]
    if (
      /\d/.test(q) &&
      (!pairs.length ||
        pairs.length !== q.match(/\d+/g).length ||
        /[-−]\s*\$?\d|\d\s*%/.test(q))
    )
      return {
        text:
          'I can make a monthly sales page with one whole dollar value per month. Use month names, for example May $82, June $120. For another format, use this editable brief with your approved assistant.\n' +
          salesPrompt,
      }
    if (
      !pairs.length &&
      /inventory|dispatch|orders|ticket|reconcil|operations|lead|crm/i.test(q)
    )
      return null
    try {
      const supplied = pairs.map((m) => [m[1], +m[2]])
      const rows = addition
        ? [...(task.monthly || baseSales), ...supplied]
        : pairs.length
          ? supplied
          : baseSales
      const { sum, html } = sales(rows)
      return {
        name: 'dashboard.html',
        body: html,
        rows,
        text:
          'HTML supplies the table, CSS fits it to your screen and JavaScript sorts the rows. ' +
          (pairs.length ? 'Using your monthly values' : 'Fictional reference') +
          ' · ' +
          rows.map((r) => '$' + r[1]).join(' + ') +
          ' = $' +
          sum +
          '. Save dashboard.html and open it in a browser.\n\n' +
          salesPrompt.replace(
            'January $120, February $180, March $200',
            rows.map(([m, v]) => m + ' $' + v).join(', '),
          ) +
          (pairs.length ? '' : '\n\n' + follow + ' The revised total is $600.'),
      }
    } catch (e) {
      return { text: e.message }
    }
  }
  if (/(?:graph|dependenc)/i.test(q) && q.includes('{')) {
    const raw = q.slice(q.indexOf('{'), q.lastIndexOf('}') + 1)
    try {
      const result = evaluate('WF-M23', raw, JSON.parse(raw))
      return {
        text: result,
        name: 'graph-review.txt',
        body: raw + '\n' + result,
      }
    } catch (e) {
      return {
        text:
          'Cannot validate this plan. ' +
          e.message +
          ' Use a JSON object mapping step names to arrays of prerequisite names.',
      }
    }
  }
  if (
    /\b(?:draft|prepare|make|generate|create|export|write)\b.*\b(?:work order|context packet|prompt packet)\b/i.test(
      q,
    )
  ) {
    const body = [
      'DRAFT · no execution authority',
      'Objective · ' + q,
      'Source · ' + a.id + ' / ' + a.title + ' v' + a.practice.version,
      'Reference instruction · ' + a.workedExample.fullCopyReadyPrompt,
      'Expected reference · ' + a.workedExample.expectedOutput,
      'Constraints · ' + a.practice.reason,
      'Revision · ' + a.tryWithGuidance.walkthrough,
      'Expected change · ' + a.tryWithGuidance.expectedResult,
      'Evidence · preserve both files and source revision. Hold if facts are missing. Return for independent review before any external action.',
    ].join('\n\n')
    return { text: body, name: 'brief.txt', body }
  }
  return null
}
