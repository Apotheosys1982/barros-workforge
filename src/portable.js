// This self-contained entry point also runs in the exported offline file.
// The file contains fixed project code only. Imported records never become HTML.
export function mount(
  root,
  kind,
  chapter,
  revised = true,
  startCount = 2,
  increment = 1,
) {
  const counter = kind === 'counter',
    order = kind === 'orders',
    sales = kind === 'sales',
    queue = kind === 'queue'
  const columns = {
    counter: ['Packed'],
    orders: ['Item', 'Ordered', 'Billed', 'Unit USD'],
    sales: ['Deal', 'Stage'],
    queue: ['Ticket', 'State', 'Minutes'],
    cash: ['Entry', 'Direction', 'USD'],
  }[kind]
  const initial = {
    counter: [[String(startCount)]],
    orders: [
      ['A', '10', '100', '25'],
      ['B', '5', '5', '10'],
      ['C', '4', '4', '15'],
    ],
    sales: [
      ['A', 'won'],
      ['B', 'lost'],
      ['C', 'open'],
    ],
    queue: [
      ['A', 'open', '20'],
      ['B', 'open', '40'],
      ['C', 'closed', '90'],
    ],
    cash: [
      ['A', 'income', '80'],
      ['B', 'income', '35'],
      ['C', 'expense', '90'],
    ],
  }[kind]
  const choices = sales
    ? ['won', 'lost', 'open']
    : queue
      ? ['open', 'closed']
      : kind === 'cash'
        ? revised
          ? ['income', 'expense', 'pending']
          : ['income', 'expense']
        : null
  const $ = (q) => root.querySelector(q)
  let previous = null

  let rows = structuredClone(initial),
    history = [],
    generation = 0
  const money = (n) =>
    (n < 0 ? '−' : n > 0 ? '+' : '') +
    '$' +
    (Math.abs(n) / 100).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  const cents = (x) =>
    Number(x.split('.')[0]) * 100 +
    Number((x.split('.')[1] || '').padEnd(2, '0'))
  const signed = (r) => (+r[2] - r[1]) * cents(r[3])
  const assert = (
    ok,
    message = 'Invalid backup. Check the file type and file version.',
  ) => {
    if (!ok) throw Error(message)
  }
  function validate(data) {
    assert(
      data &&
        Object.keys(data).sort().join() ===
          (queue
            ? 'history,inclusive,kind,rows,version'
            : 'history,kind,rows,version') &&
        (!queue || typeof data.inclusive === 'boolean') &&
        data.version === 1 &&
        data.kind === kind &&
        Array.isArray(data.rows) &&
        data.rows.length === initial.length,
    )
    const used = new Set()
    for (const row of data.rows) {
      assert(
        Array.isArray(row) &&
          row.length === columns.length &&
          row.every((v) => typeof v === 'string'),
      )
      row.forEach((x, j) => {
        if (!j && !counter) {
          assert(
            /^[A-Za-z0-9_-]{1,16}$/.test(x),
            'Use a short item ID with letters, numbers or a dash.',
          )
          assert(
            !used.has(x.toUpperCase()),
            'Duplicate ID. Each row needs a different ID.',
          )
          used.add(x.toUpperCase())
        } else if (j === 1 && choices) assert(choices.includes(x))
        else {
          const price = columns[j].includes('USD')
          assert(
            (price ? /^\d{1,6}(\.\d{1,2})?$/ : /^\d{1,6}$/).test(x) &&
              Number(x) <= 100000,
            columns[j] +
              ' needs a value from 0 to 100000' +
              (price
                ? ' with at most two decimal places.'
                : ' in whole units.'),
          )
        }
      })
    }
    assert(
      Array.isArray(data.history) && data.history.length <= (order ? 500 : 0),
    )
    for (const h of data.history)
      assert(
        Array.isArray(h) &&
          h.length === 3 &&
          typeof h[0] === 'string' &&
          /^[A-Za-z0-9_-]{1,16}$/.test(h[0]) &&
          typeof h[1] === 'string' &&
          new Date(h[1]).toISOString() === h[1] &&
          typeof h[2] === 'boolean' &&
          (!h[2] || data.rows.some((r) => r[0] === h[0] && r[2] - r[1] !== 0)),
      )
  }
  const snapshot = () => ({
    kind,
    version: 1,
    rows,
    history,
    ...(queue ? { inclusive: $('[data-equality]').checked } : {}),
  })
  if (order) root.dataset.artifact = 'orders'
  root.innerHTML =
    '<p>Authored example · ' +
    (revised ? 'Revised' : 'Original') +
    ' reference. Compare with your coding agent’s file. Save a backup before reloading. No external actions.</p>' +
    (order ? '<b>Order totals and signed impact · USD</b>' : '') +
    '<div class="tool-result" role="status"></div><div class="tool-rows"></div><div class="tool-bar">' +
    (queue
      ? '<label><input type="checkbox" data-equality> Include 30</label>'
      : '') +
    (revised && order
      ? '<button data-tool="offset">Load offsetting amounts</button>'
      : '') +
    (revised && chapter === 'B03-01'
      ? '<button data-tool="undo" disabled>Undo last count</button>'
      : '') +
    (counter
      ? '<button data-tool="add">Add ' +
        (increment === 1 ? 'one' : increment) +
        '</button>'
      : '') +
    '<button data-tool="change">' +
    (counter
      ? chapter === 'B03-01'
        ? 'Load count 4'
        : 'Load count 5'
      : order
        ? 'Set A billed to 12'
        : sales
          ? 'Mark C won'
          : queue
            ? 'Set B to 30'
            : revised
              ? 'Mark B pending'
              : 'Set expense to 125') +
    '</button><button data-tool="reset">Restore original data</button><button data-tool="export">Save JSON backup</button><label>Restore JSON <input type="file" accept=".json"></label></div><p class="file-note" role="status"></p><div class="tool-history"></div>'
  if (queue && !revised) $('[data-equality]').parentElement.hidden = true
  const note = $('.file-note')
  const btn = (k) => $('[data-tool="' + k + '"]')
  function orderTable() {
    // Only fixed labels and indices enter markup. The inputs receive their data via .value.
    const header = [...columns, 'Difference and impact', 'Review']
      .map((label) => '<th scope="col">' + label + '</th>')
      .join('')
    const body = rows
      .map((_, i) => {
        const cells = columns
          .map((label, j) => {
            const mode = j === 0 ? 'text' : j === 3 ? 'decimal' : 'numeric'
            return (
              '<td><label><span>' +
              label +
              '</span><input data-cell="' +
              i +
              ',' +
              j +
              '" aria-label="' +
              label +
              ', row ' +
              (i + 1) +
              '" maxlength="16" inputmode="' +
              mode +
              '"></label></td>'
            )
          })
          .join('')
        return (
          '<tr>' +
          cells +
          '<td><output aria-live="off"></output></td>' +
          '<td><button data-hold="' +
          i +
          '" aria-label="Hold for review, row ' +
          (i + 1) +
          '">Hold for review</button></td></tr>'
        )
      })
      .join('')
    return (
      '<table><caption>Order details · USD</caption><thead><tr>' +
      header +
      '</tr></thead><tbody>' +
      body +
      '</tbody></table>'
    )
  }
  function draw() {
    $('.tool-rows').innerHTML = order
      ? orderTable()
      : rows
          .map(
            (row, i) =>
              '<fieldset><legend>Row ' +
              (i + 1) +
              '</legend>' +
              columns
                .map(
                  (label, j) =>
                    '<label>' +
                    label +
                    (j === 1 && choices
                      ? '<select data-cell="' +
                        i +
                        ',' +
                        j +
                        '">' +
                        choices
                          .map((x) => '<option>' + x + '</option>')
                          .join('') +
                        '</select>'
                      : '<input maxlength="16" data-cell="' +
                        i +
                        ',' +
                        j +
                        '">') +
                    '</label>',
                )
                .join('') +
              '<output></output></fieldset>',
          )
          .join('')
    root.querySelectorAll('[data-cell]').forEach((el) => {
      const [i, j] = el.dataset.cell.split(',')
      el.value = rows[i][j]
    })
    update()
  }
  function update() {
    if (btn('undo')) btn('undo').disabled = previous === null
    const status = $('.tool-result')
    btn('export').disabled = true
    if (counter) btn('add').disabled = true
    root.querySelectorAll('output').forEach((x) => (x.textContent = ''))
    root.querySelectorAll('[data-hold]').forEach((x) => (x.disabled = true))
    if (order)
      root
        .querySelectorAll('tbody tr')
        .forEach((row) => row.classList.remove('flag'))
    $('.tool-history').textContent = order
      ? 'Review history · simulation only\n' +
        history
          .map(
            ([id, at, active]) =>
              id +
              ' held · ' +
              at +
              (active ? ' · current' : ' · prior snapshot'),
          )
          .join('\n')
      : ''
    try {
      validate(snapshot())
    } catch (err) {
      status.textContent = err.message
      return
    }
    btn('export').disabled = false
    if (counter) {
      status.textContent = 'Packed · ' + Number(rows[0][0])
      btn('add').disabled = +rows[0][0] + increment > 100000
    }
    if (order) {
      const values = rows.map(signed)
      const exceptions = rows.filter((r) => r[2] - r[1] !== 0).length
      const net = money(values.reduce((x, y) => x + y, 0))
      const gross = money(values.reduce((x, y) => x + Math.abs(y), 0)).replace(
        '+',
        '',
      )
      // Counts come from quantities. An exception with a zero price is still an exception.
      status.innerHTML =
        '<span>' +
        rows.length +
        ' rows</span> · <span>' +
        exceptions +
        ' flagged</span> · <strong>' +
        net +
        '</strong>' +
        (revised ? ' · <span>Gross ' + gross + '</span>' : '') +
        ' · <span>' +
        (rows.length - exceptions) +
        ' matched</span>'

      rows.forEach((r, i) => {
        const diff = r[2] - r[1],
          held = history.some((h) => h[2] && h[0] === r[0])
        const box = root.querySelectorAll('tbody tr')[i]
        box.querySelector('output').textContent =
          (diff > 0 ? '+' : '') +
          diff +
          (Math.abs(diff) === 1 ? ' unit · ' : ' units · ') +
          money(values[i]) +
          '\n' +
          (held ? 'Held for review' : diff ? 'Needs review' : 'Matched')
        box.classList.toggle('flag', !!diff)
        box.querySelector('button').disabled =
          !diff || held || history.length >= 500
      })
    }
    if (sales) {
      const [won, lost, open] = choices.map(
        (c) => rows.filter((r) => r[1] === c).length,
      )
      status.textContent =
        'Won ' +
        won +
        ' · Lost ' +
        lost +
        ' · Open ' +
        open +
        ' · Win rate ' +
        (won + lost ? ((100 * won) / (won + lost)).toFixed(2) + '%' : 'Unknown')
    }
    if (sales && revised)
      status.textContent +=
        ' · All deals ' +
        (
          (100 * rows.filter((r) => r[1] === 'won').length) /
          rows.length
        ).toFixed(2) +
        '%'
    if (queue) {
      const inclusive = $('[data-equality]').checked
      const live = rows.filter((r) => r[1] === 'open')
      status.textContent =
        'Mean open wait ' +
        (live.length
          ? Number(
              (
                live.reduce((sum, r) => sum + Number(r[2]), 0) / live.length
              ).toFixed(2),
            ) + ' min'
          : 'Unknown') +
        (inclusive ? ' · At least 30 min · ' : ' · Over 30 min · ') +
        (live
          .filter((r) => (inclusive ? +r[2] >= 30 : +r[2] > 30))
          .map((r) => r[0])
          .join(', ') || 'None')
    }
    if (queue && revised)
      status.textContent +=
        ' · At boundary ' +
        rows.filter((r) => r[1] === 'open' && Number(r[2]) === 30).length
    if (kind === 'cash') {
      const [a, b, pending] = choices.map((c) =>
        rows.filter((r) => r[1] === c).reduce((sum, r) => sum + cents(r[2]), 0),
      )
      status.textContent =
        'Income ' +
        money(a) +
        ' · Spending ' +
        money(-b) +
        ' · Balance ' +
        money(a - b) +
        (revised ? ' · Forecast ' + money(a - b + pending) : '')
    }
  }
  function retire() {
    generation++
    history.forEach((h) => (h[2] = false))
    note.textContent = ''
  }
  root.oninput = (ev) => {
    if (ev.target.hasAttribute('data-equality')) {
      retire()
      update()
      return
    }
    if (!ev.target.dataset.cell) return
    const [i, j] = ev.target.dataset.cell.split(',')
    retire()
    previous = null
    rows[i][j] = ev.target.value
    update()
  }
  root.onclick = (ev) => {
    const { hold, tool } = ev.target.dataset
    if (hold !== undefined) {
      generation++
      history.push([rows[hold][0], new Date().toISOString(), true])
      update()
      return
    }
    if (!tool) return
    if (tool === 'export' || tool === 'bad') {
      validate(snapshot())
      const a = document.createElement('a')
      a.href = URL.createObjectURL(
        new Blob(
          [
            JSON.stringify(
              tool === 'bad' ? { ...snapshot(), version: 0 } : snapshot(),
            ),
          ],
          { type: 'application/json' },
        ),
      )
      a.download = kind + (tool === 'bad' ? '-invalid.json' : '-backup.json')
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 5000)
      return
    }
    if (tool === 'undo' && previous !== null) {
      rows[0][0] = previous
      previous = null
      retire()
      draw()
      return
    }
    previous = tool === 'add' ? rows[0][0] : null
    if (tool === 'offset') {
      rows = structuredClone(initial)
      rows[0][2] = '12'
      rows[1][2] = '0'
    }
    retire()
    if (queue) $('[data-equality]').checked = false
    if (tool === 'reset' || tool === 'original') {
      rows = structuredClone(initial)

      history = []
    }
    if (tool === 'add') rows[0][0] = String(Number(rows[0][0]) + increment)
    if (tool === 'change') {
      rows = structuredClone(initial)
      if (order) rows[0][2] = '12'
      else if (sales) rows[2][1] = 'won'
      else if (queue) rows[1][2] = '30'
      else if (counter) {
        rows[0][0] = chapter === 'B03-01' ? '4' : '5'
      } else if (revised) rows[1][1] = 'pending'
      else rows[2][2] = '125'
    }
    draw()
  }
  root.onchange = async (ev) => {
    const f = ev.target.files?.[0]
    if (!f) return
    const token = ++generation
    ev.target.value = ''
    try {
      assert(f.size <= 64000)
      const data = JSON.parse(await f.text())
      validate(data)
      if (token !== generation) return
      if (queue) $('[data-equality]').checked = revised && data.inclusive
      previous = null
      rows = data.rows
      history = data.history
      draw()
      note.textContent = 'Restored and recalculated.'
    } catch {
      if (token !== generation) return
      note.textContent = 'Backup rejected. Your current data is unchanged.'
    }
  }
  draw()
}
