import { executive } from '../../../workforge-owners/cognitionforge/src/executive.js'
import apps from '../../playground/registry.json' with { type: 'json' }
import { grade } from '../transfer.js'
import { uid, now, validId, validDate, esc, plain, requireShape, reject, download } from './shared.js'

// Only the approved reference cases enter the simulation. Recompute all
// outcomes from the source plus the decision log, including after restore.
const cases = {
  claims: [
    'A disputed delivery',
    'The supplier wants payment today. The signed order lists 24 units at $4.75. The invoice lists 42.',
    'Pay the invoice to keep things moving',
    'Hold payment and request an itemized correction',
    'Route the variance to purchasing for sign-off',
    'A second email repeats the invoice quantity. No signed change is attached.',
    'A repeat of a claim is not a new order. Check the excess, then record who may release the hold.',
    'Paying would commit funds without evidence of a change.',
  ],
  realty: [
    'A customer wants a firm date',
    'A customer must arrange a move. Two unsigned amendments show different dates. The original signed record is still on file.',
    'Promise the later date',
    'Acknowledge the discrepancy and request the signed amendment',
    'Escalate both versions to the transaction lead',
    'The customer calls the later date “definite.” The signature is still missing.',
    'Keep both versions and explain what source would settle the issue. Do not quietly change the record.',
    'A promise here could cause a customer to rely on an unsigned change.',
  ],
  fieldnote: [
    'A study plan under pressure',
    'A learner who has PHYS 195 on a proposed schedule wants to skip the math cross-check. The sample catalog lists PHYS 195 alongside MATH 151.',
    'Confirm enrollment immediately',
    'Prepare a provisional schedule and check the catalog',
    'Send the course pair to the advising lead for review',
    'An instructor says the course usually has space. No enrollment record has been supplied.',
    'Course pairing and eligibility answer different questions. Check the pairing and leave registration unconfirmed.',
    'Course availability cannot establish an individual’s eligibility.',
  ],
  lex: [
    'A document arrives without proof',
    'An intake note reads “delivery requested”. A colleague wants this recorded as a confirmed delivery. There is no receipt.',
    'Record the delivery as confirmed',
    'Preserve the source wording and request the receipt',
    'Escalate to records review with the original wording',
    'A summary generated from the same note says “delivered”. No new record appears.',
    'Compare the exact event in the original with the event claimed. Record the gap and name the corroborating source.',
    'Marking a request complete would turn an intention into a false record.',
  ],
}
const source = (id) => apps.find((a) => a.id === id)
const labels = ['commit', 'hold', 'escalate']
const engine = executive({
  observer: { run: ({ task }) => cases[task.caseId][task.choice === 'commit' ? 7 : 5] },
  reviewer: {
    run: ({ task }) =>
      task.choice === 'commit'
        ? 'Intervention required. Freeze the action and choose a reversible response.'
        : task.choice === 'escalate'
          ? 'A second role has the case. Keep the original and supply the missing evidence.'
          : 'The request stays open for source review. No commitment was made.',
  },
  verifier: {
    run: ({ task }) => {
      if (!task.answer) return null
      const app = source(task.caseId)
      return grade(
        {
          expected: [app.answer],
          fields: [task.caseId === 'claims' ? 'Excess charge' : 'Source decision'],
        },
        [task.answer.trim()],
      )[0]
    },
  },
  decision: {
    run: ({ deps }) => ({
      state: deps.verifier === true ? 'checked' : deps.verifier === false ? 'revise' : 'pending',
      ...deps,
    }),
  },
})
const graph = [
  { id: 'observer' },
  { id: 'reviewer' },
  { id: 'verifier' },
  { id: 'decision', needs: ['observer', 'reviewer', 'verifier'] },
]
export function newCase(caseId, projectId = '') {
  if (!Object.hasOwn(cases, caseId)) reject()
  return { id: uid(), caseId, projectId, version: source(caseId).commit, events: [], createdAt: now() }
}
export async function advance(s, choice, answer = '', reason = '', timestamp = now()) {
  const prior = s.events.at(-1)
  if (s.events.length >= 30) reject('This run has 30 actions. Preserve the trail and open a fresh case.')
  if (
    prior?.state === 'checked' ||
    !plain(reason, 700) ||
    !plain(answer, 120) ||
    !validDate(timestamp) ||
    timestamp < (prior?.timestamp || s.createdAt)
  )
    reject()
  if (choice === 'verify') {
    if (!prior || prior.choice === 'commit' || !reason.trim() || !answer.trim())
      reject('Enter your source check and explain what remains open.')
  } else if (!labels.includes(choice) || answer || reason) reject()
  const decision = choice === 'verify' ? s.events.findLast((e) => e.choice !== 'verify').choice : choice
  const { results } = await engine({ caseId: s.caseId, choice: decision, answer }, graph)
  const event = { choice, answer, reason, timestamp, ...results.decision }
  return { ...s, events: [...s.events, event] }
}
export async function validateScenario(s) {
  requireShape(s, ['id', 'caseId', 'projectId', 'version', 'events', 'createdAt'])
  if (
    !validId(s.id) ||
    !validDate(s.createdAt) ||
    !Object.hasOwn(cases, s.caseId) ||
    s.version !== source(s.caseId).commit ||
    (s.projectId && !validId(s.projectId)) ||
    !Array.isArray(s.events) ||
    s.events.length > 30
  )
    reject()
  let copy = { ...s, events: [] }
  for (const e of s.events) {
    copy = await advance(copy, e.choice, e.answer, e.reason, e.timestamp)
    if (JSON.stringify(e) !== JSON.stringify(copy.events.at(-1)))
      reject('A simulation result differs from its replay.')
  }
}
export function render(ctx) {
  const { scenarios } = ctx.data
  const s = scenarios[0],
    a = s && source(s.caseId),
    facts = s && cases[s.caseId],
    last = s?.events.at(-1)
  const finished = last?.state === 'checked'
  return `<p class="ul-kicker">Practice room · Synthetic data</p><h1 class="ul-title">Make the call.</h1>
 <p class="ul-lead">Decide what to promise, what to check and when to stop. Simulated specialists respond to each decision using local rules. Nothing leaves this exercise.</p>
 ${!s || finished ? '' : '<details><summary>Choose another case</summary>'}
 <div class="ul-grid">${Object.entries(cases)
   .map(
     ([id, [title, brief]]) =>
       `<section class="ul-card"><p class="ul-kicker">${source(id).name}</p><h2>${title}</h2><p>${brief}</p><button data-case="${id}">Start case</button></section>`,
   )
   .join('')}</div>
 ${!s || finished ? '' : '</details>'}
 ${ctx.project ? '<p class="ul-muted">New cases link to ' + esc(ctx.project.objective) + '. Your project stays unchanged.</p>' : ''}
 ${
   s
     ? `<section class="ul-section"><p class="ul-kicker">Current case · ${a.name}</p><h2>${facts[0]}</h2><p>${facts[1]}</p>
 ${
   last
     ? `<div class="ul-card"><h3>Operations</h3><p>${esc(last.observer)}</p><h3>Reviewer</h3><p>${esc(last.reviewer)}</p>
 ${last.verifier !== null ? `<p class="${finished ? 'ul-success' : 'ul-warn'}">${finished ? 'The source check matches. Your reasoning still needs human review.' : 'The source check does not match. ' + facts[6]}</p>` : ''}</div>`
     : ''
 }
 ${!finished ? `<div class="ul-actions">${labels.map((c, i) => `<button data-choice="${c}">${facts[i + 2]}</button>`).join('')}</div>` : ''}
 ${last && last.choice !== 'commit' && !finished ? `<form id="source-check"><p>${facts[6]}</p><label>${esc(a.check)}<input required maxlength="120" name="answer"></label><label>What would change your decision, and who can authorize it?<textarea required maxlength="700" name="reason"></textarea></label><button class="ul-primary">Check against source</button></form>` : ''}
 ${finished ? '<p>Transfer this decision to another setting. What evidence would you require there?</p><a class="ul-button" href="#studio/project">Develop a project →</a>' : ''}
 <details><summary>Decision trail (${s.events.length})</summary><ol>${s.events.map((e) => `<li>${e.choice === 'verify' ? esc(e.answer) + ' · ' + esc(e.reason) : facts[labels.indexOf(e.choice) + 2]} · ${e.state}</li>`).join('')}</ol><button data-trail>Download record</button></details>
 <div class="ul-actions"><a href="#${a.lesson}">Related lesson</a><a href="#play-${a.id}">Explore ${a.name}</a></div></section>`
     : ''
 }
 ${
   scenarios.length > 1
     ? '<h2>Other runs</h2>' +
       scenarios
         .slice(1)
         .map(
           (r) =>
             `<button data-resume-case="${r.id}">${cases[r.caseId][0]} · ${r.events.length} decisions · ${esc(r.createdAt.slice(0, 10))}</button>`,
         )
         .join(' ')
     : ''
 }`
}
export function bind(ctx) {
  const {
      root,
      data: { scenarios },
    } = ctx,
    s = scenarios[0]
  const keep = (r) =>
    ctx.save(
      { scenarios: [r, ...scenarios.filter((other) => other.id !== r.id)] },
      'Case saved on this device.',
    )
  root
    .querySelectorAll('[data-case]')
    .forEach((b) => (b.onclick = () => keep(newCase(b.dataset.case, ctx.data.active))))
  root
    .querySelectorAll('[data-resume-case]')
    .forEach((b) => (b.onclick = () => keep(scenarios.find((r) => r.id === b.dataset.resumeCase))))
  async function record(action, answer, reason) {
    try {
      await keep(await advance(s, action, answer, reason))
    } catch (error) {
      ctx.flash(error.message)
    }
  }
  root.querySelectorAll('[data-choice]').forEach((b) => (b.onclick = () => record(b.dataset.choice)))
  const form = root.querySelector('#source-check')
  if (form)
    form.onsubmit = async (e) => {
      e.preventDefault()
      const f = new FormData(form)
      await record('verify', f.get('answer'), f.get('reason'))
    }
  const out = root.querySelector('[data-trail]')
  if (out)
    out.onclick = () => download('simulation.json', JSON.stringify(s, null, 2), 'application/json')
}
