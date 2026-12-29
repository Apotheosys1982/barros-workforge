import { brief, pathsByStudio } from './brief.js'
import {
  verifyHeld,
  compile,
  roles,
  digest,
  inspect,
  checkAssignment,
} from './review.js'
import { synthesis, synthesisTopic } from './synthesis-ui.js'
import { bindOperations, operations, opsTopic } from './operations.js'
import { cases as sectors } from './executive.js'
import { parseMacro } from '../experimental/reference.ts'
import { interpret, state, stop } from './intelligence.js'
const $ = (s) => document.querySelector(s)
const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (x) => '&#' + x.charCodeAt(0) + ';')
export const spaces = {
  executive: 'Executive Operations Studio',
  synthesis: 'Strategic Synthesis',
  compare: 'Prompt comparison',
  macro: 'Macro Studio',
  vault: 'Operator Vault',
}
export const topics = {
  executive: 'WF-M19',
  synthesis: 'WF-M35',
  compare: 'WF-M02',
  macro: 'WF-M04',
  vault: 'WF-M15',
}
const descriptions = {
  synthesis:
    'Weigh conflicting advice, defend a decision and check its handoff.',
  executive:
    'Lead four specialists through an assignment, a failed claim and an independent review exercise.',
  compare: 'Compare two drafts against the same constraints.',
  macro: 'Create a reusable shortcut without losing the original wording.',
  vault: 'Save, recover and export versioned material on this device.',
}
const storage = 'workforge:vault:1',
  kinds = [
    'Prompt',
    'Macro',
    'Council',
    'Template',
    'Order',
    'Reference',
    'Workflow',
    'Intervention',
  ]
let fields = {},
  result = '',
  vault = [],
  storageFault = false,
  runId = 0
const route = () => location.hash.slice(1)
export const studioId = () =>
  route() === 'synthesis'
    ? synthesisTopic()
    : route() === 'executive'
      ? opsTopic()
      : topics[route()] || 'WF-M01'
function validate(a) {
  if (
    !Array.isArray(a) ||
    a.length > 150 ||
    a.some(
      (x) =>
        !x ||
        Object.keys(x).sort().join() !== 'body,kind,name,revision' ||
        !kinds.includes(x.kind) ||
        !Number.isSafeInteger(x.revision) ||
        x.revision < 1 ||
        typeof x.name !== 'string' ||
        !x.name.trim() ||
        x.name.length > 100 ||
        typeof x.body !== 'string' ||
        !x.body.trim() ||
        x.body.length > 30000,
    )
  )
    throw Error('Invalid vault record or size.')
  if (
    new Set(a.map((x) => JSON.stringify([x.name, x.kind, x.revision]))).size !==
    a.length
  )
    throw Error('Duplicate version.')
  return a
}
try {
  vault = validate(JSON.parse(localStorage.getItem(storage) || '[]'))
} catch {
  storageFault = true
}
function store(next) {
  if (storageFault)
    throw Error(
      'Existing vault unavailable. Clear the unreadable vault before saving.',
    )
  localStorage.setItem(storage, JSON.stringify(validate(next)))
  vault = next
}
function save(kind, name, body) {
  const revision =
    1 +
    Math.max(
      0,
      ...vault
        .filter((x) => x.name === name && x.kind === kind)
        .map((x) => x.revision),
    )
  store([{ kind, name, body, revision }, ...vault])
  return 'Saved ' + kind + ' · ' + name + ' · v' + revision
}
function download(name, body) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(
    new Blob([body], { type: 'text/plain;charset=utf-8' }),
  )
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 10000)
}
const field = (key, label, initial = '', type = 'text') => {
  fields[key] ??= initial
  const val = esc(fields[key])
  return `<label>${esc(label)}${type === 'area' ? `<textarea name="${key}" maxlength="6000">${val}</textarea>` : Array.isArray(type) ? `<select name="${key}">${type.map((x) => `<option ${x === fields[key] ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>` : `<input type="${type}" name="${key}" maxlength="200" value="${val}">`}</label>`
}
const act = (action, text, primary = false) =>
  `<button type="button" class="${primary ? 'primary' : 'outline'}" data-studio="${action}">${text}</button>`
const actions = (...items) =>
  '<div class="actions">' + items.join('') + '</div>'
const say = (text) => {
  const el = $('#message')
  if (el) {
    el.textContent = text
    el.focus()
  }
}
const show = (text) => {
  result = text
  $('#output').textContent = text
  $('#output').hidden = !text
}
const destination = (id) =>
  `<a class="textlink" href="#${id}">${spaces[id]} →</a>`
const lab =
  () => `<p>Use one fictional brief. The comparison shows exactly which requirements survived editing. A textual match cannot establish intent.</p>
 ${field('requirements', 'Required phrases · one per line', 'receiving supervisor\n10 units\n8 units\ndraft only\nask if missing', 'area')}
 <div class="split">${field('a', 'Instruction A', 'Write an email.', 'area')}${field('b', 'Instruction B', 'Write to the receiving supervisor about 10 units ordered and 8 units received. Draft only. Ask if missing information affects the review.', 'area')}</div>
 ${actions(act('diff', 'Compare drafts', true), act('sendMacro', 'Use B in Macro Studio'), act('savePrompt', 'Save B to Vault'))}
 <p>Optional live comparison runs A and B sequentially in the active model. Only use synthetic text.</p>
 <button data-act="ai" class="outline">Local AI settings</button><div id="launch-live" ${state.phase === 'Ready' ? '' : 'hidden'}>${actions(act('live', 'Generate both locally'), act('cancel', 'Cancel and unload'))}</div>`
function macro() {
  return `<p>Give your shortcut a PascalCase name. Each line becomes a directive. The original lines stay with the activation for review.</p>
 <div class="split">${field('name', 'Activation name', 'ReviewIntake')}${field('limit', 'Character limit', '512', 'number')}</div>
 ${field('lines', 'Instructions · one per line', 'Check the current revision.\\nKeep material dissent.\\nDraft only. Ask for human approval.'.replaceAll('\\n', '\n'), 'area')}
 <p id="count"></p>${actions(act('preview', 'Preview expansion', true), act('copy', 'Copy activation'), act('saveMacro', 'Save version'), act('macroExport', 'Export recipe'))}
 <details><summary>Apple text replacement</summary><p>Choose a unique shortcut. In Keyboard settings open Text Replacements and add the reviewed expansion as the phrase. Try it first in a blank note. No shortcut is installed here. Check device limits and conflicts.</p></details>
 <p>PascalCase changes character counts. Token savings are uncertain. The label alone grants no access and carries no instructions unless the receiver has the definition.</p>`
}
export function recipe({ name, lines, limit }) {
  const text = lines.split('\n')
  const units = text.map((line) =>
    (line.match(/[a-zA-Z0-9]+/g) || [])
      .map((x) => x[0].toUpperCase() + x.slice(1))
      .join(''),
  )
  const activation = '@@' + name + ';' + units.join(';')
  const parsed = parseMacro(activation)
  if (!parsed.ok || parsed.name !== name || parsed.units.length !== text.length)
    throw Error('Check PascalCase name and each line. ' + parsed.code)
  if (
    !Number.isInteger(+limit) ||
    +limit < 1 ||
    +limit > 4096 ||
    activation.length > +limit
  )
    throw Error(
      activation.length +
        ' characters. Adjust the limit (1–4096) or revise the text.',
    )
  if (new Set(units).size !== units.length)
    throw Error('Two lines have the same activation. Make each distinct.')
  return { activation, expansion: lines, limit: +limit }
}
function count() {
  if (!$('#count')) return
  try {
    const r = recipe(fields)
    $('#count').textContent =
      r.activation +
      ' · ' +
      r.activation.length +
      ' / ' +
      fields.limit +
      ' characters'
  } catch (e) {
    $('#count').textContent = e.message
  }
}
function vaultView() {
  return `<p>Explicit saves stay in this browser. Import reads a WorkForge JSON backup as text only. Review all contents before reuse.</p>
 ${storageFault ? act('wipe', 'Clear unreadable vault') : ''}
 ${actions(act('backup', 'Export backup', true), act('import', 'Import backup'))}<input hidden type="file" id="restore" accept=".json">
 <div id="records">${
   vault
     .map(
       (
         r,
         i,
       ) => `<details><summary>${esc(r.name)} · ${r.kind} · v${r.revision}</summary><pre>${esc(r.body)}</pre>
 ${actions(act('load:' + i, 'Recover'), act('file:' + i, 'Export'), act('remove:' + i, 'Delete'))}</details>`,
     )
     .join('') || '<p>No saved material yet.</p>'
 }</div>
 <h2>Save an artifact</h2>${field('kind', 'Type', 'Reference', kinds)}${field('title', 'Name') + field('body', 'Reviewed content', '', 'area') + act('store', 'Save new version', true)}`
}
const views = { compare: lab, macro, vault: vaultView }
export function studio() {
  runId++
  result = ''
  const id = route()
  if (id === 'synthesis') return synthesis(download, shareSynthesis)
  if (id === 'executive')
    return (
      '<div class="wrap"><a class="textlink" href="#synthesis">Advanced pathway · Strategic Synthesis →</a></div>' +
      operations()
    )
  return `<section class="wrap page studio"><div class="eyebrow">WorkForge Studios</div>
 <h1>${spaces[id] || 'Interactive studios'}</h1>
 ${brief(pathsByStudio[id])}
 ${
   id === 'studios'
     ? Object.keys(spaces)
         .map(
           (k) =>
             `<a class="entry" href="#${k}"><span><b>${spaces[k]}</b><br>${descriptions[k]}</span>→</a>`,
         )
         .join('')
     : `<div class="workspace"><div class="worknav">${Object.keys(spaces)
         .map(
           (k) =>
             `<a class="${k === id ? 'selected' : ''}" href="#${k}">${spaces[k]}</a>`,
         )
         .join('')}</div>
 <div id="work"><div id="inputs">${views[id]()}</div><p id="message" role="status" tabindex="-1"></p><pre id="output" hidden></pre>
 <a class="textlink" href="#${studioId()}">Read related technique →</a></div></div>`
 }</section>`
}
function refresh() {
  $('#inputs').innerHTML = views[route()]()
  count()
}
document.addEventListener('input', (e) => {
  if (!e.target.closest('#inputs') || !e.target.name) return
  fields[e.target.name] = e.target.value
  invalidate(e.target.name)
  runId++
  show('')
  $('#message').textContent = ''
  count()
})
document.addEventListener('change', async (e) => {
  if (e.target.id !== 'restore' || !e.target.files.length) return
  try {
    const f = e.target.files[0]
    if (f.size > 5000000) throw Error()
    const o = JSON.parse(await f.text())
    if (o.schema !== 'workforge/vault/1') throw Error()
    const items = validate(o.items)
    if (
      confirm(
        'Import ' +
          items.length +
          ' records? Duplicate versions will be rejected.',
      )
    ) {
      store([...items, ...vault])
      refresh()
      say('Backup imported.')
    }
  } catch {
    say(
      'Invalid backup, unavailable storage or duplicate version. Existing records preserved.',
    )
  }
})
document.addEventListener('click', async (e) => {
  const op = e.target.closest('[data-studio]')?.dataset.studio
  if (!op) return
  const [key, i] = op.split(':'),
    r = vault[i],
    f = fields
  try {
    if (['preview', 'copy', 'saveMacro', 'macroExport'].includes(key)) {
      const item = recipe(f),
        body = JSON.stringify(item, null, 2)
      show(item.activation + '\n\n' + item.expansion)
      if (key === 'copy') {
        await navigator.clipboard.writeText(item.activation)
        say('Activation copied.')
      }
      if (key === 'saveMacro') say(save('Macro', f.name, body))
      if (key === 'macroExport') download(f.name + '.json', body)
    }
    if (key === 'diff') {
      const required = f.requirements
        .split('\n')
        .map((x) => x.trim())
        .filter(Boolean)
      if (!required.length || !f.a.trim() || !f.b.trim())
        throw Error('Supply both drafts and at least one requirement.')
      show(
        ['a', 'b']
          .map(
            (k) =>
              k.toUpperCase() +
              '\n' +
              required
                .map(
                  (x) =>
                    (f[k].toLowerCase().includes(x.toLowerCase())
                      ? 'Present · '
                      : 'Review · ') + x,
                )
                .join('\n'),
          )
          .join('\n\n'),
      )
    }
    if (key === 'live') {
      if (state.phase !== 'Ready' || !f.a.trim() || !f.b.trim())
        throw Error('Start local AI and supply two prompts.')
      if (f.a.length > 600 || f.b.length > 600)
        throw Error('Limit each comparison to 600 characters.')
      const rev = ++runId
      let value = 'Generated interpretations · unverified\n'
      for (const k of ['a', 'b']) {
        say('Generating ' + k.toUpperCase())
        const out = await interpret(
          f[k],
          'Answer this fictional exercise. Draft only.',
        )
        if (rev !== runId) return
        value +=
          '\n' +
          k.toUpperCase() +
          ' · ' +
          (out.answer || 'No usable answer') +
          '\n'
        show(value)
      }
      say('Compare each result against your brief.')
    }
    if (key === 'cancel') {
      runId++
      stop()
      say('Stopped.')
    }
    if (
      key === 'sendMacro' &&
      (!f.lines ||
        confirm('Replace the current macro draft with instruction B?'))
    ) {
      f.lines = f.b
      location.hash = 'macro'
    }
    if (key === 'savePrompt') say(save('Prompt', 'Instruction B', f.b))
    if (key === 'backup')
      download(
        'WorkForge-vault.json',
        JSON.stringify({ schema: 'workforge/vault/1', items: vault }),
      )
    if (key === 'import') $('#restore').click()
    if (key === 'wipe' && confirm('Delete unreadable vault?')) {
      localStorage.removeItem(storage)
      storageFault = false
      vault = []
      refresh()
    }
    if (key === 'store') {
      const msg = save(f.kind, f.title, f.body)
      refresh()
      say(msg)
    }
    if (key === 'load') {
      if (r.kind === 'Macro') {
        try {
          const item = JSON.parse(r.body)
          const draft = {
            name: parseMacro(item.activation).name,
            lines: item.expansion,
            limit: item.limit,
          }
          if (recipe(draft).activation !== item.activation) throw Error()
          Object.assign(f, draft)
          location.hash = 'macro'
          return
        } catch {
          /* Handwritten artifacts remain inert text. */
        }
      }
      Object.assign(f, { kind: r.kind, title: r.name, body: r.body })
      refresh()
      $('#inputs textarea').focus()
    }
    if (key === 'file') download('WorkForge-' + r.kind + '.txt', r.body)
    if (key === 'remove' && confirm('Delete this version?')) {
      store(vault.filter((x) => x !== r))
      refresh()
      say('Version deleted.')
    }
    if (workflowActions[key]) await workflowActions[key]()
  } catch (err) {
    say(err.message)
  }
})
const workflowActions = Object.create(null)
export function mounted() {
  count()
}

import { stringify, parse } from 'yaml'
Object.assign(spaces, {
  council: 'Council Studio',
  configuration: 'Configuration Studio',
})
Object.assign(topics, { council: 'WF-M31', configuration: 'WF-M12' })
Object.assign(descriptions, {
  council: 'Compare perspectives and preserve material dissent.',
  configuration: 'Convert a reviewed decision into a validated YAML draft.',
})
const panels = {
  Strategic: [
    'Strategy | Compare alternatives | Objective fit',
    'Adoption | Examine usability | Staff feedback',
  ],
  Commercial: [
    'Buyer | Test buyer value | Confirmed need',
    'Claims | Check promises | Evidence for each claim',
  ],
  Technical: [
    'Reliability | Test failure recovery | Recovery record',
    'Accessibility | Test keyboard flow | Observed focus order',
  ],
  Joint: [
    'Strategy | Rank options | Objective fit',
    'Commercial | Review claims | Source for each promise',
    'Technical | Test feasibility | Repeatable checks',
  ],
  Adversarial: [
    'Red team | Break the premise | Counterexample',
    'Evidence | Challenge rebuttal | Independent source',
  ],
  Acceptance: [
    'Reviewer | Compare requirements | Recovered artifact',
    'Control | Test regressions | Negative case',
  ],
  Custom: [
    'First role | Define duty | Required evidence',
    'Second role | Define duty | Required evidence',
  ],
}
const need = (value, msg) => {
  if (!value?.trim()) throw Error(msg)
  return value
}
let roster, verdict, order
function council() {
  return `<a class="textlink" href="#synthesis">Compare three responses in Strategic Synthesis →</a><p>Simulated perspectives, written by you. Separate model calls may still share assumptions. Independent review requires separate examination of the evidence. A measurement supports only the behavior observed.</p>
 ${field('objective', 'Objective', 'Improve intake at a fictional repair shop.', 'area')}
 ${field('constraints', 'Controlling constraints', 'Use fictional records only. No automatic replies. Preserve human review.', 'area')}
 ${field('revision', 'Source revision', 'intake-r2')}
 ${field('panel', 'Council configuration', 'Joint', Object.keys(panels))}
 ${field('roles', 'One role per line · Name | Responsibility | Evidence', panels.Joint.join('\n'), 'area')}
 ${act('convene', 'Convene panel', true)}
 ${
   roster
     ? `<h2>Individual assessments</h2>${roster.map(([name, duty, proof], i) => field('view' + i, name + ' · ' + duty + ' · ' + proof, '', 'area')).join('')}
 ${act('collect', 'Record initial assessments', true)}
 ${
   fields.initial
     ? `<h2>Cross-examination</h2>
 ${field('challenge', 'Counterargument and evidence needed', '', 'area')}
 ${field('dissent', 'Material disagreement or explicit absence', '', 'area')}
 ${field('resolution', 'Collective verdict and rationale', '', 'area')}
 ${field('next', 'Proposed next action')}
 ${actions(act('resolve', 'Review verdict', true), act('councilMacro', 'Export activation'), act('councilSave', 'Save council'), act('configure', 'Configure order →'))}`
     : ''
 }`
     : ''
 }`
}
function invalidate(k) {
  if (
    ['queue', 'executor', 'reviewer', 'escalation', 'permission'].includes(k) &&
    assignment
  ) {
    assignment = null
    resetPacket()
    const el = $('[name="' + k + '"]'),
      pos = el.selectionStart
    refresh()
    const next = $('[name="' + k + '"]')
    next.focus()
    if (pos !== null) next.setSelectionRange(pos, pos)
  }
  if (['received', 'receivedSource'].includes(k) && review) {
    review = null
    const el = $('[name="' + k + '"]'),
      pos = el.selectionStart
    refresh()
    const next = $('[name="' + k + '"]')
    next.focus()
    next.setSelectionRange(pos, pos)
  }
  if (route() === 'configuration' && order) $('#inputs a')?.remove()

  if (['objective', 'constraints', 'revision', 'panel', 'roles'].includes(k)) {
    if (k === 'panel') fields.roles = panels[fields.panel].join('\n')
    if (roster || k === 'panel') {
      roster = null
      fields.initial = null
      verdict = null
      order = null
      for (let i = 0; i < 8; i++) delete fields['view' + i]
      for (const name of ['challenge', 'dissent', 'resolution', 'next'])
        delete fields[name]
      if (k === 'panel') refresh()
      else {
        const pos = $('[name="' + k + '"]').selectionStart
        refresh()
        const el = $('[name="' + k + '"]')
        el.focus()
        el.setSelectionRange(pos, pos)
      }
    }
  }
  if (k.startsWith('view') && fields.initial) {
    const pos = $('[name="' + k + '"]').selectionStart
    fields.initial = null
    verdict = null
    order = null
    for (const name of ['challenge', 'dissent', 'resolution', 'next'])
      delete fields[name]
    refresh()
    const next = $('[name="' + k + '"]')
    next.focus()
    next.setSelectionRange(pos, pos)
  }
  if (['challenge', 'dissent', 'resolution', 'next'].includes(k)) verdict = null
  if (['council', 'configuration'].includes(route())) order = null
}
function compileOrder() {
  if (verdict?.held)
    throw Error('Return to Synthesis to revise this held draft.')
  if (!verdict) throw Error('Review a council verdict first.')
  const { owner, deliverable, override, check } = fields
  for (const x of [owner, deliverable, check])
    need(x, 'Owner, output and acceptance check are required.')
  return compile(
    verdict,
    owner,
    deliverable,
    check,
    'WF-' + crypto.randomUUID(),
    override,
  )
}
let frozenHold
function requireOrder() {
  if (!order || !verdict)
    throw Error('Compile a current order before continuing.')
  verifyHeld(order, order.obj.id.startsWith('SYN-') ? frozenHold : null)
  return order
}
function configuration() {
  return verdict
    ? `<p>Review the inherited decision. Set defaults and optional overrides. Only the output format can be overridden.</p>
 <aside>${esc(verdict.objective)}<p>${esc(verdict.constraints)}</p><b>${esc(verdict.resolution)}</b></aside>
 ${field('owner', 'Proposed owner', 'Drafting specialist')}
 ${field('deliverable', 'Default deliverable', 'Internal memo')}
 ${field('override', 'Optional format override')}
 ${field('check', 'Acceptance criteria', verdict.next, 'area')}
 ${actions(act('compile', 'Validate & preview YAML', true), act('yaml', 'Export YAML'), act('saveOrder', 'Save order'))}
 ${order && spaces.orchestration ? destination('orchestration') : ''}`
    : `<p>Start with an objective, constraints and a council verdict. Editing the decision invalidates the draft. Compilation never grants authorization.</p>${destination('council')}`
}
Object.assign(views, { council, configuration })
Object.assign(workflowActions, {
  convene() {
    for (const k of ['objective', 'constraints', 'revision'])
      need(fields[k], 'Provide the objective, constraints and source revision.')
    roster = roles(fields.roles)
    fields.initial = null
    verdict = null
    refresh()
    $('[name=view0]').focus()
  },
  collect() {
    fields.initial = roster.map(([role, duty, evidence], i) => ({
      role,
      duty,
      evidence,
      analysis: need(
        fields['view' + i],
        'Each role needs a finding before joint review.',
      ),
    }))
    refresh()
    $('[name=challenge]').focus()
  },
  resolve() {
    const {
      objective,
      constraints,
      revision,
      panel,
      initial,
      challenge,
      dissent,
      resolution,
      next,
    } = fields
    for (const x of [challenge, dissent, resolution, next])
      need(x, 'Record the challenge, dissent, verdict and next step.')
    verdict = {
      objective,
      constraints,
      revision,
      panel,
      initial,
      challenge,
      dissent,
      resolution,
      next,
      independentReviews: 0,
    }
    show(JSON.stringify(verdict, null, 2))
    say('Verdict recorded for review. No action taken.')
  },
  configure() {
    if (!verdict) throw Error('Review the current verdict first.')
    location.hash = 'configuration'
  },
  councilMacro() {
    if (!verdict) throw Error('Review the current verdict first.')
    const body = recipe({
      name: 'CouncilReview',
      lines:
        'Load brief\nRecord individual findings\nChallenge evidence\nPreserve material dissent\nDraft order\nAwait human review',
      limit: 512,
    })
    download(
      'CouncilReview.json',
      JSON.stringify({ ...body, configuration: verdict }, null, 2),
    )
  },
  councilSave() {
    if (!verdict) throw Error('Review the current verdict first.')
    say(
      save(
        'Council',
        fields.panel + ' review',
        JSON.stringify(verdict, null, 2),
      ),
    )
  },
  compile() {
    order ??= compileOrder()
    if (assignment?.id === order.obj.id) {
      show(order.yaml)
      return
    }
    assignment = null
    resetPacket()
    delete fields.artifact
    fields.executor = order.obj.owner
    fields.permission = 'Hold'
    refresh()
    show(order.yaml)
    say('Validated YAML · draft only. No execution rights.')
  },
  yaml() {
    download('work-order.yaml', requireOrder().yaml)
  },
  saveOrder() {
    say(save('Order', fields.revision, requireOrder().yaml))
  },
})

Object.assign(spaces, {
  orchestration: 'Orchestration Studio',
  verification: 'Verification Studio',
})
Object.assign(topics, { orchestration: 'WF-M22', verification: 'WF-M36' })
Object.assign(descriptions, {
  orchestration:
    'Assign a fictional work item and assemble a versioned handoff.',
  verification:
    'Inspect a recovered artifact, dispute claims and record prevention.',
})
let queue = [],
  review,
  packet,
  assignment
const events = () => queue.filter((x) => x.id === order?.obj.id)
const log = (event, details) =>
  queue.push({ id: order.obj.id, event, at: new Date().toISOString(), details })
const history = () =>
  `<details><summary>Work item history · ${events().length} events</summary>${events()
    .map(
      (x) =>
        `<p>${esc(x.event)} · ${esc(x.at)}</p><pre>${esc(JSON.stringify(x.details, null, 2))}</pre>`,
    )
    .join('')}</details>`
const ref = () =>
  `<aside><b>${esc(order.obj.source)} · Simulation only</b>${order.obj.claims ? '<p>Untrusted evidence · all claims held. No execution authority.</p>' : ''}<p>${esc(order.obj.objective)}</p><p>${esc(order.obj.constraints)}</p>${esc(order.obj.acceptance)}</aside>`
function orchestration() {
  return `<p>Plan a handoff without calling another agent. The mock inbox holds one work item and its events for this session.</p>
 <details><summary>Map the roles to your tools</summary><p>The executive directs and accepts. The strategy lead researches options. The review operator, a specialized managed assistant, handles authorized commercial drafts. Other managed agents keep bounded charters. The engineer handles authorized engineering. GitHub and the review queue hold review packages. The Intervention Ledger connects failures with reusable controls.</p><p>A different assistant, GitLab issue and reviewed procedure library can fill similar roles only if access, revision recovery, visibility and approval boundaries survive. A role title never grants access.</p></details>
 ${
   !order
     ? `<p>Begin with a council and compile a draft order.</p>${destination('council')}`
     : `${ref()}${field('queue', 'Shared workspace', 'Mock issue and evidence store')}
 ${field('executor', 'Draft owner', order.obj.owner)}
 ${field('reviewer', 'Reviewer role', 'Quality reviewer')}
 ${field('escalation', 'Human escalation owner', 'Operations lead')}
 ${field('permission', 'Simulation scope', 'Hold', ['Hold', 'Draft only', 'Send externally'])}
 <p>Input · current order and synthetic material only. Output · ${esc(order.obj.output.effective)}. Require the order ID, revision, artifact and digest before review.</p>
 ${act('assign', 'Check simulated handoff', true)}
 ${
   assignment?.id === order.obj.id
     ? `<h2>Produce a fictional result</h2><p>Act as the draft owner. Write the deliverable below. Include the restrictions verbatim on the final line so the reviewer can check their preservation.</p>
 ${field('artifact', 'Synthetic artifact', '', 'area')}
 ${actions(act('pack', 'Stage evidence package', true), destination('verification'))}`
     : ''
 }${history()}`
 }`
}
function verification() {
  if (!order || packet?.id !== order.obj.id)
    return `<p>Recover the simulated package from the shared work item. No current evidence is available.</p>${destination('orchestration')}`
  return `${ref()}<p>Compare the recovered content with this frozen manifest. Try changing a byte or source revision. Matching hashes establish byte agreement only.</p>
 <pre>${esc(JSON.stringify(packet.manifest, null, 2))}</pre>
 ${field('receivedSource', 'Recovered source revision', packet.manifest.source)}
 ${field('received', 'Recovered artifact', packet.artifact, 'area')}
 ${actions(act('verify', 'Check evidence', true), act('recover', 'Recover staged copy'))}
 ${
   review
     ? `<aside>${esc(review.status)}<p>${esc(review.findings.join(' · '))}</p></aside>
 ${field('finding', 'Reviewer assessment against the original directive', '', 'area')}
 ${field('correction', 'Correction or residual limitation')}
 ${field('policy', 'Preventive rule')}
 ${field('test', 'Regression case and expected result')}
 ${actions(act('intervene', 'Capture intervention', true), act('report', 'Export BLACKBOX'), destination('orchestration'))}`
     : ''
 }
 ${history()}`
}
Object.assign(views, { orchestration, verification })
function resetPacket() {
  packet = null
  review = null
  for (const k of [
    'receivedSource',
    'received',
    'finding',
    'correction',
    'policy',
    'test',
  ])
    delete fields[k]
}
Object.assign(workflowActions, {
  assign() {
    const { obj } = requireOrder()
    const {
      queue: workspace,
      executor,
      reviewer,
      escalation,
      permission,
    } = fields
    for (const k of [workspace, executor, reviewer, escalation])
      need(k, 'All handoff roles and workspace are required.')
    checkAssignment(permission, executor, reviewer)
    assignment = {
      id: obj.id,
      workspace,
      executor,
      reviewer,
      escalation,
      permission,
      inputs: [obj.source],
      output: obj.output.effective,
    }
    log('Simulated assignment', assignment)
    refresh()
    say('Draft only. No external action.')
  },
  async pack() {
    const { obj } = requireOrder()
    if (assignment?.id !== obj.id) throw Error('Assignment missing.')
    const artifact = need(fields.artifact, 'Enter the simulated result first.')
    const sha256 = await digest(artifact)
    if (
      assignment?.id !== obj.id ||
      fields.artifact !== artifact ||
      order?.obj.id !== obj.id
    )
      throw Error('Inputs changed. Retry.')
    resetPacket()
    packet = {
      id: obj.id,
      artifact,
      ...(obj.untrustedDraft ? { heldOrder: structuredClone(obj) } : {}),
      manifest: {
        id: obj.id,
        source: obj.source,
        version: events().filter((x) => x.event === 'Package').length + 1,
        sha256,
        bytes: new TextEncoder().encode(artifact).length,
      },
    }
    log('Package', packet)
    location.hash = 'verification'
  },
  recover() {
    fields.received = packet.artifact
    fields.receivedSource = packet.manifest.source
    review = null
    refresh()
    say('Staged copy restored. Recheck required.')
  },
  async verify() {
    const { obj } = requireOrder()
    const { received, receivedSource } = fields,
      staged = packet
    const actual = await digest(received)
    if (
      packet !== staged ||
      fields.received !== received ||
      fields.receivedSource !== receivedSource ||
      order?.obj.id !== obj.id
    )
      throw Error('Evidence changed. Retry.')
    const findings = inspect(obj, packet, receivedSource, actual, received)
    const status =
      obj.untrustedDraft && !findings.length
        ? 'File comparison complete. All claims held for independent review.'
        : findings.length
          ? 'Hold for correction'
          : 'Mechanical checks passed. Human review pending.'
    review = {
      status,
      findings,
      actual,
      receivedSource,
      version: packet.manifest.version,
    }
    log('Review', review)
    refresh()
    say(status + ' ' + findings.join(' · '))
  },
  intervene() {
    const { finding, correction, policy, test } = fields
    for (const x of [finding, correction, policy, test])
      need(x, 'Provide assessment, correction, prevention and regression.')
    const record = {
      order: order.obj.id,
      ...(order.obj.untrustedDraft ? { heldOrder: order.obj } : {}),
      source: order.obj.source,
      review,
      finding,
      correction,
      policy,
      test,
      owner: assignment.escalation,
      status: 'Proposed for human review',
      independentReviews: 0,
    }
    const msg = save(
      'Intervention',
      order.obj.source,
      JSON.stringify(record, null, 2),
    )
    log('Intervention', record)
    refresh()
    say(msg + '. Revise the artifact in Orchestration and stage a new version.')
  },
  report() {
    download(
      'WorkForge-BLACKBOX.json',
      JSON.stringify(
        {
          type: 'simulation',
          order: order.obj,
          events: events(),
          executed: false,
          accepted: false,
          independentReviews: 0,
        },
        null,
        2,
      ),
    )
  },
})

bindOperations((dest, a) => {
  if (
    !confirm(
      'Copy this simulation into ' +
        spaces[dest] +
        '? This replaces the destination draft. Council and order changes also clear the previous staged workflow.',
    )
  )
    return
  const f = a.facts,
    c = sectors[a.index]
  if (dest === 'macro') {
    fields.name = 'ReviewExceptions'
    fields.lines = [
      f.objective,
      c.source,
      c.task,
      a.order.constraints,
      c.result,
    ]
      .map((x) => x.replaceAll(/\s+/g, ' '))
      .join('\n')
  } else {
    clearStaged()
    Object.assign(fields, {
      panel: 'Joint',
      objective: f.objective,
      constraints: 'Fictional records only. Draft only. No external changes.',
      revision: c.source,
    })
    if (dest === 'orchestration') {
      const obj = structuredClone(a.order)
      obj.authorization = 'pending human review'
      verdict = obj.decision
      order = { obj, yaml: stringify(obj, { lineWidth: 0 }) }
      Object.assign(fields, {
        queue: f.ticket || 'Simulation inbox',
        executor: f.agent1,
        reviewer: f.agent3,
        escalation: 'Human executive',
        permission: 'Hold',
        artifact: JSON.stringify(a.receipt) + '\n' + obj.constraints,
      })
    }
  }
  location.hash = dest
})

function clearStaged() {
  for (const k of [
    'initial',
    'challenge',
    'dissent',
    'resolution',
    'next',
    'roles',
    'artifact',
    'override',
    'queue',
    'executor',
    'reviewer',
    'escalation',
    'permission',
    'owner',
    'deliverable',
    'check',
  ])
    delete fields[k]
  for (let i = 0; i < 8; i++) delete fields['view' + i]
  roster = null
  verdict = null
  order = null
  assignment = null
  resetPacket()
}
function shareSynthesis(dest, session) {
  if (dest === 'retire') {
    if (order?.obj.id.startsWith('SYN-')) clearStaged()
    return
  }
  if (
    !confirm(
      'Copy fictional content into ' +
        spaces[dest] +
        '? This replaces the destination draft. No message is sent.',
    )
  )
    return
  if (dest === 'compare') {
    if (session.packet.length > 6000)
      throw Error('Shorten the brief before copying to prompt comparison.')
    Object.assign(fields, {
      a: session.data[0].question,
      b: session.packet,
      requirements: [
        session.data[0].constraints,
        session.data[0].stop,
        'Draft only',
      ].join('\n'),
    })
  } else {
    clearStaged()
    verifyHeld(session.order, session.order.yaml)
    frozenHold = session.order.yaml
    order = structuredClone(session.order)
    const obj = order.obj
    verdict = {
      held: true,
      objective: obj.objective,
      constraints: obj.constraints,
      revision: obj.source,
      resolution: 'Held for independent review',
      review: { reviewer: 'Independent reviewer' },
      brief: { owner: 'Human coordinator' },
      claims: obj.claims,
    }
    Object.assign(fields, {
      queue: 'Simulation inbox',
      objective: obj.objective,
      constraints: obj.constraints,
      revision: obj.source,
      executor: obj.owner,
      reviewer: verdict.review.reviewer,
      escalation: verdict.brief.owner,
      permission: 'Hold',
      artifact: order.yaml + '\n' + obj.constraints,
    })
  }
  location.hash = dest
}
