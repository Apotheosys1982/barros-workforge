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
        '. Check the order and leave the discrepancy open. Report the excess in dollars and decide whether to approve or hold.',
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
        'Import as an amendment. Leave the review open. Record both dates in source order, then decide whether to replace or retain the current closing.',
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
        'Import the note. Open OCR text and verify the exact pickup sentence in Sources. Decide whether completed delivery is supported or unsupported.',
      expected: [quote, 'unsupported'],
      fields: ['Exact pickup sentence', 'Delivery claim'],
      hint: 'Compare the event described with the event claimed. Preserve punctuation.',
    },
    fieldnote: {
      instruction:
        'Ask Fieldnote about Miramar MATH 151 for someone who has not completed the prior course. Report the prerequisite code and whether enrollment is guaranteed or unverified.',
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
export const transferUI = `<details id="casework"><summary>Independent case · create a review</summary><p>Use synthetic records only. Your report stays on this device. The source check shares a match flag with WorkForge, never the document.</p><button id="newCase">Start a fresh case</button>
<form id="caseForm" hidden><p id="task"></p><button type="button" id="getSource">Save new source</button><label><span></span><input required name="finding" maxlength="100"></label><label><span></span><input required name="decision" maxlength="32"></label><label>What evidence supports this decision? What would change it?<textarea required minlength="20" maxlength="800" name="reason" rows="4"></textarea></label>
<button type="button" id="caseHint">Get a hint</button><p id="hint"></p><button class="primary">Check review</button></form><p id="verdict" role="status"></p><button hidden id="report">Export review JSON</button></details>`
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
    form.reset()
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
    el('task').textContent = task.instruction
    form
      .querySelectorAll('label span')
      .forEach((x, i) => (x.textContent = task.fields[i]))
    form.hidden = false
  }
  el('caseHint').onclick = () => {
    clear()
    help = true
    el('hint').textContent = task.hint
  }
  form.oninput = clear
  form.onsubmit = (e) => {
    e.preventDefault()
    clear()
    if (!task || form.hidden) return
    if (form.elements.reason.value.trim().length < 20) {
      el('verdict').textContent =
        'Include a rationale of at least 20 characters.'
      return
    }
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
    const [finding, decision, reason] = ['finding', 'decision', 'reason'].map(
      (k) => form.elements[k].value.trim(),
    )
    const checks = grade(task, [finding, decision])
    attempt++
    record = {
      schema: 'wf-review/1',
      app: app.id,
      commit: app.commit,
      revision: m.revision,
      caseId: epoch,
      source,
      task: task.instruction,
      finding,
      decision,
      reason,
      checks,
      attempt,
      hintRequested: help,
      sourceObserved: true,
      humanAssessment: 'pending',
    }
    el('verdict').textContent =
      (checks.every(Boolean)
        ? 'Source observed and both fields match.'
        : 'Recheck ' +
          task.fields.filter((_, i) => !checks[i]).join(' and ') +
          '.') + ' Rationale and proficiency require independent review.'
    report.hidden = false
  }
  return { receive, reset }
}
