import {
  schema,
  uid,
  now,
  validId,
  validDate,
  esc,
  hash,
  fileText,
  download,
  plain,
  reject,
  requireShape,
} from './shared.js'
import { validateProject, currentEvidence } from './project-model.js'
import { roles } from './learn-paths.js'
import { validateNote } from './learn-notes.js'
import { findModule } from '../module-guide.js'
import { passages } from '../passage.js'
import { validatePlan, planText } from './plan.js'
import { validateScenario } from './scenarios.js'

const groups = {
  projects: 'Projects and their complete history',
  notes: 'Notebook',
  plans: 'Adoption plans',
  scenarios: 'Simulation records',
}
const kinds = Object.keys(groups)
const max = 5000000
const bounded = (t) => {
  if (new TextEncoder().encode(t).length > max)
    reject('Select fewer items. A personal file can contain up to 5 MB.')
}
export async function validatePersonal(data) {
  requireShape(data, ['schema', 'role', 'lesson', 'section', 'active', ...kinds])
  if (
    data.schema !== schema ||
    !(data.role === '' || roles.some((r) => r.id === data.role)) ||
    !plain(data.lesson, 40) ||
    !findModule(data.lesson) ||
    !plain(data.section, 150) ||
    (data.section && !passages(data.lesson).some((i) => i.id === data.section))
  )
    reject('Check the file version, learning path and lesson references.')
  const ids = new Set()
  const record = (id) => {
    if (!validId(id) || ids.has(id)) reject('Missing or duplicate record identity.')
    ids.add(id)
  }
  for (const kind of kinds) {
    if (!Array.isArray(data[kind]) || data[kind].length > 300)
      reject('Use up to 300 records of each type.')
    for (const item of data[kind]) {
      record(item.id)
      await {
        projects: validateProject,
        notes: validateNote,
        plans: validatePlan,
        scenarios: validateScenario,
      }[kind](item)
      if (kind === 'projects') for (const row of [...item.artifacts, ...item.evidence]) record(row.id)
    }
  }
  if (data.active !== '' && !data.projects.some((p) => p.id === data.active))
    reject('The active project is missing.')
}
function select(data, selection) {
  const { team, ...part } = data
  for (const k of kinds) part[k] = data[k].filter((i) => selection.has(i.id))
  if (!part.projects.some((p) => p.id === part.active)) part.active = part.projects[0]?.id || ''
  if (!kinds.some((k) => part[k].length)) reject('Choose at least one item to include.')
  return part
}
async function manifest(personal) {
  const records = []
  for (const group of kinds)
    for (const entry of personal[group])
      records.push({ group, id: entry.id, sha256: await hash(JSON.stringify(entry)) })
  return records
}
export async function makeBundle(data, selection) {
  const personal = select(data, selection)
  bounded(JSON.stringify(personal))
  await validatePersonal(personal)
  const body = {
    schema,
    kind: 'personal',
    id: uid(),
    exportedAt: now(),
    manifest: await manifest(personal),
    personal,
  }
  const text = JSON.stringify({ ...body, sha256: await hash(JSON.stringify(body)) })
  bounded(text)
  return text
}
export async function unpack(text) {
  bounded(text)
  const bundle = JSON.parse(text)
  requireShape(bundle, ['schema', 'kind', 'id', 'exportedAt', 'manifest', 'personal', 'sha256'])
  const { sha256, ...body } = bundle
  if (
    body.schema !== schema ||
    body.kind !== 'personal' ||
    !validId(body.id) ||
    !validDate(body.exportedAt) ||
    !Array.isArray(body.manifest) ||
    !body.manifest.length ||
    body.manifest.length > 1200
  )
    reject('Choose a WorkForge personal portfolio v1.')
  if ((await hash(JSON.stringify(body))) !== sha256)
    reject('File integrity check failed. Return to your saved original.')
  await validatePersonal(body.personal)
  if (JSON.stringify(await manifest(body.personal)) !== JSON.stringify(body.manifest))
    reject('The manifest is inconsistent.')
  return body.personal
}
export function merge(local, incoming) {
  const taken = new Set(kinds.flatMap((k) => local[k].map((r) => r.id)))
  if (kinds.some((k) => incoming[k].some((r) => taken.has(r.id))))
    reject('This workspace already contains one of these items. No copy was added.')
  const additional = Object.fromEntries(kinds.map((k) => [k, [...incoming[k], ...local[k]]]))
  return { ...incoming, ...additional, active: incoming.active || local.active, team: local.team }
}
const fence = (t) => {
  const x = String(t),
    m = '`'.repeat(Math.max(3, ...Array.from(x.matchAll(/`+/g), (r) => r[0].length + 1)))
  return m + '\n' + x + '\n' + m
}
function heading(i) {
  return (
    i.objective ||
    i.workflow ||
    i.body?.slice(0, 80) ||
    i.caseId + ' · ' + i.events?.length + ' decisions'
  )
}
export function summary(data, selection) {
  const part = select(data, selection)
  const out = [
    '# WorkForge · Evidence portfolio',
    'Learning record only. A replay checks behavior. Review labels are supplied locally and are not identity verification or accreditation.',
    'Path · ' + (roles.find((r) => r.id === part.role)?.title || 'Manual') + ' · Lesson ' + part.lesson,
  ]
  for (const p of part.projects) {
    out.push(
      '## Project · revision ' + p.revision,
      fence(p.objective),
      'Lessons · ' + p.linkedModuleIds.join(', '),
      'Current evidence records · ' + currentEvidence(p).length,
    )
    for (const b of p.revisions)
      out.push(
        '### Brief ' + b.revision + ' · ' + b.updatedAt,
        fence(
          [
            b.objective,
            ...b.constraints,
            ...b.steps,
            b.content,
            b.expected,
            b.trigger,
            b.reference,
          ].join('\n'),
        ),
      )
    for (const a of p.artifacts) {
      out.push('### ' + a.type + ' · ' + a.timestamp, fence(a.content), 'SHA-256 · ' + a.sha256)
      for (const r of p.evidence.filter((e) => e.artifactId === a.id))
        out.push(
          fence(
            [r.checkKind, r.criterionId, r.status, r.rationale, r.reviewerLabel, r.timestamp].join(
              ' · ',
            ),
          ),
        )
    }
  }
  for (const n of part.notes)
    out.push(
      '## Note · ' + n.moduleId,
      fence(n.body),
      fence([n.projectId, ...n.tags, ...n.sourceRefs.map((r) => r.id + ' ' + r.digest)].join(' · ')),
    )
  for (const p of part.plans) out.push('## Trial', fence(planText(p)))
  for (const s of part.scenarios)
    out.push(
      '## Synthetic exercise · ' + s.caseId,
      fence(
        s.events
          .map((e) => [e.timestamp, e.choice, e.reason, e.answer, e.observer, e.state].join(' · '))
          .join('\n'),
      ),
    )
  return out.join('\n\n')
}
export function render({ data, backup }) {
  return `<p class="ul-kicker">Private workspace · Personal export</p><h1 class="ul-title">Keep the evidence.</h1>
 <p class="ul-lead">Take your work to another browser, or prepare a readable record for review. A passing check says what ran. It cannot certify your judgment.</p>
 ${backup ? '<div class="ul-card"><h2>Previous workspace saved</h2><p>Undo replaces the personal work since your import. Keep removes only the rollback snapshot.</p><div class="ul-actions"><button data-undo>Undo import</button><button data-keep>Keep imported work</button></div></div>' : ''}
 <section class="ul-section"><h2>Choose what to include</h2>
 <p>Each project includes original and revised instructions, drafts, exact artifacts and review records. Check earlier revisions for private information. Your path, lesson, source and link IDs travel too. Omitted records stay here. Chats and facilitator data stay separate.</p>
 ${kinds.map((k) => (data[k].length ? `<fieldset><legend>${groups[k]}</legend>${data[k].map((i) => `<label class="ul-row"><input type="checkbox" value="${i.id}" name="include"> ${esc(heading(i))}</label>`).join('')}</fieldset>` : '')).join('')}
 ${kinds.some((k) => data[k].length) ? `<div class="ul-actions"><button data-all>Choose all</button><button data-portfolio="preview">Preview record</button><button data-portfolio="json" class="ul-primary">Save restorable JSON</button><button data-portfolio="md">Save Markdown</button><button data-portfolio="print">Print</button></div><pre id="ul-print" hidden></pre>` : '<a class="ul-button" href="#studio/project">Start a project</a>'}
 </section>
 <section class="ul-section"><h2>Restore a personal file</h2><p>Choose a WorkForge portfolio JSON file up to 5 MB. We’ll check its manifest and replay its checks before adding records. Duplicate items are refused. Imported labels do not prove who wrote the review.</p>
 <label>Choose portfolio<input type="file" id="ul-restore" accept=".json,application/json"></label><div id="ul-preview"></div></section>
 <details><summary>Storage and removal</summary><p>Saved only in this browser profile. Clearing site data can erase local records. Export first. This control removes learning projects, scenarios, plans, notes and any import backup. Facilitator records, archived conversations and model files have their own controls.</p><button data-clear-desk>Erase personal workspace</button></details>`
}
export function bind(ctx) {
  const { root, data } = ctx
  const $ = (s) => root.querySelector(s)
  const list = () => [...root.querySelectorAll('[name=include]')]
  const run = (fn) => async () => {
    try {
      await fn()
    } catch (e) {
      ctx.flash(
        e instanceof SyntaxError ? 'This file is not valid JSON. No changes were made.' : e.message,
      )
    }
  }
  if ($('[data-all]'))
    $('[data-all]').onclick = () => {
      const checked = !list().every((el) => el.checked)
      list().forEach((el) => (el.checked = checked))
      $('#ul-print').hidden = true
    }
  for (const el of list()) el.onchange = () => ($('#ul-print').hidden = true)
  for (const btn of root.querySelectorAll('[data-portfolio]'))
    btn.onclick = run(async () => {
      const selection = new Set(
        list()
          .filter((el) => el.checked)
          .map((el) => el.value),
      )
      const option = btn.dataset.portfolio
      if (option === 'json')
        return download(
          'workforge-portfolio.json',
          await makeBundle(data, selection),
          'application/json',
        )
      const text = summary(data, selection)
      if (option === 'md') return download('workforge-portfolio.md', text, 'text/markdown')
      const el = $('#ul-print')
      el.hidden = false
      el.textContent = text
      if (option === 'print') {
        const paper = document.createElement('pre')
        paper.id = 'ul-paper'
        paper.textContent = text
        document.body.append(paper)
        try {
          window.print()
        } finally {
          paper.remove()
        }
      }
    })
  $('#ul-restore').onchange = run(async () => {
    const slot = $('#ul-preview')
    slot.replaceChildren()
    const file = $('#ul-restore').files[0]
    if (!file) return
    const incoming = await unpack(await fileText(file, max))
    const combined = merge(data, incoming)
    if (ctx.backup) reject('Keep or undo the previous import first.')
    if (file !== $('#ul-restore').files[0]) return
    slot.innerHTML =
      '<p>Checks passed. Add ' +
      incoming.projects.length +
      ' projects, ' +
      incoming.notes.length +
      ' notes, ' +
      incoming.scenarios.length +
      ' simulations and ' +
      incoming.plans.length +
      ' plans? The imported path and lesson will open here. A rollback copy will stay on this device.</p><ul>' +
      kinds.flatMap((k) => incoming[k].map((i) => '<li>' + esc(heading(i)) + '</li>')).join('') +
      '</ul><button class="ul-primary">Restore selected file</button>'
    slot.querySelector('button').onclick = run(async () =>
      ctx.save(combined, 'Portfolio restored. Open your workspace to continue.', true, 'backup'),
    )
  })
  if (ctx.backup) {
    $('[data-undo]').onclick = run(() => {
      if (confirm('Restore the personal workspace from before import? Later edits will be lost.'))
        return ctx.save({}, 'Previous workspace restored.', true, 'undo')
    })
    $('[data-keep]').onclick = run(() => ctx.save({}, 'Rollback snapshot removed.', true, 'discard'))
  }
  $('[data-clear-desk]').onclick = run(() => {
    if (confirm('Erase all personal studio records and rollback data from this browser?'))
      return ctx.save({}, 'Personal workspace removed.', true, 'clear')
  })
}
