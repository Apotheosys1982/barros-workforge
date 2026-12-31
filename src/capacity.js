// Self-contained renderer shared by the article and its offline download.
export function mountCapacity(root, planned, confirmed, unit) {
  const $ = (id) => root.querySelector('[data-cap="' + id + '"]')
  const report = $('report')
  const valid = (n) => Number.isSafeInteger(n) && n >= 0 && n <= 100000000
  function read() {
    const pair = ['planned', 'confirmed'].map((k) =>
      /^\d+$/.test($(k).value) ? Number($(k).value) : NaN,
    )
    return pair.every(valid) ? pair : null
  }
  function draw() {
    const pair = read()
    $('save').disabled = !pair
    if (!pair) {
      report.textContent = 'Enter two whole counts from 0 to 100,000,000.'
      return
    }
    const [p, c] = pair,
      d = p - c
    report.textContent =
      p +
      ' planned − ' +
      c +
      ' confirmed = ' +
      d +
      '. ' +
      (d > 0
        ? 'Shortfall of ' + d
        : d < 0
          ? 'Surplus of ' + -d
          : 'No difference') +
      '. Draft only · We planned for ' +
      p +
      ' ' +
      unit +
      ' and confirmed ' +
      c +
      '. Please confirm the arrangement before any changes. Nothing sent.'
  }
  function set(p, c) {
    $('planned').value = p
    $('confirmed').value = c
    draw()
  }
  set(planned, confirmed)
  for (const k of ['planned', 'confirmed'])
    $(k).oninput = () => {
      $('status').textContent = ''
      draw()
    }
  $('save').onclick = () => {
    const pair = read()
    if (!pair) return
    const link = document.createElement('a')
    link.href = URL.createObjectURL(
      new Blob(
        [
          JSON.stringify({
            schema: 'capacity/1',
            unit,
            planned: pair[0],
            confirmed: pair[1],
          }),
        ],
        { type: 'application/json' },
      ),
    )
    link.download = 'capacity.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 5000)
    $('status').textContent =
      'Saved. Open the same page and choose Reopen JSON to restore these counts.'
  }
  $('load').onchange = async (e) => {
    const f = e.target.files[0]
    e.target.value = ''
    if (!f) return
    try {
      if (f.size > 2048) throw Error()
      const x = JSON.parse(await f.text())
      if (
        Object.keys(x).sort().join(',') !== 'confirmed,planned,schema,unit' ||
        x.schema !== 'capacity/1' ||
        x.unit !== unit ||
        !valid(x.planned) ||
        !valid(x.confirmed)
      )
        throw Error()
      set(x.planned, x.confirmed)
      $('status').textContent = 'Restored both counts.'
    } catch {
      $('status').textContent = 'Invalid capacity file. Kept current counts.'
    }
  }
}
export const controls =
  '<section id="capacity"><h3>Capacity · fictional</h3><p data-cap="report" role="status"></p><label>Planned<input data-cap="planned" inputmode="numeric"></label><label>Confirmed<input data-cap="confirmed" inputmode="numeric"></label><button type="button" data-cap="save">Export JSON</button><label>Reopen JSON<input type="file" accept=".json" data-cap="load"></label><p data-cap="status" role="status"></p></section>'
export function capacity({ planned, observed, unit = 'units' }) {
  if (
    ![planned, observed].every(
      (n) => Number.isSafeInteger(n) && n >= 0 && n <= 100000000,
    ) ||
    !/^[a-z]{1,36}$/i.test(unit)
  )
    throw Error('Invalid capacity input.')
  const gap = planned - observed,
    revised = observed >= 100000000 ? observed - 1 : observed + 1
  const prompt =
    'Build a self-contained HTML capacity dashboard for a fictional library event. Use ' +
    planned +
    ' ' +
    unit +
    ' planned and ' +
    observed +
    ' confirmed. Show planned minus confirmed. Label negative differences as surplus. Include an unsent review note, editable whole counts, versioned JSON export and validated restore. Keep existing values on malformed import. Return the whole file with no external requests or actions.'
  const change =
    'Keep the planned count fixed and change confirmed to ' +
    revised +
    '. Preserve the original file and return the complete updated HTML.'
  const text =
    planned +
    ' − ' +
    observed +
    ' = ' +
    gap +
    '. ' +
    (gap >= 0 ? 'Shortfall · ' + gap : 'Surplus · ' + -gap) +
    ' ' +
    unit +
    '. Draft only · We planned for ' +
    planned +
    ' ' +
    unit +
    ' and confirmed ' +
    observed +
    '. Please confirm the arrangement. Nothing sent.\n\n' +
    prompt +
    '\n\n' +
    change +
    ' Revised difference · ' +
    (planned - revised) +
    '.\n\nSave capacity.html and open it in a browser. Choose Export JSON. After reopening the HTML, choose Reopen JSON and select capacity.json.'
  const body =
    '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Event capacity</title><style>body{max-width:40rem;margin:4vw auto;font:18px/1.6 system-ui;padding:1rem;background:#f7f7f1;color:#13392b}input,button{font:inherit;display:block;padding:.6rem;margin-bottom:1rem;max-width:90%}button{background:#124931;color:white;border-radius:10px}p{padding:1rem;background:white}</style><h1>Event capacity</h1>' +
    controls +
    '<script>(' +
    mountCapacity.toString() +
    ')(document,' +
    planned +
    ',' +
    observed +
    ',"' +
    unit +
    '")</script></html>'
  return { text, body, name: 'capacity.html', prompt, change }
}
