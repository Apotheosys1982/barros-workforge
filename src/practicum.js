import { parse } from 'yaml'
import { graph } from './course.js'
import { esc } from './board.js'
import { digest } from './review.js'
const labs = {
  'WF-M12': [
    'route: "007"\nretries: 0\nsend: false',
    'Parse YAML. Require a three-digit text route, a nonnegative integer retry count and literal false. Reject missing or extra fields.',
    'Here false is a Boolean. Quoting it makes it text. Omitting send removes the explicit safeguard. Both are rejected.',
  ],
  'WF-M30': [
    '{"operation":"lookup","key":"R8","timeout":false}',
    'Build a mock lookup. Return unknown on timeout. Read an existing receipt by stable key. Deny writes.',
    'A second lookup returns the same receipt. A timeout leaves the outcome unknown. Writes are denied.',
  ],
  'WF-M23': [
    '{"Capture":[],"Count":["Capture"],"Inspect":["Capture"],"Review":["Count","Inspect"]}',
    'Build a dependency runner. Show ready groups and reject cycles. Recompute downstream steps on changes.',
    'Count and Inspect share the second wave. Making Capture depend on Review creates a cycle because Review already depends on Capture.',
  ],
  'WF-M29': [
    '{"operation":"read","receipt":"A","amount":75,"attempts":1}',
    'Allow one read of synthetic receipt A. Escalate amounts above 50. Deny every approval request.',
    '50 is allowed for reading. 51 goes to review. Approval and missing receipts both stop without writing.',
  ],
  'B11-02': [
    '{"operation":"read","record":"A","revision":3}',
    'Implement a gateway allowing only a read of A at revision 3. Reject stale requests before returning a value.',
    'Revision 2 is stale and writes are forbidden. Neither request discloses the value. This simulation has no network.',
  ],
}
export function evaluate(id, raw, previous, changed = '') {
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
    if (!x || Array.isArray(x) || typeof x !== 'object')
      throw Error('Use an object of named steps.')
    // JSON.parse would discard earlier occurrences. Check decoded key tokens before using the result.
    const keys = Array.from(raw.matchAll(/("(?:[^"\\]|\\.)*")\s*:/gu), (m) =>
      JSON.parse(m[1]),
    )
    if (keys.length !== new Set(keys).size) throw Error('Duplicate step name.')
    const names = Object.keys(x)
    if (!names.length || names.length > 32) throw Error('Use 1–32 steps.')
    for (const k of names) {
      if (
        !k.trim() ||
        k !== k.trim() ||
        k.length > 64 ||
        /[\x00-\x1f]/.test(k) ||
        !Array.isArray(x[k])
      )
        throw Error('Use a short step name and a list of prerequisites.')
      if (new Set(x[k]).size !== x[k].length)
        throw Error('Duplicate dependency in ' + k)
      for (const d of x[k])
        if (!names.includes(d))
          throw Error('Missing dependency for ' + k + ' · ' + String(d))
    }
    if (changed && !names.includes(changed))
      throw Error('Name an existing changed step.')
    const fixed =
      names.length === 4 &&
      ['Capture', 'Count', 'Inspect', 'Review'].every((n) => names.includes(n))
    const required = fixed
      ? names.map((n) =>
          ({
            Capture: [],
            Count: ['Capture'],
            Inspect: ['Capture'],
            Review: ['Count', 'Inspect'],
          })[n].map((d) => names.indexOf(d)),
        )
      : []
    const g = graph(
      names.map((k) => x[k].map((d) => names.indexOf(d))),
      names,
      required,
    )
    if (g.error) throw Error(g.error)
    const invalid = new Set()
    const layers = g.layers.map((w) =>
      w
        .map((i) => {
          const name = names[i]
          if (
            !previous ||
            name === changed ||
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
      typeof x.key !== 'string' ||
      !x.key.trim() ||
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
  if (!row) return ''
  const initial = evaluate(id, row[0])
  const build =
    'Create a single offline HTML inspector with editable sample input, reset and a plain-language result. ' +
    row[1] +
    ' Use this fictional example — ' +
    row[0] +
    '\nExpected output — ' +
    initial +
    '. ' +
    row[2] +
    ' Report malformed inputs without reusing the previous result. No connections or writes. Give the full file and opening instructions.'
  return `<section class="ai-brief"><h3>Turn this rule into a local tool</h3><p>Copy this request to a coding assistant. Compare the file it returns with the inspector here. A chat can follow a loosely formatted request. This small program needs precisely formatted data.</p><pre id="inspect-request">${esc(build)}</pre><button class="outline" data-copy="inspect-request">Copy build prompt</button><p>${esc(row[2])}</p>${id === 'WF-M23' ? '<p>Each key is a task. Its list names the results needed first. The original four-step plan enforces both checks. For your own plan change all names. Run once, then name one changed step below and run again. This computes a replay plan without launching agents.</p><label>Changed step (optional)<input id="changed-step" maxlength="64"></label><button class="outline" type="button" id="save-plan">Save valid graph</button><label>Restore graph<input id="open-plan" type="file" accept=".json"></label>' : ''}
 ${id === 'WF-M30' ? '<p>The local adapter takes exactly three fields. Operation is the literal lookup, key is a nonempty string and timeout is Boolean. Send the displayed JSON to Inspect input. The adapter returns a status string. R8 identifies receipt 17. An unfamiliar key returns unknown. To connect another local page, ask a coding assistant to validate this object at the button handler, call a read-only local function and display its text result. Require it to discard late replies for retired keys. A real API or MCP connection would separately need authorized transport and a registered tool.</p>' : ''}
 <label>Synthetic input<textarea maxlength="1800" rows="5" id="lab-input">${esc(row[0])}</textarea></label><button type="button" id="lab-go" class="outline">Inspect input</button> <button type="button" id="lab-reset" class="outline">Reset input</button><p role="status" id="lab-result">${esc(initial)}</p><p>For a second version, ask for a side-by-side view of the original and edited result. Enter a malformed example and confirm that only the edited side reports an error.</p></section>`
}
export function bindLab(root, id) {
  const input = root.querySelector('#lab-input')
  if (!input) return
  const out = root.querySelector('#lab-result')
  let previous
  const changed = root.querySelector('#changed-step')
  if (changed) {
    root.querySelector('#save-plan').onclick = async () => {
      try {
        const raw = input.value
        evaluate(id, raw)
        const body = JSON.stringify({ schema: 'graph/1', raw })
        const link = document.createElement('a')
        link.href = URL.createObjectURL(
          new Blob([JSON.stringify({ body, sha256: await digest(body) })], {
            type: 'application/json',
          }),
        )
        link.download = 'plan.json'
        link.click()
        setTimeout(() => URL.revokeObjectURL(link.href), 15000)
        out.textContent =
          'Saved plan. Restore it in a fresh session and compare the waves.'
      } catch (e) {
        out.textContent = 'Not saved · ' + e.message
      }
    }
    root.querySelector('#open-plan').onchange = async ({ target }) => {
      const f = target.files[0]
      target.value = ''
      if (!f) return
      try {
        if (f.size > 32000) throw Error()
        const { body, sha256 } = JSON.parse(await f.text())
        if (typeof body !== 'string' || (await digest(body)) !== sha256)
          throw Error()
        const { schema, raw } = JSON.parse(body)
        if (schema !== 'graph/1' || typeof raw !== 'string') throw Error()
        const result = evaluate(id, raw)
        previous = JSON.parse(raw)
        changed.value = ''
        input.value = raw
        out.textContent = 'Restored · ' + result
      } catch {
        out.textContent = 'Invalid backup. Kept current input.'
      }
    }
  }
  root.querySelector('#lab-reset').onclick = () => {
    if (changed) changed.value = ''
    input.value = labs[id][0]
    out.textContent = evaluate(id, input.value)
    previous = undefined
  }
  input.oninput = () => {
    out.textContent = 'Edited input · inspect to update the result.'
  }
  root.querySelector('#lab-go').onclick = () => {
    try {
      out.textContent = evaluate(id, input.value, previous, changed?.value)
      if (id === 'WF-M23') previous = JSON.parse(input.value)
    } catch (e) {
      previous = undefined
      out.textContent = 'Stopped · ' + e.message
    }
  }
}
