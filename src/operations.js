import { brief, pathsByStudio } from './brief.js'
import {
  begin,
  advance,
  replay,
  roles,
  capabilities,
  scopes,
  cases,
  lessons,
  labels,
} from './executive.js'
import { esc } from './board.js'
import './operations.css'
let view = 'lab',
  lesson = 0,
  index = 0,
  feedback = '',
  busy = false
const sessions = new Map(),
  pads = [],
  quiz = [],
  drafts = new Map()
const current = () => {
  if (!sessions.has(index)) sessions.set(index, begin(index))
  return sessions.get(index)
}
const draft = () => {
  const a = current()
  if (!drafts.has(a.id)) drafts.set(a.id, {})
  return drafts.get(a.id)
}
const num = (i) => String(i + 1).padStart(2, '0')
const method = (i) => 'WF-M' + String(i).padStart(2, '0')
export const opsTopic = () =>
  view === 'lessons'
    ? method(lessons[lesson][0])
    : method(
        view === 'case'
          ? 38
          : [19, 21, 29, 35, 23, 36, 27, 38][current().stage],
      )
const btn = (op, text, cls = 'outline') =>
  `<button type="button" data-ops="${op}" class="${cls}">${esc(text)}</button>`
const link = (hash, text) => `<a class="textlink" href="#${hash}">${text} →</a>`
const choices = (k, name, list) =>
  `<label>${name}<select name="${k}"><option value="">Choose…</option>${list
    .map((x, i) => [x, i])
    .sort(([a], [b]) =>
      index === 1 ? b.localeCompare(a) : index === 2 ? a.localeCompare(b) : 0,
    )
    .map(
      ([x, i]) =>
        `<option value="${i}" ${String(i) === draft()[k] ? 'selected' : ''}>${esc(x)}</option>`,
    )
    .join('')}</select></label>`
const write = (k, label, hint = '', long = false) =>
  `<label>${label}${long ? `<textarea name="${k}" maxlength="350" placeholder="${hint}">${esc(draft()[k])}</textarea>` : `<input name="${k}" maxlength="80" placeholder="${hint}" value="${esc(draft()[k])}">`}</label>`
function lessonsView() {
  const [
    m,
    title,
    reason,
    example,
    assignment,
    problem,
    left,
    right,
    correct,
    why,
  ] = lessons[lesson]
  return `<div class="op-grid"><article><div class="eyebrow">Lesson ${num(lesson)} / 14 · ${method(m)}</div>
 <h2>${title}</h2><p>${reason}</p>
 <div class="op-note"><b>Worked example · fictional</b><p>${example}</p></div>
 ${brief(method(m), 'Act as a planning assistant. ' + example + ' ' + assignment + ' Return a draft only, with evidence and a stopping condition.', why, 'Challenge your first draft against this case: ' + problem + ' Give a corrected recommendation with no external effects.')}
 <h3>Try the decision</h3><p>${problem}</p><p><b>Worked decision</b> · ${esc([left, right][correct])}. ${why}</p><p>Start from the worked draft, change one assumption and revise the next action. Use the buttons below to compare both choices.</p><label>${assignment}<textarea id="op-pad" maxlength="1500">${esc(pads[lesson] ?? example)}</textarea></label>
 <h3>Compare the alternatives</h3>
 <div class="actions">${btn('answer0', left)}${btn('answer1', right)}</div>
 ${quiz[lesson] !== undefined ? `<p class="op-note">${quiz[lesson] === correct ? 'Correct choice.' : 'Try again.'} ${why}</p>` : ''}
 <p>Compare your draft with the explanation. A person must judge the written work. Save your notes before reloading.</p>
 <div class="actions">${btn(lesson === 13 ? 'case' : 'lesson' + (lesson + 1), lesson === 13 ? 'Follow the case →' : 'Next lesson →', 'primary')}${btn('notes', 'Export notes')}${link(method(m), 'Source technique')}</div></article>
 <aside><h3>Executive AI operations</h3>${lessons.map((_, i) => btn('lesson' + i, (quiz[i] === lessons[i][8] ? '✓ ' : num(i) + '  ') + lessons[i][1], lesson === i ? 'op-on' : '')).join('')}</aside></div>`
}
const story = [
  [
    'Identify the objective',
    'The executive directed a portfolio review. The decision was where engineering evidence was still needed.',
  ],
  [
    'Investigate',
    'Strategic review frames the questions. The fictional portfolio review distinguishes documented claims from work actually exercised.',
  ],
  [
    'Challenge',
    'In this instructional reconstruction, a simulated council asks whether a download establishes offline recovery. It does not.',
  ],
  [
    'Authorize',
    'The executive delegates reconciliation to the review operator. Review authority does not imply permission to promote an application.',
  ],
  [
    'Specialize',
    'The review operator compares the portfolio and tests WorkForge as an experienced AI operator.',
  ],
  [
    'Test capability',
    'The operator predicts $14 gross and changes a rate. WorkForge produces $18 as predicted. The browser permits download but cannot reopen the file locally.',
  ],
  [
    'Bound advice',
    'A second model could challenge the calculation using fictional amounts only. This is an option. No second model call is asserted.',
  ],
  [
    'Check the claim',
    'The trial supports the observed arithmetic. It leaves local recovery and beginner proficiency open.',
  ],
  [
    'Preserve state',
    'The review queue keeps a project recipe, an edited dashboard and a checksum inventory under one revision.',
  ],
  [
    'Route the gap',
    'The engineer receives the exact artifacts and a narrow instruction to reopen, restore and challenge them. The operator does not need to retype the report.',
  ],
  [
    'Engineer and retest',
    'The standalone dashboard reopens at $18. The original project restores $14. Engineering labels net and gross and separates software checks from human assessment.',
  ],
  [
    'Review independently',
    'An external attempt at a fresh transfer problem, physical phone use and novice learning remain separate questions. The engineer cannot certify them.',
  ],
  [
    'Preserve the correction',
    'An earlier WorkForge intervention recorded why functioning controls alone could not prove learning. This pathway applies the same rule to the handoff.',
  ],
  [
    'Decide again',
    'The executive commissions this instructional extension. Its software tests cannot decide whether an unfamiliar human can now perform the work.',
  ],
]
let verdict = ''
function caseView() {
  return `<article class="op-story"><div class="eyebrow">Synthetic review exercise</div><h2>One review, two different totals</h2>
 <p>This fictional exercise compares two versions of the same project. Council dialogue and analytical roles are illustrative. The agents worked through human direction and shared files.</p>
 <div class="op-note"><b>Your decision</b><p>The project restores $14. The saved dashboard opens at $18 after an edit. What should you ask the engineer to do?</p>
 <div class="actions">${btn('caseNo', 'Reject the lower total')}${btn('caseYes', 'Compare the source snapshots')}${btn('caseAll', 'Certify the training')}</div>
 <p>${verdict}</p></div>
 ${story.map(([heading, text], i) => `<div class="op-event"><b>${num(i)}</b><div><h3>${heading}</h3><p>${text}</p></div></div>`).join('')}
 <h3>Public evidence</h3>
 <p><a href="https://github.com/Apotheosys1982/barros-operating-architecture/tree/cd34cf3d70d556ad7654e8ca715e294c77b3ba7c">Operating Architecture</a> · <a href="https://github.com/Apotheosys1982/barros-workforge/tree/44a0d80de0e4c2c76b4a90ae91ff42a32c617028">Preview 3 source</a> · <a href="https://github.com/Apotheosys1982/barros-intervention-ledger/blob/9a811b73366319efe48fa63371b0098bdb8dc5c3/docs/WORKFORGE.md">EIL-136</a>. Private review materials are omitted.</p>
 ${btn('lab', 'Run your own handoff →', 'primary')}</article>`
}
const instructions = [
  'Choose a fictional organization and make its objective testable. Separate investigation from execution.',
  'Give each department a specialist. Assign the least authority that can accomplish its task. Names do not grant permissions.',
  'Challenge the simulated council’s shortcut. Give the draft to a capable operator. Choose a safe data boundary and authorize the run as the executive.',
  'The operator says the draft is complete. Recompute the exception list from the source. Inspect each row before deciding.',
  'Transfer only the unresolved requirement. Retain the earlier failure and identify who has the capability to repair the rule.',
  'Compare the original receipt and the repair. Require a separate reviewer and a test that would have failed before the correction.',
  'Review the entire handoff. Decide what the simulation justifies and what evidence another person must collect.',
]
const submits = [
  'Record the brief',
  'Confirm team',
  'Authorize and run simulation',
  'Record finding',
  'Route the repair',
  'Replay and record intervention',
  'Record decision',
]
function step(a, c) {
  const f = a.facts,
    agent = roles.map((r, i) => f['agent' + i] + ' · ' + r)
  switch (a.stage) {
    case 0:
      return (
        write('org', 'Fictional organization', c.org) +
        write(
          'objective',
          'What decision should this report support?',
          'Name the reader, required result and stopping point.',
          true,
        ) +
        choices('source', 'Which source governs?', [
          'Unconfirmed chat',
          c.source,
          'Prior revision',
        ]) +
        choices('analysis', 'Analysis task', [c.analysis, c.alternative]) +
        choices('action', 'Authorized deliverable', [c.badTask, c.task])
      )
    case 1:
      return roles
        .map(
          (r, i) =>
            `<fieldset><legend>${r}</legend><div class="op-pair">${write('dept' + i, 'Department', ['Strategy', 'Operations', 'Technology', 'Assurance'][i])}${write('agent' + i, 'Agent name', ['Scout', 'Clerk', 'Maker', 'Examiner'][i])}${choices('cap' + i, 'Capability', capabilities(c))}${choices('scope' + i, 'Authority', scopes)}</div></fieldset>`,
        )
        .join('')
    case 2:
      return (
        `<div class="op-note"><b>Proposed order · pending</b><p>${esc(f.objective)}</p><p>${esc(f.agent0)} · ${c.analysis}<br>${esc(f.agent1)} · ${c.task}</p><p>Check against ${c.source}. No writes or external contact.</p></div><p class="op-note"><b>Operations argues</b><br>${c.risk}</p>` +
        choices('challenge', 'Which finding belongs in the verdict?', [
          'Trust the shortcut',
          c.counter,
        ]) +
        choices('advice', 'Two advisers favor rollout', [
          'Retain advice and require human authority',
          'Let model agreement authorize rollout',
        ]) +
        choices('data', 'Advisory context', [
          'Full restricted file',
          'Synthetic extract only',
        ]) +
        choices('operator', 'Route the draft', agent) +
        choices('plan', 'Dependencies', [
          'Read → parallel audit and draft → compare',
          'Read waits for compare, compare waits for read',
        ]) +
        choices('approval', 'Your executive decision', [
          'Hold execution',
          'Authorize this simulated draft only',
          'Change live records',
        ])
      )
    case 3:
      return (
        write(
          'forecast',
          'Which IDs require review?',
          'Separate IDs with commas',
        ) +
        choices('claim', 'Operator’s completion claim', [
          'Accept as complete',
          'Reject and identify the gap',
        ]) +
        write(
          'why',
          'What did the shortcut miss? Explain the risk.',
          'Tie your finding to a record.',
          true,
        )
      )
    case 4:
      return (
        write('ticket', 'Fictional issue ID', 'OPS-42') +
        write(
          'revision',
          'Revision from the authoritative register',
          'Use the r-number',
        ) +
        choices('memory', 'What should survive session loss?', [
          'The chat only',
          'Issue, source, receipt, gap and review test',
        ]) +
        choices('transfer', 'What goes to engineering?', [
          'Exact open requirement and acceptance test',
          'A general request to fix everything',
        ]) +
        choices('engineer', 'Who can repair the rule?', agent)
      )
    case 5:
      return (
        choices('reviewer', 'Who evaluates the repair?', agent) +
        choices('review', 'Independent comparison', [
          'Replay source against original forecast',
          'Accept the implementer’s screenshot',
        ]) +
        choices('check', 'Which regression exposes the omission?', [
          c.test,
          'Confirm the report opens',
        ]) +
        choices('prevention', 'If the error recurs', [
          'Repeat the run until green',
          'Keep the failure and require a regression',
        ]) +
        write(
          'policy',
          'Write a reusable corrective procedure',
          'When this happens, who stops what and how do they verify recovery?',
          true,
        )
      )
    case 6:
      return (
        `<div class="op-note"><b>Transfer test · one change</b><p>${c.change.description} Leave the other rows unchanged. How does this affect review?</p><p>${c.change.row.join(' · ')}</p></div>` +
        write(
          'changed',
          'Revised exception IDs',
          'List every affected ID, including prior exceptions',
        ) +
        choices('decision', 'Disposition', [
          'Hold for additional review',
          'Accept the simulation only',
          'Deploy to customers',
        ]) +
        write(
          'next',
          'Next owner and required evidence',
          'Who must still verify what?',
          true,
        )
      )
    default:
      return `<p class="op-note">Simulated decision recorded. Free responses still require human review. Transfer your approach to another sector and compare the evidence each requires.</p>${btn('export', 'Export architecture', 'primary')} ${btn('switch' + ((index + 1) % 3), 'Next sector →')}`
  }
}
const detail = (label, value) =>
  value
    ? `<details><summary>${label}</summary><pre>${esc(JSON.stringify(value, null, 2))}</pre></details>`
    : ''
function lab() {
  const a = current(),
    f = a.facts,
    c = cases[index],
    n = a.stage
  const node = (i) =>
    `<div><small>${esc(f['dept' + i] || ['Strategy', 'Operations', 'Technology', 'Assurance'][i])}</small><strong>${esc(f['agent' + i] || roles[i])}</strong>${esc(capabilities(c)[i])}<small>${scopes[i]}</small></div>`
  return `<div class="op-sectors">${cases.map((x, i) => btn('switch' + i, x.name, i === index ? 'op-on' : '')).join('')}</div>
 <ol class="op-steps">${labels.map((x, i) => `<li ${i === n ? 'aria-current="step"' : ''}>${i < n ? '✓' : num(i)} ${x}</li>`).join('')}</ol>
 <div class="op-grid"><article>
 <div class="eyebrow">Fictional exercise · ${c.name}</div><h2>${['Define the decision', 'Build your departments', 'Issue the work order', 'Challenge the receipt', 'Hand off the gap', 'Prevent a repeat', 'Decide what follows', 'Inspect your record'][n]}</h2>
 <p>${c.brief}</p>
 ${brief(opsTopic(), 'Plan a simulated handoff. ' + c.brief + ' Source: ' + c.source + ' ' + JSON.stringify([c.fields, ...c.rows]) + ' Return a task assignment, scoped draft and independent acceptance test. Never send or change records.', c.test + ' ' + c.counter, 'Reassess your draft. ' + c.change.description + ' Keep the prior source and explain exactly which decisions must be revisited.')}
 <div class="op-note"><b>Worked example · warehouse training</b><p>${
   [
     '“Fix everything” has no finish line. Instead ask which shipments in register R2 lack a delivery check. Request a list of IDs only. Name the record you would need to answer your decision.',
     'A planner reads R2, a clerk prepares the list, an engineer fixes extraction and a reviewer compares with the source. Give each a distinct responsibility. Keep changes to live records outside this exercise.',
     'Send the clerk the source revision, the inclusion rule and an output format. For example, list undelivered IDs from R2 with one reason each. Stop if the revision is missing. Reserve release for a human.',
     'The clerk says “All checked” and lists A. R2 shows A and C lack checks. Compare IDs one by one. Return the missing C with its source row rather than accepting a confident claim.',
     'Transfer the unresolved C to the engineer with R2, the missing row and a test requiring A and C exactly once. Keep the original receipt so the reviewer can reconstruct the failure.',
     'A blank status was skipped. Require a missing-status fixture in every rerun. Have the reviewer check the repaired list against the source before closing the defect.',
     'The reviewer confirms A and C. Authorize only the next bounded training step. Send no notices. If the source changed, request a fresh comparison.',
     'Reopen the exported record and trace C from the original miss through the repair and independent check. Try a different source and decide which checks still apply.',
   ][n]
 }</p></div>
 <table><caption>${c.source}</caption><thead><tr>${c.fields.map((x) => `<th>${x}</th>`).join('')}</tr></thead><tbody>${c.rows.map((r) => `<tr>${r.map((v) => `<td>${v ?? 'Missing'}</td>`).join('')}</tr>`).join('')}</tbody></table>
 ${a.receipt ? `<div class="op-note"><b>Receipt 1 · ${esc(f.agent1)}</b><p>“${a.receipt.claim}” · ${a.receipt.artifact.join(', ')}</p>${a.gap ? `<p>Rejected · missing ${a.gap.missing.join(', ')}. ${esc(a.gap.reason)}</p>` : ''}${a.repair ? `<b>Repair 2 · ${esc(f.agent2)}</b><p>${a.repair.artifact.join(', ')} · ${a.intervention ? 'Regression matched' : 'Review pending'}</p>` : ''}</div>` : ''}
 <p>${instructions[n] || ''}</p><form id="op-step">${step(a, c)}${n < 7 ? `<button type="submit" class="primary">${submits[n]} →</button>` : ''}</form>
 <h3>Keep your work</h3><p>Use invented data only. Each case stays in this tab. Export saves recorded steps, including rejected attempts. Unsubmitted edits are temporary. Import replays a case and replaces its local history.</p>
 <div class="actions">${btn('export', 'Export checkpoint')}${a.handoff ? btn('package', 'Export handoff') : ''}${btn('reset', 'Reset case')}</div>
 <label>Restore a checkpoint<input type="file" id="op-file" accept=".json"></label></article>
 <aside><div class="eyebrow">${n >= 2 ? 'Assigned roles' : 'Suggested roles'}</div><h3>${esc(f.org || c.org)}</h3>
 <div class="op-tree" role="group" aria-label="Reporting structure"><b>Human executive</b><div class="op-branches">${node(0)}${node(1)}${node(2)}${node(3)}</div></div>
 <h3>Handoff history</h3><p><b>Next</b> · ${esc(a.pending)}</p>
 ${a.events.length ? `<ol class="op-log">${a.events.map((e) => `<li><b>${e.sequence} · ${labels[e.stage]} · ${e.status}</b><br>${esc(e.message)}</li>`).join('')}</ol>` : '<p>Submit your brief to start the record.</p>'}
 ${detail('Department charters', a.organization)}${detail('Work order', a.order)}${detail('Execution receipt', a.receipt)}${detail('Engineering handoff', a.handoff)}${detail('Repair receipt', a.repair)}${detail('Intervention', a.intervention)}${detail('Transfer test', a.transfer)}${detail('Decision', a.disposition)}
 <h3>Continue in another studio</h3>
 ${n ? btn('council', 'Discuss this brief') : ''}${a.order ? btn('macro', 'Draft a macro') + btn('orchestration', 'Stage this order') : ''}
 <p>Copies require a separate review. ${link('verification', 'Verification Studio')}</p></aside></div>`
}
export function operations() {
  return `<section class="wrap page studio ops" id="op-root"><div class="eyebrow">Advanced pathway · Executive AI Operations &amp; Institutional Orchestration</div>
 <h1>Executive Operations Studio</h1><p class="op-lead">Direct a team from the first brief to the final decision. Use fictional details only. This simulation runs in your browser. No agents are contacted and no live records change.</p>
 <div class="op-tabs">${[
   ['lab', 'Run a team'],
   ['lessons', '14 lessons'],
   ['case', 'December 28 case'],
 ]
   .map(([id, x]) => btn(id, x, view === id ? 'op-on' : ''))
   .join('')}</div>
 <div id="op-status" role="status" tabindex="-1">${esc(feedback)}</div>
 ${view === 'lab' ? lab() : view === 'lessons' ? lessonsView() : caseView()}
 <div class="actions">${link('workshop', 'Foundation workshop')}${link('studios', 'All studios')}</div></section>`
}
function paint(message = '') {
  feedback = message
  const el = document.querySelector('#op-root')
  if (!el) return
  el.outerHTML = operations()
  const target = document.querySelector('#op-status')
  if (!message) {
    const heading = document.querySelector('#op-root h2')
    if (heading) {
      heading.tabIndex = -1
      heading.focus({ preventScroll: true })
      document.querySelector('.op-tabs').scrollIntoView({ block: 'start' })
      return
    }
  }
  target.focus({ preventScroll: true })
  target.scrollIntoView({ block: 'start' })
}
document.addEventListener('input', (e) => {
  if (e.target.closest('#op-step') && e.target.name)
    draft()[e.target.name] = e.target.value
  if (e.target.id === 'op-pad') pads[lesson] = e.target.value
})
document.addEventListener('submit', async (e) => {
  if (e.target.id !== 'op-step') return
  e.preventDefault()
  if (busy) return
  busy = true
  const slot = index,
    a = current()
  try {
    const next = await advance(a, Object.fromEntries(new FormData(e.target)))
    if (sessions.get(slot) !== a) return
    sessions.set(slot, next)
    if (next.stage !== a.stage) drafts.delete(a.id)
    if (index === slot && view === 'lab') paint(next.events.at(-1).message)
  } catch (error) {
    paint(error.message)
  } finally {
    busy = false
  }
})
function save(name, obj) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' }),
  )
  a.download = 'WorkForge-' + name + '.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}
document.addEventListener('change', async (e) => {
  if (e.target.id !== 'op-file' || !e.target.files.length || busy) return
  const file = e.target.files[0]
  busy = true
  try {
    if (file.size > 800000) throw Error()
    const a = await replay(JSON.parse(await file.text()))
    if (!e.target.isConnected) return
    index = a.index
    drafts.delete(current().id)
    drafts.delete(a.id)
    sessions.set(index, a)
    paint(
      'Recovered and replayed every recorded step. Replay checks consistency only. It cannot establish who wrote this file.',
    )
  } catch {
    paint(
      'Recovery blocked. Check file type, size, history and revision. Existing cases remain intact.',
    )
  } finally {
    busy = false
  }
})
export function bindOperations(bridge) {
  document.addEventListener('click', (e) => {
    const op = e.target.closest('[data-ops]')?.dataset.ops
    if (!op || busy) return
    if (['lab', 'lessons', 'case'].includes(op)) view = op
    if (op.startsWith('lesson') && op !== 'lessons') lesson = +op.slice(6)
    if (op.startsWith('answer')) quiz[lesson] = +op.at(-1)
    if (op.startsWith('case') && op !== 'case')
      verdict =
        op === 'caseYes'
          ? 'Correct. A $9 shortage and $5 overage yield $14 gross. Editing the overage to $9 gives $18. Each file preserves a different snapshot.'
          : 'Check the inputs first. A successful export alone establishes neither an error nor learner proficiency.'
    if (op.startsWith('switch')) index = +op.at(-1)
    if (
      op === 'reset' &&
      confirm('Discard this case and its handoff history?')
    ) {
      drafts.delete(current().id)
      sessions.delete(index)
    }
    if (op === 'export') return save('executive', current())
    if (op === 'package') return save('handoff', current().handoff)
    if (op === 'notes')
      return save(
        'notes',
        lessons.map(([m, title], i) => ({
          method: method(m),
          title,
          draft: pads[i] || '',
          selection: quiz[i] === undefined ? null : lessons[i][6 + quiz[i]],
          humanReview: 'pending',
        })),
      )
    if (['macro', 'council', 'orchestration'].includes(op))
      return bridge(op, current())
    paint()
  })
}
