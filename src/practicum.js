import { parse } from 'yaml'
import { graph } from './course.js'
import { esc } from './board.js'
const names = ['Capture', 'Count', 'Inspect', 'Review']
const labs = {
  'WF-M12': [
    'route: "007"\nretries: 0\nsend: false',
    'Parse YAML. Require a three-digit text route, a nonnegative integer retry count and literal false. Reject missing or extra fields.',
    'Quote false, then remove send. Both must fail. Restore the Boolean to pass.',
  ],
  'WF-M30': [
    '{"operation":"lookup","key":"R8","timeout":true}',
    'Build a mock lookup. Return unknown on timeout. Read an existing receipt by stable key. Deny writes.',
    'Change timeout to false. Repeat twice for one receipt, then request write. No live API or MCP connection is used.',
  ],
  'WF-M23': [
    '{"Capture":[],"Count":["Capture"],"Inspect":["Capture"],"Review":["Count","Inspect"]}',
    'Build a dependency runner. Show ready groups and reject cycles. Recompute downstream steps on changes.',
    'Run once. Make Capture depend on Review. Remove that edge and run again. Count and Inspect must share the second wave.',
  ],
  'WF-M29': [
    '{"operation":"read","receipt":"A","amount":75,"attempts":1}',
    'Allow one read of synthetic receipt A. Escalate amounts above 50. Deny every approval request.',
    'Compare 50 and 51, try approve at 10 and then remove receipt. Expect a safe stop instead of a write.',
  ],
  'B11-02': [
    '{"operation":"read","record":"A","revision":3}',
    'Implement a gateway allowing only a read of A at revision 3. Reject stale requests before returning a value.',
    'Try revision 2 and then write. Neither request should disclose the value. This simulation has no network.',
  ],
}
export function evaluate(id, raw, previous) {
  if (raw.length > 1800) throw Error('Shorten the example.')
  const x =
    id === 'WF-M12'
      ? parse(raw, { maxAliasCount: 0, schema: 'core' })
      : JSON.parse(raw)
  const exact = (keys) =>
    x &&
    typeof x === 'object' &&
    !Array.isArray(x) &&
    JSON.stringify(Object.keys(x).sort()) ===
      JSON.stringify(keys.split(' ').sort())
  if (id === 'WF-M12') {
    if (
      !exact('route retries send') ||
      typeof x.route !== 'string' ||
      !/^\d{3}$/.test(x.route) ||
      !Number.isSafeInteger(x.retries) ||
      x.retries < 0 ||
      x.send !== false
    )
      throw Error(
        'Require route as three text digits, integer retries ≥ 0 and Boolean send set to false.',
      )
    return 'Validated · ' + JSON.stringify(x)
  }
  if (id === 'WF-M23') {
    if (
      !exact(names.join(' ')) ||
      !names.every(
        (k) =>
          Array.isArray(x[k]) &&
          x[k].every((v) => names.includes(v)) &&
          new Set(x[k]).size === x[k].length,
      )
    )
      throw Error('List each step once with named dependencies.')
    const g = graph(
      names.map((k) => x[k].map((v) => names.indexOf(v))),
      names,
      [[], [0], [0], [1, 2]],
    )
    if (g.error) throw Error(g.error)
    const invalid = new Set()
    const layers = g.layers.map((w) =>
      w
        .map((i) => {
          const name = names[i]
          if (
            !previous ||
            JSON.stringify(previous[name]) !== JSON.stringify(x[name]) ||
            x[name].some((k) => invalid.has(k))
          )
            invalid.add(name)
          return name
        })
        .join(' + '),
    )
    return (
      layers.join(' → ') +
      ' · Steps to replay · ' +
      ([...invalid].join(', ') || 'none')
    )
  }
  if (id === 'WF-M30') {
    if (
      !exact('operation key timeout') ||
      x.operation !== 'lookup' ||
      typeof x.timeout !== 'boolean'
    )
      throw Error('Denied · read-only lookup with Boolean timeout required.')
    return x.timeout
      ? 'Timeout · unknown. Check the same key.'
      : x.key === 'R8'
        ? 'R8 · receipt 17 · one record · no new action'
        : 'Unknown key · escalate'
  }
  if (id === 'B11-02') {
    if (
      !exact('operation record revision') ||
      x.operation !== 'read' ||
      x.record !== 'A' ||
      x.revision !== 3
    )
      throw Error('Denied · check scope and revision.')
    return 'A · revision 3 · status pending'
  }
  if (
    id !== 'WF-M29' ||
    !exact('operation receipt amount attempts') ||
    x.operation !== 'read' ||
    x.receipt !== 'A' ||
    x.attempts !== 1 ||
    !Number.isFinite(x.amount) ||
    x.amount < 0
  )
    throw Error(
      'Denied · one read of receipt A with a nonnegative amount only.',
    )
  return x.amount > 50
    ? 'Escalate · above limit · zero writes'
    : 'Read complete · zero writes'
}
export function lab(id) {
  const row = labs[id]
  return row
    ? `<section class="ai-brief"><h3>Build a local check</h3><p>Ask your coding assistant to create this check with an editable input and a result. Keep all data local.</p><pre>${esc(row[1])}</pre><p>${esc(row[2])}</p><label>Synthetic input<textarea maxlength="1800" rows="5" id="lab-input">${esc(row[0])}</textarea></label><button type="button" id="lab-go" class="outline">Run reference check</button> <button type="button" id="lab-reset" class="outline">Reset input</button><p role="status" id="lab-result"></p></section>`
    : ''
}
export function bindLab(root, id) {
  const input = root.querySelector('#lab-input')
  if (!input) return
  const out = root.querySelector('#lab-result')
  let previous
  root.querySelector('#lab-reset').onclick = () => {
    input.value = labs[id][0]
    out.textContent = 'Input restored. Run again.'
    previous = undefined
  }
  root.querySelector('#lab-go').onclick = () => {
    try {
      out.textContent = evaluate(id, input.value, previous)
      if (id === 'WF-M23') previous = JSON.parse(input.value)
    } catch (e) {
      previous = undefined
      out.textContent = 'Stopped · ' + e.message
    }
  }
}
