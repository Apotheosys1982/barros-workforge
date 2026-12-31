import { uid, now, esc, plain, requireShape, reject, validId, validDate, download } from './shared.js'
import { currentEvidence } from './project-model.js'
const labels = {
  workflow: 'Which workflow will change?',
  pain: 'What makes it difficult today?',
  desired: 'What result would justify a trial?',
  ownerRole: 'Who can stop or approve it?',
  data: 'Which sample data can you use?',
  tools: 'Which tools are available?',
  baseline: 'Baseline and unit of measure',
  measurementPlan: 'How will you compare the results and errors?',
  milestones30: 'Days 1–30 · Establish a baseline',
  milestones60: 'Days 31–60 · Run a limited trial',
  milestones90: 'Days 61–90 · Decide whether to expand',
  rationale: 'Why this sequence? What would stop the trial?',
}
const options = {
  readiness: [
    'Current ability, self-reported',
    'Needs a demonstration',
    'Can try with guidance',
    'Can run a check independently',
    'Can explain the check to others',
  ],
  risk: ['Data risk', 'Unknown', 'Synthetic or public', 'Confidential or sensitive'],
  authority: ['Authority to test', 'Pending', 'Approved pilot', 'Denied'],
  mode: ['Processing choice', 'Deterministic rules', 'Local model', 'Approved hosted provider'],
  frequency: ['How often?', 'Occasional', 'Weekly', 'Daily'],
}
const guide = {
  'Deterministic rules':
    'For known formulas and limits, implement a repeatable rule. Try a boundary value and a missing input before accepting a result.',
  'Local model':
    'Use a local model for provisional language work. Check hardware and storage, then observe network activity with a synthetic input. Keep the final decision with a person.',
  'Approved hosted provider':
    'Confirm provider terms, permission and retention first. Minimize the sample and inspect what would leave your environment. This plan never connects to a provider.',
}
const fields = Object.keys(labels),
  picks = Object.keys(options)
export function priority(p) {
  if (p.authority !== 'Approved pilot')
    return [0, 'Hold · trial authority is ' + p.authority.toLowerCase()]
  if (p.risk !== 'Synthetic or public') return [1, 'Review · resolve data handling before any trial']
  if (p.readiness === options.readiness[1]) return [2, 'Prepare · demonstrate with a fictional example']
  return [
    2 + options.frequency.indexOf(p.frequency),
    'Consider a pilot · approved scope, low-risk input and ' + p.frequency.toLowerCase() + ' repetition',
  ]
}
export function validatePlan(p) {
  requireShape(p, ['id', 'revision', 'createdAt', 'updatedAt', 'projectId', ...fields, ...picks])
  if (
    !validId(p.id) ||
    !validDate(p.createdAt) ||
    !validDate(p.updatedAt) ||
    p.updatedAt < p.createdAt ||
    !Number.isSafeInteger(p.revision) ||
    p.revision < 1 ||
    (p.projectId !== '' && !validId(p.projectId)) ||
    fields.some((f) => !plain(p[f], 1200) || !p[f].trim()) ||
    picks.some((f) => !options[f].slice(1).includes(p[f]))
  )
    reject('The plan needs all its inputs, a valid date and a revision.')
}
export function planText(p) {
  return [
    p.workflow,
    priority(p)[1],
    ...picks.map((f) => options[f][0] + ' — ' + p[f]),
    ...fields.slice(1).map((f) => labels[f] + '\n' + p[f]),
    guide[p.mode],
    'Planning record only. No deployment or measured improvement is implied.',
  ].join('\n\n')
}
const starter = {
  milestones30:
    'Observe a normal week. Record time, errors and rework on a small anonymized sample. Agree on a stop condition.',
  milestones60:
    'Use a held-back sample. Compare assisted work against the baseline and log corrections and human intervention.',
  milestones90:
    'Have a second person repeat the workflow with fresh inputs. Review errors and cost before deciding to expand, revise or stop.',
}
function editor(ctx, p) {
  const values = p || { ...starter, workflow: ctx.project?.objective || '' }
  return `<form id="plan-form" class="ul-section"><h2>${p ? 'Revise a trial' : 'Plan a trial'}</h2>
 <label>Evidence to consider<select name="projectId"><option value="">No linked project</option>${ctx.data.projects.map((r) => `<option value="${r.id}" ${r.id === (p ? p.projectId : ctx.data.active) ? 'selected' : ''}>${esc(r.objective)} · ${currentEvidence(r).length} current records</option>`).join('')}</select></label>
 <div class="ul-grid">${picks
   .map(
     (f) =>
       `<label>${options[f][0]}<select name="${f}">${options[f]
         .slice(1)
         .map((v) => `<option ${values[f] === v ? 'selected' : ''}>${v}</option>`)
         .join('')}</select></label>`,
   )
   .join('')}</div>
 <p id="mode-advice" class="ul-muted">${guide[values.mode || options.mode[1]]}</p>
 ${fields.map((f) => `<label>${labels[f]}<textarea rows="${starter[f] ? 3 : 2}" name="${f}" required maxlength="1200">${esc(values[f])}</textarea></label>`).join('')}
 <button class="ul-primary">Save plan</button></form>`
}
export function render(ctx) {
  const ordered = [...ctx.data.plans].sort((a, b) => priority(b)[0] - priority(a)[0])
  return `<p class="ul-kicker">Adoption planner · 30 / 60 / 90 days</p><h1 class="ul-title">What’s worth a trial?</h1>
 <p class="ul-lead">Choose one recurring task. Establish how it works today, test a change, then ask someone else to reproduce it. Document the cost of corrections alongside time saved.</p>
 <details><summary>A worked example from a lending library</summary><p>A librarian spends 22 minutes sorting 15 fictional requests. The task is to separate renewals from missing-book inquiries, with ambiguous entries left for the librarian. Test a fixed rule first. Keep a second set unseen. At day 60 compare minutes, wrongly routed requests and staff interventions. At day 90 another librarian repeats the test. If a renewal is applied without approval, stop.</p></details>
 <h2>Use cases (${ordered.length})</h2><p>Order depends on permission first, then data risk, readiness and frequency. A self-assessment never substitutes for evidence. No savings are projected.</p>
 ${ordered
   .map(
     (
       p,
     ) => `<section class="ul-card"><p class="ul-kicker">${priority(p)[1]}</p><h3>${esc(p.workflow)}</h3><p>${esc(p.rationale)}</p><p>${esc(p.ownerRole)} · ${esc(p.baseline)}</p>
 <details><summary>Read the plan</summary><pre>${esc(planText(p))}</pre></details><div class="ul-actions"><button data-revise="${p.id}">Edit</button><button data-plan-text="${p.id}">Download plan</button><button data-remove-plan="${p.id}">Remove</button></div></section>`,
   )
   .join('')}
 <div id="edit-plan">${editor(ctx)}</div>`
}
export function bind(ctx) {
  const {
    root,
    data: { plans },
  } = ctx
  function wire(p) {
    const f = root.querySelector('#plan-form')
    f.elements.mode.onchange = () =>
      (root.querySelector('#mode-advice').textContent = guide[f.elements.mode.value])
    f.onsubmit = async (ev) => {
      ev.preventDefault()
      const t = now(),
        item = {
          ...Object.fromEntries(new FormData(f)),
          id: p?.id || uid(),
          revision: (p?.revision || 0) + 1,
          createdAt: p?.createdAt || t,
          updatedAt: t,
        }
      try {
        validatePlan(item)
      } catch (error) {
        ctx.flash(error.message)
        return
      }
      await ctx.save({ plans: [item, ...plans.filter((r) => r.id !== item.id)] }, priority(item)[1])
    }
  }
  wire()
  for (const p of plans) {
    root.querySelector('[data-revise="' + p.id + '"]').onclick = () => {
      const dest = root.querySelector('#edit-plan')
      dest.innerHTML = editor(ctx, p)
      wire(p)
      dest.scrollIntoView({ block: 'start' })
    }
    root.querySelector('[data-plan-text="' + p.id + '"]').onclick = () =>
      download('90-day-plan.txt', planText(p))
    root.querySelector('[data-remove-plan="' + p.id + '"]').onclick = () => {
      if (confirm('Remove this plan from this device?'))
        ctx.save({ plans: plans.filter((r) => r.id !== p.id) }, 'Plan removed.')
    }
  }
}
