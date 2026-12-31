import test from 'node:test'
import assert from 'node:assert/strict'
import { briefs } from '../src/dashboard-briefs.js'
import { ordersTransfers } from '../src/orders.js'

// Compute from the printed rows independently of the worked answers.
// These checks do not execute, or certify, code returned by a learner's AI.
const sum = (numbers) => numbers.reduce((a, b) => a + b, 0)
const total = (rows, col) => sum(rows.map((row) => row[col]))
const cents = (amount) => Number(amount.replace('.', ''))
const money = (n) => (n < 0 ? '−' : '') + '$' + (Math.abs(n) / 100).toFixed(2)
const percent = (part, whole) => ((100 * part) / whole).toFixed(1) + '%'
const noun = (n, word, plural = word + 's') =>
  n + ' ' + (n === 1 ? word : plural)
const expected = {
  executive(rows) {
    const due = total(rows, 1),
      onTime = total(rows, 2)
    const state = 10 * onTime >= 9 * due ? 'target met' : 'below target'
    return (
      onTime + '/' + due + ' on time · ' + percent(onTime, due) + ' · ' + state
    )
  },
  service(rows) {
    const open = rows.filter((row) => row[1] === 'waiting')
    const late = open.filter((row) => row[2] > 30).map((row) => row[0])
    return (
      open.length +
      ' waiting · ' +
      (total(open, 2) / open.length).toFixed(1) +
      ' min mean · ' +
      (late.length ? 'late ' + late.join(', ') : 'none late')
    )
  },
  crm(rows) {
    const open = rows.filter((row) => row[1] === 'open')
    const stale = open.filter((row) => row[3] > 14).map((row) => row[0])
    const won = rows.filter((row) => row[1] === 'won').length
    return (
      '$' +
      total(open, 2) +
      ' open · ' +
      (stale.length ? 'stale ' + stale.join(', ') : 'none stale') +
      ' · ' +
      ((100 * won) / (rows.length - open.length)).toFixed(2) +
      '% closed win rate'
    )
  },
  sales(rows) {
    const weekly = Object.fromEntries(
      rows.map(([id, gross, returns]) => [id, gross - returns]),
    )
    const delta = weekly.W3 - weekly.W2
    return (
      '$' +
      (total(rows, 1) - total(rows, 2)) +
      ' net · W3 change ' +
      (delta < 0 ? '−' : '+') +
      '$' +
      Math.abs(delta)
    )
  },
  inventory(rows) {
    const shortage = rows
      .map(([, stock, used, min]) => min + used - stock)
      .filter((x) => x > 0)
    return shortage.length + ' flagged · ' + sum(shortage) + ' units short'
  },
  cash(rows) {
    const amount = (kind) =>
      sum(rows.filter((row) => row[1] === kind).map((row) => cents(row[2])))
    const balance = amount('received') - amount('spent')
    return (
      money(balance) +
      ' cash · ' +
      money(balance + amount('pending')) +
      ' forecast'
    )
  },
  exceptions(rows) {
    const effects = rows
      .filter((row) => row[1] !== row[2])
      .map(([, expected, actual, price]) => actual * price - expected * price)
    return (
      noun(effects.length, 'exception') +
      ' · $' +
      sum(effects) +
      ' net · $' +
      sum(effects.map(Math.abs)) +
      ' gross'
    )
  },
  workforce(rows) {
    const enrolled = total(rows, 1),
      complete = total(rows, 2)
    const gaps = rows.map(([name, count, finished]) => [name, count - finished])
    const most = gaps.sort((a, b) => b[1] - a[1])[0]
    return (
      complete +
      '/' +
      enrolled +
      ' complete · ' +
      percent(complete, enrolled) +
      ' · largest gap ' +
      most.join(' ')
    )
  },
  projects(rows) {
    const done = new Set(
      rows.filter((row) => row[1] === 'done').map((row) => row[0]),
    )
    const ready = rows.filter(
      ([task, , need]) =>
        !done.has(task) && (need === 'none' || done.has(need)),
    )
    return (
      done.size +
      ' done · ready ' +
      ready.map((row) => row[0]).join(', ') +
      ' · ' +
      (rows.length - done.size - ready.length) +
      ' blocked'
    )
  },
  documents(rows) {
    const valid = rows.filter((row) => row[2] !== 'unreadable')
    const matches = valid.filter((row) => row[1] === row[2]).length
    return (
      noun(matches, 'match', 'matches') +
      ' · ' +
      (valid.length - matches) +
      ' different · ' +
      (rows.length - valid.length) +
      ' unreadable · ' +
      (rows.length - matches) +
      ' to review'
    )
  },
  operations(rows) {
    const diff = total(rows, 2) - total(rows, 3)
    const growing = rows
      .filter((row) => row[2] > row[3])
      .map(([id, , a, f]) => id + ' +' + (a - f))
    return (
      total(rows, 1) +
      diff +
      ' remaining · change ' +
      String(diff).replace('-', '−') +
      ' · ' +
      (growing.length ? 'growing ' + growing.join(', ') : 'none growing')
    )
  },
  spreadsheet(rows) {
    const gaps = rows.map(([, required, counted]) =>
      required > counted ? required - counted : 0,
    )
    return (
      sum(gaps) +
      ' units short · ' +
      money(sum(gaps.map((gap, i) => gap * cents(rows[i][3])))) +
      ' total'
    )
  },
}

test('All twelve complete prompts, their copy targets and the seven earlier follow-ups remain available', () => {
  const html = ordersTransfers(String)
  assert.deepEqual(
    briefs.map((brief) => brief.key).sort(),
    Object.keys(expected).sort(),
  )
  assert.equal(
    briefs.filter((brief) => brief.file.endsWith('.html')).length,
    11,
  )
  assert.equal(html.match(/data-copy="order-use-\d+"/g).length, 7)
  for (const { key, prompt } of briefs) {
    assert.ok(prompt.length <= 2000)
    assert.ok(html.includes('data-to="brief-' + key + '"'))
    assert.ok(html.includes('data-copy="request-' + key + '"'))
    assert.ok(
      html.includes('<pre id="request-' + key + '">' + prompt + '</pre>'),
    )
  }
})

for (const brief of briefs) {
  test(brief.title + ' recompute original and changed result', () => {
    const { key, columns, rows, prompt, edit, change, result, changed, file } =
      brief
    for (const literal of [
      columns.join(' | '),
      ...rows.map((r) => r.join(' | ')),
      result,
      change,
      changed,
      file,
    ])
      assert.ok(prompt.includes(literal), literal)
    const revised = structuredClone(rows)
    const [id, field, value] = edit
    const col = columns.indexOf(field)
    const row = revised.find((row) => row[0] === id)
    assert.ok(col > 0 && row)
    if (key === 'spreadsheet') {
      assert.equal(change, 'Change C4 from 2 to 5.')
      assert.equal(revised.indexOf(row) + 2, 4)
      assert.equal(col, 2)
      assert.match(prompt, /COUNT\(B2:D4\)=9/)
    } else {
      assert.equal(
        change,
        'Change only ' + field + ' on ' + id + ' to ' + value + '.',
      )
    }
    row[col] = value
    assert.equal(expected[key](rows), result)
    assert.equal(expected[key](revised), changed)
    assert.notEqual(result, changed)
  })
}
