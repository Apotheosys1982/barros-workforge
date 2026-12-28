import { analyze } from './dashboard.js'
export const esc = (x) =>
  String(x ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';')
export function inspect(config, rows) {
  const { kind, threshold } = config
  if (!Array.isArray(rows) || rows.length > 26)
    throw Error('Use up to 26 rows with unique IDs A–Z.')
  const mapped = rows.map((line, i) => {
    const fail = () => {
      throw Error(
        'Row ' +
          (i + 1) +
          ' needs ' +
          config.columns.join(', ') +
          '. Use nonnegative whole numbers, A–Z IDs and exact status spelling.',
      )
    }
    if (!Array.isArray(line) || line.length !== config.columns.length) fail()
    const [id, owner, item, a, b, c, d, e] = line
    if (
      ![id, owner, item, a].every(
        (v) => typeof v === 'string' && v.trim() && v.length <= 64,
      ) ||
      !/^[A-Z]$/.test(id)
    )
      fail()
    if (
      !line
        .slice(4)
        .every(
          (v, j) =>
            (Number.isSafeInteger(v) && v >= 0 && v <= 1000000) ||
            (kind === 'transactions' && j >= 2 && v === null),
        )
    )
      fail()
    const r = { id, item, owner, day: '28' }
    if (kind === 'operations') return { ...r, status: a, value: b }
    if (kind === 'crm')
      return { ...r, contact: item, status: a, idle: b, due: c, value: d }
    return { ...r, source: a, value: b, cents: c, qty: d, price: e }
  })
  return analyze({ kind }, mapped, { late: threshold, stale: threshold })
}
export function report(config, rows, owner = '') {
  const { kind, formula } = config
  const a = inspect(config, rows).filter((r) => !owner || owner === r.owner)
  const sum = (list, fn) => list.reduce((n, x) => n + fn(x), 0)
  let base, top, caption, group
  if (kind === 'operations') {
    base = a.filter((r) => formula === 'wrong' || r.status === 'Open')
    top = sum(base, (r) => r.value)
    caption = top + ' minutes ÷ ' + base.length + ' orders'
    group = (r) => r.owner
  } else if (kind === 'crm') {
    base = a.filter(
      (r) => formula === 'wrong' || ['Won', 'Lost'].includes(r.status),
    )
    top = a.filter((r) => r.status === 'Won').length * 100
    caption = top / 100 + ' won ÷ ' + base.length + ' opportunities × 100'
    group = (r) => r.status
  } else {
    base = a.filter((r) => !r.issues.includes('Missing'))
    top =
      sum(base, (r) => {
        const delta = r.qty * r.price - r.value * r.cents
        return formula === 'wrong' ? delta : Math.abs(delta)
      }) / 100
    caption =
      base.length +
      ' comparable · ' +
      (a.length - base.length) +
      ' incomplete · ' +
      (formula === 'wrong' ? 'signed' : 'absolute') +
      ' deltas'
    group = (r) => (r.issues.includes('Missing') ? 'Hold' : r.status)
  }
  const flagged = a.filter((r) =>
    kind === 'crm' ? r.issues.includes('Stale') : r.issues.length,
  )
  const grouped = kind === 'operations' ? base : a
  const bars = Array.from(new Set(grouped.map(group)), (label) => [
    label,
    grouped.filter((r) => group(r) === label).length,
  ])
  return {
    a,
    caption,
    bars,
    ids: flagged.map((r) => r.id).join(''),
    result: base.length
      ? +(kind === 'transactions' ? top : top / base.length).toFixed(2)
      : null,
  }
}
export function mountBoard(root, c) {
  let rows = c.rows,
    owner = '',
    only = false,
    q = '',
    events = []
  const money = (n) => (n === null ? 'unknown' : '$' + (n / 100).toFixed(2))
  const tx = c.kind === 'transactions',
    sales = c.kind === 'crm'
  root.innerHTML = `<div class="sheetApp"><small>${esc(c.audience)} · Synthetic · 28 Dec 2026</small><h2>${esc(c.title)}</h2><p>${esc(c.goal)}</p>
 <div class="boardtools"><label>Team<select name="team"></select></label><label>Find a record<input name="lookup" type="search"></label><button type="button" data-board="queue" aria-pressed="false">Priority only</button></div>
 <section class="readout"  aria-live="polite"></section>
 <details><summary>Change a record</summary>
 <p>Choose a row, change a value and predict the new result. Apply the change to clear filters and simulated routes. Use the JSON editor below for bulk changes.</p>
 <label>Record<select name="change"></select></label><div class="boardtools" data-cells></div>
 <button data-board="rowedit">Apply row</button><p role="status" data-row-message></p></details>
 <details><summary>Edit the working data</summary><p>One JSON array per record inside the outer array. Use synthetic values only. Columns in order</p><code>${esc(c.columns.join(' · '))}</code>
 <p>${tx ? 'Use cents and null for missing entries. Match A to PO-1, B to PO-2 and so on.' : sales ? 'Stages are New, Proposal, Won and Lost. Due dates are December days 1–31.' : 'Use Open or Closed. Minutes must be whole numbers.'} Changes reset review history and filters.</p><label>Working records<textarea rows="9"></textarea></label><button data-board="apply">Validate and apply</button> <button data-board="restore">Restore sample</button></details></div>`
  const $ = (s) => root.querySelector(s)
  function draw() {
    const out = $('.readout')
    try {
      const { a, result, ids, caption, bars } = report(c, rows, owner)
      const score = (r) =>
        tx
          ? r.issues.includes('Missing')
            ? Infinity
            : Math.abs(r.qty * r.price - r.value * r.cents)
          : sales
            ? r.idle
            : r.value
      if (c.rank)
        a.sort(
          (x, y) =>
            Number(ids.includes(y.id)) - Number(ids.includes(x.id)) ||
            score(y) - score(x) ||
            x.id.localeCompare(y.id),
        )
      const visible = a.filter(
        (r) =>
          (!only || ids.includes(r.id)) &&
          [r.id, r.item, r.owner, r.source, r.status]
            .join(' ')
            .toLowerCase()
            .includes(q),
      )
      out.innerHTML = `<div class="brnums"><div>${esc(c.metric)}<b>${result ?? '—'} ${esc(c.unit)}</b></div><div>${tx ? 'To review' : sales ? 'Stale' : 'Late'}<b>${ids.length}</b></div><div>Records<b>${a.length}</b></div></div>
 <p>${esc(c.formulaLabel)} · ${caption}. ${tx ? 'Compare each field.' : sales ? 'Stale after ' + c.threshold + ' idle days.' : 'Late after ' + c.threshold + ' minutes.'}</p>
 <b>${tx ? 'Lines by disposition' : sales ? 'Opportunities by stage' : c.formula === 'wrong' ? 'All orders by team' : 'Open workload by team'}</b>
 <div class="brbars">${bars.map(([label, n]) => `<div>${esc(label)}<svg aria-hidden="true" viewBox="0 0 100 6" preserveAspectRatio="none"><rect width="${(100 * n) / a.length}" height="6" fill="currentColor"/></svg>${n}</div>`).join('')}</div>
 <p>${c.rank ? 'Priority first, then ' + (tx ? 'missing evidence and largest differences' : sales ? 'longest inactivity' : 'longest waits') + '.' : 'Source order.'} Team totals above. Search and priority narrow the list below.</p>
 ${visible.length ? visible.map((r) => `<article><div><strong>${r.id} · ${esc(r.item)}</strong> · ${esc(r.owner)}<br>${tx ? `${esc(r.source)} · ${r.value} × ${money(r.cents)} → ${r.qty ?? '?'} × ${money(r.price)}<br>Change · ${r.issues.includes('Missing') ? 'pending' : money(r.qty * r.price - r.value * r.cents)}` : sales ? `${r.status} · $${r.value} · ${r.idle} days idle · ${['New', 'Proposal'].includes(r.status) ? 'due Dec ' + r.due : 'closed'}` : `${r.status} · ${r.value} minutes`}</div><div><b>${r.issues.join(' · ') || 'Clear'}</b>${tx && r.issues.length ? `<br><button data-board="${r.id}">${events.includes(r.id) ? 'Undo routing' : 'Route for review'}</button>` : ''}</div></article>`).join('') : 'No records match. Clear the search or change the team.'}
 ${tx ? 'Simulated routes · ' + (events.join(', ') || 'none') : ''}`
    } catch (e) {
      out.textContent = 'Totals withheld. ' + e.message
    }
  }
  function cells() {
    const row = rows?.[+$('[name=change]').value]
    $('[data-cells]').innerHTML = row
      ? row
          .map((v, i) =>
            i === 0
              ? ''
              : `<label>${esc(c.columns[i])}<input data-cell="${i}" maxlength="64" value="${esc(v)}"></label>`,
          )
          .join('')
      : 'No editable records.'
    $('[data-row-message]').textContent = ''
  }
  $('[name=change]').onchange = cells
  function reset(next) {
    owner = q = ''
    only = false
    events = []
    rows = next
    $('[name=lookup]').value = ''
    $('[name=change]').innerHTML = rows
      .map((r, i) => `<option value="${i}">${r[0]} · ${esc(r[2])}</option>`)
      .join('')
    cells()
    $('[data-board=queue]').setAttribute('aria-pressed', 'false')
    $('[name=team]').innerHTML =
      '<option value="">All teams</option>' +
      Array.from(
        new Set(inspect(c, rows).map((r) => r.owner)),
        (x) => `<option value="${esc(x)}">${esc(x)}</option>`,
      ).join('')
    $('textarea').value =
      '[\n' + rows.map((r) => JSON.stringify(r)).join(',\n') + '\n]'
    draw()
  }
  $('[name=team]').onchange = (e) => {
    owner = e.target.value
    draw()
  }
  $('[name=lookup]').oninput = (e) => {
    q = e.target.value.toLowerCase()
    draw()
  }
  root.onclick = (e) => {
    const k = e.target.dataset.board
    if (!k) return
    if (k === 'restore') return reset(c.rows)
    if (k === 'rowedit') {
      const msg = $('[data-row-message]')
      if (!rows?.length) {
        msg.textContent = 'Restore or apply a valid data set first.'
        return
      }
      try {
        if (!applied())
          throw Error(
            'Apply or restore the JSON edits before changing one row.',
          )
        const next = structuredClone(rows),
          index = +$('[name=change]').value
        for (const input of root.querySelectorAll('[data-cell]')) {
          const i = +input.dataset.cell,
            v = input.value.trim()
          next[index][i] =
            i < 4
              ? v
              : !v && tx && i >= 6
                ? null
                : /^\d+$/.test(v)
                  ? Number(v)
                  : NaN
        }
        inspect(c, next)
        reset(next)
        $('[name=change]').value = String(index)
        cells()
        msg.textContent =
          'Row ' + next[index][0] + ' applied. Totals recalculated.'
      } catch (err) {
        msg.textContent =
          'Change rejected. Previous values retained. ' + err.message
      }
      return
    }
    if (k === 'apply') {
      try {
        if ($('textarea').value.length > 32000)
          throw Error('Keep edits below 32,000 characters.')
        const next = JSON.parse($('textarea').value)
        inspect(c, next)
        return reset(next)
      } catch (err) {
        $('.readout').textContent =
          'Totals withheld. ' +
          (err instanceof SyntaxError
            ? 'Check array brackets, commas and quotation marks.'
            : err.message)
        rows = null
        return
      }
    }
    if (rows === null) return
    if (k === 'queue') {
      only = !only
      e.target.setAttribute('aria-pressed', String(only))
    } else
      events = events.includes(k)
        ? events.filter((x) => x !== k)
        : [...events, k]
    draw()
  }
  reset(rows)
  function applied() {
    return JSON.stringify(rows) ===
      (() => {
        try {
          return JSON.stringify(JSON.parse($('textarea').value))
        } catch {
          return ''
        }
      })()
      ? rows
      : null
  }
  return applied
}
