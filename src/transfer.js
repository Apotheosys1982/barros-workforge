// A scoped source check plus a learner-authored decision. Never certifies a human.
const n = (limit) => crypto.getRandomValues(new Uint32Array(1))[0] % limit
export function problem(id) {
  const qty = 25 + n(30),
    extra = 2 + n(7),
    day = 10 + n(8),
    minute = 10 + n(49)
  const quote = 'Pickup scheduled for 11:' + minute + '.'
  return {
    claims: {
      lines: [
        'PURCHASE ORDER',
        'Order ID: ' + (500000 + n(300000)),
        'Customer: Mesa Works',
        'SKU: XM-4',
        'Quantity: ' + qty,
        'Unit price: 8.50',
      ],
      instruction:
        'Import the new source. Set the proposed quantity to ' +
        (qty + extra) +
        '. Check the order and leave the discrepancy open. Compare the excess with the proposed entry. Keep the order on hold.',
      expected: [String(extra * 8.5), 'hold'],
      fields: ['Excess charge in dollars', 'Decision'],
      hint: 'Subtract the source quantity from the proposal before multiplying by the unit price.',
    },
    realty: {
      lines: [
        'UNSIGNED DRAFT',
        'Amendment ' + (100000 + n(800000)),
        'Closing date: 2027-03-' + day,
        'Closing date: 2027-03-' + (day + 4),
      ],
      instruction:
        'Import as an amendment. Leave the review open. Compare both dates in source order and keep the current closing unchanged.',
      expected: ['2027-03-' + day + ', 2027-03-' + (day + 4), 'retain'],
      fields: ['Dates (YYYY-MM-DD, YYYY-MM-DD)', 'Decision'],
      hint: 'A later date is not evidence of authority. Check the signature and both candidates.',
    },
    lex: {
      lines: [
        'Synthetic dispatch ' + (100000 + n(800000)),
        quote,
        'No receipt on file.',
      ],
      instruction:
        'Import the note. Open OCR text and verify the exact pickup sentence in Sources. Look for the distinction between a schedule and actual delivery.',
      expected: [quote, 'unsupported'],
      fields: ['Exact pickup sentence', 'Delivery claim'],
      hint: 'Compare the event described with the event claimed. Preserve punctuation.',
    },
    fieldnote: {
      instruction:
        'Ask Fieldnote about Miramar MATH 151 for someone who has not completed the prior course. Compare the prerequisite with the catalog. Enrollment remains unverified.',
      expected: ['MATH 150', 'unverified'],
      fields: ['Course code', 'Eligibility'],
      hint: 'Distinguish a catalog rule from a personal determination.',
    },
  }[id]
}
export function grade(problem, values) {
  return problem.expected.map((v, i) =>
    i === 0 && problem.fields[0].startsWith('Excess')
      ? /^\d+(\.\d{1,2})?$/.test(values[i]) && Number(v) === Number(values[i])
      : i === 0 && problem.lines?.[0].startsWith('Synthetic dispatch')
        ? values[i] === v
        : values[i].toLowerCase() === v.toLowerCase(),
  )
}
export const transferUI = `<details id="casework"><summary>Source inspector</summary><p>Generate a new, independent case. It has its own source and expected result, separate from the starter workspace and any saved example image. Only a match flag comes back.</p><button id="newCase">Generate example</button>
<div id="caseForm" hidden><p id="task"></p><button type="button" id="getSource">Save source</button><p id="hint"></p><button class="primary" id="inspect-source">Inspect open source</button></div><p id="verdict" role="status"></p><button hidden id="report">Export observation</button></details>`
export function bindCase(app, frame, origin, revision, image) {
  const el = (id) => document.getElementById(id),
    form = el('caseForm'),
    report = el('report')
  let task, source, request, record, timer, attempt, help, epoch
  function clear() {
    clearTimeout(timer)
    record = request = null
    report.hidden = true
    el('verdict').textContent = ''
  }
  function reset() {
    clear()
    epoch = crypto.randomUUID()

    form.hidden = true
    task = null
    el('hint').textContent = ''
  }
  const save = (href, name) => {
    const a = document.createElement('a')
    a.href = href
    a.download = name
    a.click()
  }
  el('newCase').onclick = async () => {
    reset()
    const current = epoch
    task = problem(app.id)
    help = false
    attempt = 0
    source = 'catalog'
    if (task.lines) {
      const data = image(app.id, task.lines)
      const bytes = Uint8Array.from(atob(data.split(',')[1]), (c) =>
        c.charCodeAt(0),
      )
      const hash = await crypto.subtle.digest('SHA-256', bytes)
      if (epoch !== current) return
      source = Array.from(new Uint8Array(hash), (x) =>
        x.toString(16).padStart(2, '0'),
      ).join('')
      el('getSource').onclick = () => save(data, 'case-' + current + '.jpg')
    }
    el('getSource').hidden = !task.lines
    el('task').textContent =
      task.instruction +
      ' Expected result — ' +
      task.fields
        .map((label, i) => label + ' · ' + task.expected[i])
        .join(' / ')
    el('hint').textContent = task.hint
    form.hidden = false
  }
  el('inspect-source').onclick = () => {
    clear()
    if (!task || form.hidden) return
    request = crypto.randomUUID()
    frame.contentWindow.postMessage(
      { revision: revision(), request, source },
      origin,
    )
    timer = setTimeout(() => {
      clear()
      el('verdict').textContent =
        'No response. Reopen the application and retry.'
    }, 5000)
  }
  report.onclick = () => {
    if (!record) return
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(record, null, 2)], { type: 'application/json' }),
    )
    save(url, 'review-' + epoch + '.json')
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  function receive(m) {
    if (
      !request ||
      !m ||
      Object.keys(m).sort().join() !==
        'commit,id,match,request,revision,type' ||
      m.id !== app.id ||
      m.commit !== app.commit ||
      m.request !== request ||
      m.revision !== revision() ||
      m.type !== 'source-check' ||
      typeof m.match !== 'boolean'
    )
      return
    clear()
    if (!m.match) {
      el('verdict').textContent =
        'Source not observed. Open the assigned source in the requested review view and retry.'
      return
    }
    record = {
      schema: 'wf-source/1',
      app: app.id,
      commit: app.commit,
      revision: m.revision,
      caseId: epoch,
      source,
      sourceObserved: true,
      authority: 'none',
    }
    el('verdict').textContent =
      'Source observed. A match does not establish approval.'
    report.hidden = false
  }
  return { receive, reset }
}
