import { setupPaths, plainText } from './keyboard-guide.js'
import {
  keyboardRecipe,
  keyboardDraft,
  keyboardSchema,
  readPhrase,
  readTrigger,
  readCurrent,
  recoverKeyboard,
} from './macro-recipe.js'
import { macroLessons } from './macro-lessons.js'
import { brief } from './brief.js'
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
    'Lead four specialists through an assignment, a failed claim and an independent review.',
  compare: 'Compare two drafts against the same constraints.',
  macro:
    'Try a full keyboard Phrase, add today’s request and review the expanded draft.',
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
  showRecipe = false,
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
 ${actions(act('diff', 'Compare drafts', true), act('sendMacro', 'Use B in the app recipe editor'), act('savePrompt', 'Save B to Vault'))}
 <p>Optional live comparison accepts up to 600 characters per draft and runs each in the active model. Use fictional text. For longer instructions, compare the wording above or <a class="textlink" href="#macro">preview and export a complete Phrase</a>.</p>
 <button data-act="ai" class="outline">Local AI settings</button><div id="launch-live" ${state.phase === 'Ready' ? '' : 'hidden'}>${actions(act('live', 'Generate both locally'), act('cancel', 'Cancel and unload'))}</div>`
const phoneExamples = {
  'WF-M04': 'Podcast outline',
  'WF-M06': 'Evidence review',
  'WF-M39': 'Simulated council',
}
function macro() {
  const sample = macroLessons['WF-M04'].example
  fields.trigger ??= sample.trigger
  fields.phrase ??= sample.phrase
  fields.today ??= sample.today
  const area = (
    key,
    label,
    rows,
  ) => `<label>${label}<textarea name="${key}" rows="${rows}" spellcheck="false" autocapitalize="off" autocorrect="off">
${esc(fields[key])}</textarea></label>`
  return `<p>${esc(plainText)}</p>
 <p>Save the procedure as <b>Phrase</b> and a short trigger like <code>/outline</code> or <code>@@Outline</code> as <b>Shortcut</b>. Your keyboard may offer the full text as a suggestion when you type the trigger.</p>
 <p>In <code>ReadTheNotes;FlagMissingFacts</code>, capital letters show where each word begins. The semicolon separates two instructions. In ordinary language you’re asking the assistant to read the notes and point out what’s missing.</p>
 ${actions(...Object.entries(phoneExamples).map(([id, label]) => act('samplePhrase:' + id, label)))}
 <p id="phrase-source"></p>
 <h2>What your keyboard remembers</h2>
 <p>Try the example or paste your own. The Phrase can hold a detailed 1,100–1,500 character procedure. Use the length your task needs. WorkForge keeps the wording you enter.</p>
 <label>Shortcut · type this on your phone<input name="trigger" spellcheck="false" autocapitalize="off" autocorrect="off" value="${esc(fields.trigger)}"></label>
 ${actions(act('copyTrigger', 'Copy Shortcut'), act('downloadTrigger', 'Download Shortcut'))}
 <p role="status" id="trigger-status"></p>
 ${area('phrase', 'Phrase · the full reusable instructions', 10)}
 <p id="phrase-count"></p>
 ${actions(act('copyPhrase', 'Copy Phrase', true), act('downloadPhrase', 'Download Phrase'), act('savePhrase', 'Save version to Vault'))}
 <p role="status" id="phrase-status"></p>
 <details><summary>Optional setup on iPhone and Android keyboards</summary>
 ${setupPaths.map((path) => '<p>' + esc(path) + '</p>').join('')}
 <p>Menus and capacity vary. Compare every step in a blank note. If any words are lost, paste the full saved Phrase manually.</p></details>
 <p>Saving a version in the <a class="textlink" href="#vault">Operator Vault</a> stores only these two fields in this browser. You set up the phone yourself.</p>
 <h2>What changes each time</h2>
 <p>Keep names, dates, current facts and the result you want today separate. Change one detail below and check that the reusable Phrase stays the same. Use fictional details here.</p>
 ${area('today', 'Today’s request · added after expansion', 4)}
 ${actions(act('copyCurrent', 'Copy current request'), act('downloadCurrent', 'Download current request'))}
 <p role="status" id="current-status"></p>
 <h3>Draft for your chosen assistant</h3>
 <pre id="phone-preview"></pre>
 ${actions(act('copyDraft', 'Copy combined draft'), act('downloadDraft', 'Download combined draft'))}
 <p role="status" id="draft-status"></p>
 <p>The combined draft includes today’s details. Check for private information before sharing it. Nothing here installs a shortcut, sends a message or grants permission.</p>
 <hr>
 <h2 tabindex="-1" id="app-recipe">Earlier WorkForge recipes</h2>
 <p>Use this separate editor for app activations. It compacts each line into a step and adds an activation name. Punctuation and word boundaries can change, so compare the result with the original lines before reusing it.</p>
 <div class="split">${field('name', 'Activation name', 'ReviewIntake')}${field('limit', 'App character limit', '1500', 'number')}</div>
 ${field('lines', 'Original instructions · one per line', 'Check the current revision.\nKeep material dissent.\nDraft only. Ask for human approval.', 'area')}
 <p id="count"></p>${actions(act('preview', 'Preview expansion', true), act('copy', 'Copy activation'), act('saveMacro', 'Save version'), act('macroExport', 'Export recipe'), act('mapRecipe', 'Review for phone use'))}
 <p>Review for phone use lets you put the name in Shortcut and the compact steps in Phrase. Review any missing punctuation, numbers or exclusions. The original recipe stays available below the phone editor.</p>`
}
function phonePreview() {
  if (!$('#phone-preview')) return
  const f = fields
  const source = Object.keys(phoneExamples).find(
    (id) => macroLessons[id].example.phrase === f.phrase,
  )
  const lesson = source || 'WF-M04'
  $('#phrase-source').innerHTML =
    `<a class="textlink" href="#${lesson}">${source ? esc(macroLessons[source].example.title) + ' · See the worked example' : 'Learn how to write a PascalCase macro'} →</a>`
  const count = $('#phrase-count')
  count.textContent = ''
  if (f.phrase.length <= 6000) {
    count.textContent =
      Array.from(f.phrase).length.toLocaleString() +
      ' characters · ' +
      f.phrase.split(';').filter((x) => x.trim()).length +
      ' instruction groups'
  }
  try {
    keyboardRecipe(f)
  } catch (e) {
    count.textContent += (count.textContent ? ' · ' : '') + e.message
  }
  const preview = $('#phone-preview')
  try {
    preview.textContent = f.today.trim()
      ? keyboardDraft(f)
      : readPhrase(f.phrase)
  } catch (e) {
    preview.textContent = e.message
  }
  $('#current-status').textContent = ''
  $('#trigger-status').textContent = ''
  $('#phrase-status').textContent = ''
  $('#draft-status').textContent = ''
}
async function phoneAction(key, f) {
  const inputs = {
    Current: [
      'today',
      'Current request',
      'current',
      () => readCurrent(f.today),
    ],
    Trigger: ['trigger', 'Shortcut', 'trigger', () => readTrigger(f.trigger)],
    Phrase: ['phrase', 'Phrase', 'phrase', () => readPhrase(f.phrase)],
    Draft: [null, 'Combined draft', 'draft', () => keyboardDraft(f)],
  }
  const [name, label, target, getText] =
    inputs[key.replace(/^(copy|download|save)/, '')]
  const status = $('#' + target + '-status')
  try {
    if (key === 'savePhrase') {
      const record = keyboardRecipe(f)
      status.textContent = save(
        'Macro',
        record.trigger,
        JSON.stringify(record, null, 2),
      )
      return
    }
    const text = getText()
    if (key.startsWith('download')) {
      const file =
        target === 'draft' ? 'Expanded-Draft' : label.replace(' ', '-')
      download('WorkForge-' + file + '.txt', text)
      status.textContent = label + ' download requested.'
      return
    }
    try {
      await navigator.clipboard.writeText(text)
      status.textContent = label + ' copied.'
    } catch {
      if (!name) getSelection().selectAllChildren($('#phone-preview'))
      else $('#inputs [name="' + name + '"]').select()
      status.textContent = 'Use Copy on the selected text or download the file.'
    }
  } catch (e) {
    status.textContent = e.message
  }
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
  phonePreview()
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
 <h2>Save an artifact</h2>${act('loadNote', 'Use the example note')}${field('kind', 'Type', 'Reference', kinds)}${field('title', 'Name') + field('body', 'Reviewed content', '', 'area') + act('store', 'Save new version', true)}`
}
const views = { compare: lab, macro, vault: vaultView }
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
const example = {
  objective: 'Help a repair desk find parts still waiting for inspection.',
  constraints:
    'Fictional records only. No automatic replies. Preserve human review.',
  revision: 'intake-r2',
  panel: 'Joint',
  roles: panels.Joint.join('\n'),
  view0: 'A short list of pending IDs gives technicians one place to look.',
  view1:
    'A sample list supports a demonstration. There are no measured time savings.',
  view2:
    'R1 is pending. R2 is inspected. A missing status must remain visible.',
  challenge:
    'What if a blank status hides an unresolved return? Compare both rows against intake-r2.',
  dissent: 'A shorter list looks efficient but could conceal missing status.',
  resolution:
    'Draft a list of pending returns with a separate unknown section. Make no savings claim.',
  next: 'Show R1 only as pending. If R2 loses its status, show R2 as unknown.',
  owner: 'Drafting specialist',
  deliverable: 'Private inspection memo',
  check: 'R1 pending, R2 inspected. Hold blank statuses for a separate check.',
}
const memo =
  'Inspection memo · intake-r2. R1 is awaiting inspection. R2 was inspected. No statuses are unknown.\n' +
  example.constraints
const continueDemo = () => act('loadExample', 'Open editable example')
const invitations = {
  compare: [
    'Compare “Write an email” with “Draft a note to receiving about 10 units ordered and 8 received. Ask for a check. Never send.” Show the extra information that helps the reader and draft the improved note.',
    'The first request leaves the recipient and problem open. Draft — Hello receiving team, we received 8 of the 10 units ordered. Could you check whether the other 2 are still in transit?',
    'Keep the same facts. Ask for the packing slip instead.',
    'Change the requested action without losing context.',
    'Hello receiving team, we received 8 of 10 units. Could you share the packing slip so we can trace the remaining 2?',
  ],
  vault: [
    'Write a restart note. Intake-r2 lists R1 pending and R2 inspected. A manager must review an unsent memo. Identify the source and the allowed next step.',
    'Intake-r2 · R1 pending, R2 inspected. Next — manager checks the draft. No sending.',
    'Keep v1. In intake-r3, R1 is inspected. Update the note without losing the limit.',
    'Resume work from a saved decision.',
    'Intake-r3 · Both returns inspected. Prior record intake-r2 retained. Manager checks the corrected draft. No sending.',
  ],
  council: [
    'Simulate strategy, commercial and technical reviewers for a repair desk. In intake-r2, R1 is pending and R2 inspected. Recommend a way to spot waiting parts. Give each view before the joint decision. No external action.',
    [example.view0, example.view1, example.view2, example.resolution].join(' '),
    example.challenge,
    'Get distinct advice before choosing a change.',
    example.next,
  ],
  configuration: [
    'Turn a repair desk decision into a YAML prompt. Use intake-r2, owner Drafting specialist, output Private inspection memo. Keep human review and prohibit automatic replies.',
    'source: intake-r2 · owner: Drafting specialist · output: Private inspection memo · automatic_replies: false · human_review: true',
    'Change only the output to an internal checklist.',
    'Preserve the decision while changing the format.',
    'The checklist replaces the memo. The source, owner and both safeguards stay fixed. Open the example for a complete editable order.',
  ],
  orchestration: [
    'Split a draft handoff for intake-r2 between a writer and a different reviewer. R1 is pending and R2 inspected. Local drafts only.',
    'Writer — Return an inspection memo naming R1 as pending. Reviewer — Compare both IDs with intake-r2. No sending.',
    'The writer offers to approve the result. Keep the two jobs separate.',
    'Give each agent a specific output and a stopping point.',
    'Keep the memo on hold. A separate reviewer must check the source. The local inbox cannot contact either party.',
  ],
  verification: [
    'Review this claim against intake-r2. R1 is pending and R2 inspected. A report says both were inspected. Draft a correction and a rule for future reports.',
    'Hold the report. Correct R1 to pending and keep R2 inspected. Compare each status by ID before review.',
    'The downloaded report matches its checksum. Can it be trusted?',
    'Check a claim separately from file integrity.',
    'The same wrong report can have matching bytes. Retain the source comparison and request a corrected version.',
  ],
}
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
 ${invitations[id] ? brief(topics[id], ...invitations[id]) : ''}
 ${['council', 'configuration', 'orchestration', 'verification'].includes(id) ? continueDemo() : ''}
 ${
   id === 'studios'
     ? Object.keys(spaces)
         .map(
           (k) =>
             `<a class="entry" href="#${k}"><span><b>${spaces[k]}</b><br>${descriptions[k]}</span>→</a>`,
         )
         .join('')
     : `<div class="workspace"><div id="work"><div id="inputs">${views[id]()}</div><p id="message" role="status" tabindex="-1"></p><pre id="output" hidden></pre>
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
    if (
      [
        'samplePhrase',
        'copyCurrent',
        'downloadCurrent',
        'copyTrigger',
        'downloadTrigger',
        'copyPhrase',
        'copyDraft',
        'savePhrase',
        'downloadPhrase',
        'downloadDraft',
        'mapRecipe',
      ].includes(key)
    ) {
      if (route() !== 'macro' || !$('#phone-preview')) return
      if (key === 'samplePhrase' && Object.hasOwn(phoneExamples, i)) {
        const { trigger, phrase, today } = macroLessons[i].example
        const untouched = Object.keys(phoneExamples).some((id) => {
          const example = macroLessons[id].example
          return ['trigger', 'phrase', 'today'].every(
            (k) => f[k] === example[k],
          )
        })
        if (
          !untouched &&
          !confirm(
            'Replace the current phone draft, including today’s request, with this example?',
          )
        )
          return
        Object.assign(f, { trigger, phrase, today })
        refresh()
        $('button[data-studio="' + op + '"]').focus()
        $('#phrase-status').textContent = phoneExamples[i] + ' loaded.'
        return
      }
      if (key !== 'mapRecipe') return phoneAction(key, f)
      const { name, units } = parseMacro(recipe(f).activation)
      const trigger = '@@' + name
      const phrase = units.join(';')
      const mapped = keyboardRecipe({ trigger, phrase })
      if (
        !confirm(
          'Replace the phone draft and clear today’s request? Review the compact steps against the original first.\n\nShortcut · ' +
            trigger +
            '\nPhrase · ' +
            phrase +
            '\n\nOriginal instructions\n' +
            f.lines,
        )
      )
        return
      Object.assign(f, recoverKeyboard(mapped))
      refresh()
      $('[name=phrase]').focus()
      return
    }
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
          'Respond to this fictional brief. Draft only.',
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
      showRecipe = true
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
    if (key === 'loadNote') {
      if (
        (fields.title || fields.body) &&
        !confirm('Replace this unsaved draft with the example?')
      )
        return
      Object.assign(fields, {
        kind: 'Reference',
        title: 'Repair desk',
        body: invitations.vault[1],
      })
      refresh()
      say('Editable example ready. Save only if you want a local copy.')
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
          if (item?.schema === keyboardSchema) {
            const restored = recoverKeyboard(item)
            if (
              f.phrase !== undefined &&
              !confirm(
                'Recover this version in Macro Studio? This replaces the current phone draft and clears today’s request.',
              )
            )
              return
            Object.assign(f, restored)
            location.hash = 'macro'
            return
          }
          const draft = {
            name: parseMacro(item.activation).name,
            lines: item.expansion,
            limit: item.limit,
          }
          if (recipe(draft).activation !== item.activation) throw Error()
          Object.assign(f, draft)
          showRecipe = true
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
  if (showRecipe && $('#app-recipe')) {
    showRecipe = false
    $('#app-recipe').focus()
  }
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

const need = (value, msg) => {
  if (!value?.trim()) throw Error(msg)
  return value
}
let roster, verdict, order
function council() {
  return `<a class="textlink" href="#synthesis">Compare three responses in Strategic Synthesis →</a><p>Use the worked panel above or bring your own simulated perspectives. Separate model calls may still share assumptions. Independent review requires separate examination of the evidence. A measurement supports only the behavior observed.</p>
 ${field('objective', 'Objective', 'Improve intake at a fictional repair shop.', 'area')}
 ${field('constraints', 'Controlling constraints', 'Use fictional records only. No automatic replies. Preserve human review.', 'area')}
 ${field('revision', 'Source revision', 'intake-r2')}
 ${field('panel', 'Council configuration', 'Joint', Object.keys(panels))}
 ${field('roles', 'One role per line · Name | Responsibility | Evidence', panels.Joint.join('\n'), 'area')}
 ${act('convene', 'Convene panel', true)}
 ${
   roster
     ? `<h2>Individual opinions</h2>${roster.map(([name, duty, proof], i) => field('view' + i, name + ' · ' + duty + ' · ' + proof, '', 'area')).join('')}
 ${act('collect', 'Record initial opinions', true)}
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
  async loadExample() {
    const dest = route()
    if (
      (verdict || fields.objective || roster || order) &&
      !confirm(
        'Replace the current simulated workflow with the repair desk example? Export anything you need first.',
      )
    )
      return
    clearStaged()
    Object.assign(fields, example)
    roster = roles(fields.roles)
    fields.initial = roster.map(([role, duty, evidence], i) => ({
      role,
      duty,
      evidence,
      analysis: fields['view' + i],
    }))
    workflowActions.resolve()
    if (dest !== 'council') workflowActions.compile()
    if (['orchestration', 'verification'].includes(dest)) {
      Object.assign(fields, {
        queue: 'Local example',
        reviewer: 'Quality reviewer',
        escalation: 'Operations lead',
        permission: 'Draft only',
        artifact: memo,
      })
      workflowActions.assign()
      if (dest === 'verification') {
        await workflowActions.pack()
        if (route() !== dest || packet?.id !== order?.obj.id) return
        Object.assign(fields, {
          finding:
            'R1 is pending and R2 is inspected. Independent review remains open.',
          correction:
            'Keep the memo private until a separate reviewer checks both IDs.',
          policy: 'Check the source revision and the status of each return.',
          test: 'Remove the status for R2. Expect R2 under unknown and R1 still pending.',
        })
      }
    }
    refresh()
    say(
      'Editable fictional example loaded. No external actions. Changes to earlier decisions retire dependent drafts.',
    )
  },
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
     ? `<h2>Produce a fictional result</h2><p>Copy the proposed handoff to your drafting assistant, then review its reply here. Include the restrictions verbatim on the final line so the reviewer can check their preservation.</p>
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
 ${field('finding', 'Reviewer finding against the original directive', '', 'area')}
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
    showRecipe = true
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
