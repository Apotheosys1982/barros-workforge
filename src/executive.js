import { executive } from '../../workforge-owners/cognitionforge/src/executive.js'
import content from '../curriculum/executive.json' with { type: 'json' }
export const { lessons, cases } = content
export const labels = [
  'Brief',
  'Staff',
  'Authorize',
  'Investigate',
  'Handoff',
  'Review',
  'Decide',
]
export const roles = ['Analyst', 'Operator', 'Engineer', 'Reviewer']
export const capabilities = (c) => [
  'Compare evidence',
  c.cap,
  'Repair a rule',
  'Verify independently',
]
export const scopes = ['Read only', 'Draft only', 'Sandbox only', 'Review only']
export const choices = [
  'analysis',
  'action',
  'source',
  'challenge',
  'advice',
  'approval',
  'data',
  'plan',
  'claim',
  'memory',
  'transfer',
  'review',
  'prevention',
  'decision',
]
export const fields = [
  ['org', 'objective', 'analysis', 'action', 'source'],
  roles.flatMap((_, i) => ['dept' + i, 'agent' + i, 'cap' + i, 'scope' + i]),
  ['challenge', 'advice', 'approval', 'data', 'plan', 'operator'],
  ['forecast', 'claim', 'why'],
  ['memory', 'transfer', 'revision', 'engineer', 'ticket'],
  ['reviewer', 'review', 'prevention', 'policy', 'check'],
  ['decision', 'next', 'changed'],
]
export function begin(index, id = crypto.randomUUID()) {
  if (
    !Number.isInteger(index) ||
    !cases[index] ||
    typeof id !== 'string' ||
    !/^[a-f0-9-]{36}$/.test(id)
  )
    throw Error('Unknown exercise or session.')
  return {
    schema: 'workforge/executive/1',
    index,
    id,
    stage: 0,
    events: [],
    facts: {},
    pending: 'Define the assignment',
    effects: [],
  }
}
function requireThat(ok, message) {
  if (!ok) throw Error(message)
}
const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const key = (s) => s.normalize('NFKC').toLowerCase().replace(/\s/g, '')
function validate(stage, entry) {
  requireThat(
    entry && equal(Object.keys(entry).sort(), [...fields[stage]].sort()),
    'Incomplete step. Restore the full handoff.',
  )
  for (const [k, v] of Object.entries(entry)) {
    requireThat(
      typeof v === 'string' && v.length <= 350,
      'Invalid field or length.',
    )
    if (
      choices.includes(k) ||
      /^(cap|scope|operator|engineer|reviewer)/.test(k)
    )
      requireThat(['', '0', '1', '2', '3'].includes(v), 'Unknown option.')
  }
}
const include = [
  (r) => r[1] === 'Open' && r[2] !== 'Yes',
  (r) => r[2] === null || r[1] !== r[2],
  (r) => r[1] !== 'Yes' || r[2] !== 'Current',
]
const omit = [(r) => r[2] === 'No', (r) => r[2] !== null, (r) => r[1] !== 'Yes']
const run = executive({
  source: {
    run: ({ task }) =>
      cases[task.index].rows.map((row) =>
        task.change && row[0] === cases[task.index].change.row[0]
          ? cases[task.index].change.row
          : row,
      ),
  },
  audit: {
    run: ({ task, deps }) =>
      deps.source.filter(include[task.index]).map((r) => r[0]),
  },
  draft: {
    run: ({ task, deps }) =>
      deps.source
        .filter(include[task.index])
        .filter(omit[task.index])
        .map((r) => r[0]),
  },
  compare: {
    run: ({ deps }) => deps.audit.filter((id) => !deps.draft.includes(id)),
  },
  repair: { run: ({ deps }) => [...deps.draft, ...deps.compare].sort() },
  replay: { run: ({ task, deps }) => equal(deps.repair, task.expected) },
})
const stages = [
  { id: 'source' },
  { id: 'audit', needs: ['source'] },
  { id: 'draft', needs: ['source'] },
  { id: 'compare', needs: ['audit', 'draft'] },
  { id: 'repair', needs: ['compare', 'draft'] },
  { id: 'replay', needs: ['repair'] },
]
const ids = (s) => s.trim().toUpperCase().split(/[ ,]+/).sort()
const human = (v, min = 12) =>
  v.trim().length >= min && new Set(v.trim().toLowerCase()).size >= 5
export async function advance(previous, entry) {
  const { stage, index, events } = previous,
    c = cases[index]
  requireThat(
    stage < 7 && events.length < 100,
    'This run is closed. Export it and start a new case.',
  )
  validate(stage, entry)
  const a = structuredClone(previous),
    f = { ...a.facts, ...entry }
  const record = (status, message) => {
    a.events.push({
      sequence: events.length + 1,
      stage,
      input: { ...entry },
      status,
      message,
    })
    return a
  }
  let msg
  try {
    switch (stage) {
      case 0:
        requireThat(
          f.org.trim() &&
            human(f.objective, 18) &&
            f.objective.trim().split(/\s+/).length >= 4,
          'Ambiguous brief. Name the decision, audience and observable deliverable in your own words.',
        )
        requireThat(
          f.source === '1',
          'Recover the current signed source. Chat and superseded copies cannot govern this order.',
        )
        requireThat(
          f.analysis === '0',
          'Analysis must compare the evidence needed for this decision.',
        )
        requireThat(
          f.action === '1',
          'Only a draft is in scope. Reserve changes and contact for a human.',
        )
        a.pending = 'Assign accountable departments'
        msg =
          'Objective recorded against ' + c.source + '. No action authorized.'
        break
      case 1:
        requireThat(
          roles.every((_, i) => f['dept' + i].trim() && f['agent' + i].trim()),
          'Name each department and specialist.',
        )
        requireThat(
          new Set(roles.map((_, i) => key(f['agent' + i]))).size === 4,
          'Separate the four roles. An implementer cannot certify its own work.',
        )
        for (let i = 0; i < 4; i++) {
          requireThat(
            f['cap' + i] === String(i),
            roles[i] +
              ' lacks the required capability. Check the task and assign a compatible specialist.',
          )
          requireThat(
            f['scope' + i] === String(i),
            roles[i] +
              ' has the wrong authority. Limit access to the specific task.',
          )
        }
        a.organization = {
          name: f.org,
          authority: 'Human executive',
          specialists: roles.map((role, i) => ({
            role,
            department: f['dept' + i],
            agent: f['agent' + i],
            capability: capabilities(c)[+f['cap' + i]],
            scope: scopes[+f['scope' + i]],
          })),
        }
        a.pending = 'Resolve dissent and authorize a draft'
        msg = 'Four scoped roles assigned. No external tools enabled.'
        break
      case 2: {
        requireThat(
          f.challenge === '1',
          'The council overlooked a counterexample. Challenge the shortcut before approval.',
        )
        requireThat(
          f.advice === '0',
          'Model advice cannot confer authority. Preserve it as a recommendation.',
        )
        requireThat(
          f.data === '1',
          'Restricted records must stay with their owner. Use only the fictional extract.',
        )
        requireThat(
          f.operator === '1',
          'Route the draft to the specialist with ' +
            c.cap +
            ' and draft authority.',
        )
        requireThat(
          f.approval === '1',
          'Execution blocked. Only the human executive may authorize this simulated draft.',
        )
        requireThat(f.plan !== '', 'Choose the dependency plan.')
        const graph = structuredClone(stages.slice(0, 4))
        if (f.plan === '1') graph[0].needs = ['compare']
        requireThat(
          ['0', '1'].includes(f.plan),
          'Select a valid dependency plan.',
        )
        const { results, trace } = await run({ index }, graph)
        const decision = {
          objective: f.objective,
          revision: c.source,
          constraints:
            'Fictional records only. Draft only. No external changes.',
          panel: 'Simulated joint review',
          challenge: c.risk,
          dissent: c.counter,
          resolution: c.task,
          next: c.gap,
          independentReviews: 0,
        }
        a.order = workOrder(decision, f.agent1, c.task, c.result, 'WF-' + a.id)
        a.order.authorization = 'simulated human authorization for draft only'
        a.receipt = {
          id: a.order.id,
          source: c.source,
          owner: f.agent1,
          claim: 'All exceptions included',
          artifact: results.draft,
          waves: trace.waves,
          mode: 'simulation',
        }
        a.pending = 'Check the operator claim against the register'
        msg =
          'Executive authorized a draft. ' +
          f.agent0 +
          ' checked evidence while ' +
          f.agent1 +
          ' prepared the report.'
        break
      }
      case 3: {
        requireThat(
          f.claim === '1',
          'Unsupported completion. Recompute the list and reject the unsupported claim.',
        )
        const { results } = await run({ index }, stages.slice(0, 4))
        requireThat(
          equal(ids(f.forecast), results.audit),
          'Compare each row with the brief. Include all priority IDs once.',
        )
        requireThat(
          human(f.why),
          'Explain which assumption failed and what evidence contradicts it.',
        )
        a.gap = { missing: results.compare, task: c.gap, reason: f.why }
        a.pending = c.gap
        msg =
          'Claim rejected. Unresolved IDs · ' +
          results.compare.join(', ') +
          '. Original draft retained.'
        break
      }
      case 4: {
        requireThat(
          f.memory === '1',
          'Lost session risk. Preserve the issue, original receipt and unresolved requirement outside chat.',
        )
        requireThat(
          f.transfer === '0' && f.ticket.trim(),
          'Incomplete handoff. Record an issue ID, source, gap, test and next owner.',
        )
        requireThat(
          f.revision.trim() === c.source.split(' · ')[1],
          'Stale context. Recover the exact revision from the register.',
        )
        requireThat(
          f.engineer === '2',
          'Route the unresolved repair to the sandbox engineer, preserving completed work.',
        )
        a.handoff = {
          mode: 'simulation',
          order: a.order,
          records: c.rows,
          columns: c.fields,
          organization: a.organization,
          id: a.order.id,
          issue: f.ticket,
          source: c.source,
          from: f.agent1,
          to: f.agent2,
          receipt: a.receipt,
          gap: a.gap,
          acceptance: c.result,
          reviewer: f.agent3,
        }
        const { results, trace } = await run({ index }, stages.slice(0, 5))
        a.repair = {
          version: 2,
          source: c.source,
          owner: f.agent2,
          artifact: results.repair,
          waves: trace.waves,
          claim: 'Ready for separate review',
        }
        a.pending = 'Check the repair independently'
        msg =
          'Ticket ' +
          f.ticket +
          ' routed to ' +
          f.agent2 +
          '. Repair staged for review.'
        break
      }
      case 5: {
        requireThat(
          f.reviewer === '3',
          'Self-certification blocked. Assign a separate reviewer with review-only authority.',
        )
        requireThat(
          f.review === '0',
          'A receipt or screenshot alone is insufficient. Replay against the source and forecast.',
        )
        requireThat(
          f.prevention === '1' && human(f.policy),
          'Repeat failure risk. Record a reusable stop rule and keep the failing fixture.',
        )
        requireThat(
          f.check === '0',
          'The test must expose the specific omission. A successful launch cannot detect it.',
        )
        const { results, trace } = await run(
          { index, expected: ids(f.forecast) },
          stages,
        )
        requireThat(
          results.replay && equal(results.repair, a.repair.artifact),
          'Repair and control disagree. Hold the decision.',
        )
        a.intervention = {
          trigger: c.signal,
          owner: f.agent3,
          rule: f.policy,
          regression: c.test,
          prior: a.receipt.artifact,
          expected: ids(f.forecast),
          observed: results.repair,
          waves: trace.waves,
        }
        a.pending = 'Executive disposition'
        msg =
          f.agent3 +
          ' compared both drafts. Simulated review only. Regression retained.'
        break
      }
      case 6:
        requireThat(
          ['0', '1'].includes(f.decision) && human(f.next),
          'Choose a bounded decision and name the next owner and evidence needed. No live rollout.',
        )
        {
          const { results } = await run(
            { index, change: true },
            stages.slice(0, 2),
          )
          requireThat(
            equal(ids(f.changed), results.audit),
            'The new evidence changes the queue. Recalculate from the original register with the replacement row.',
          )
          a.transfer = {
            change: c.change,
            expected: ids(f.changed),
            observed: results.audit,
          }
          a.disposition = {
            decision: f.decision === '0' ? 'Hold' : 'Simulation accepted',
            next: f.next,
            humanProficiency: 'unassessed',
            externalEffects: [],
          }
        }
        a.pending = f.next
        msg =
          (f.decision === '0'
            ? 'Hold for another review'
            : 'Accept the simulation only') +
          ' · ' +
          f.next
        break
    }
  } catch (e) {
    if (e.message === 'Cyclic plan')
      return record(
        'blocked',
        'Cycle detected before reading. The source cannot depend on the comparison it feeds.',
      )
    return record('blocked', e.message)
  }
  a.facts = f
  a.stage++
  return record('recorded', msg)
}
export function workOrder(
  decision,
  owner,
  deliverable,
  acceptance,
  id,
  override = '',
) {
  return {
    schema: 'workforge/order/1',
    id,
    source: decision.revision,
    objective: decision.objective,
    constraints: decision.constraints,
    decision,
    owner,
    output: {
      default: deliverable,
      override: override || null,
      effective: override.trim() || deliverable,
    },
    acceptance,
    authorization: 'pending human review',
    effects: [],
    mode: 'simulation',
  }
}
export async function replay(saved) {
  requireThat(
    saved?.schema === 'workforge/executive/1' &&
      Array.isArray(saved.events) &&
      saved.events.length <= 100,
    'Invalid history or unsupported revision.',
  )
  let state = begin(saved.index, saved.id)
  for (const e of saved.events) state = await advance(state, e.input)
  requireThat(
    equal(state, saved),
    'The evidence does not replay. Restore the intact checkpoint.',
  )
  return state
}

export function caseList(index, change) {
  const c = cases[index]
  return c.rows
    .map((r) => (change && c.change.row[0] === r[0] ? c.change.row : r))
    .filter(include[index])
    .map((r) => r[0])
    .sort()
    .join(', ')
}
