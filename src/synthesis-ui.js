import { examples, suggested } from './synthesis-drafts.js'
import { brief } from './brief.js'
import {
  cases,
  lessons,
  stages,
  fields,
  source,
  ref,
  present,
  begin,
  advance,
  checkpoint,
  restore,
  safe,
  responseText,
} from './synthesis.js'
import { esc as e } from './board.js'
import { interpret, state, stop } from './intelligence.js'
import './synthesis.css'
let s = begin(0, 'guided'),
  download,
  share,
  drafts = {},
  errorLog = [],
  busy = false,
  generation = 0
const $ = (q) => document.querySelector('#syn ' + q)
const button = (id, label) =>
  `<button type="button" class="outline" data-syn="${id}">${label}</button>`
const pre = (x) =>
  `<pre>${e(typeof x === 'string' ? x : JSON.stringify(x, null, 2))}</pre>`
const file = (id, title) =>
  `<label>${title}<input type="file" id="syn-${id}"></label>`
const options = (items, selected) =>
  items
    .map(
      (x, i) =>
        `<option value="${i}" ${selected === i ? 'selected' : ''}>${e(x)}</option>`,
    )
    .join('')
function control({ key, label, options, value, min }) {
  const v =
    drafts[key] ?? (s.stage === 3 ? undefined : suggested(s)[key]) ?? value
  const title =
    {
      freeze: 'Keep the three example responses',
      judgment: 'Disposition',
      transfer:
        s.stage === 8
          ? 'Effect of the revised facts'
          : 'Independent observation plan',
      learning: 'Evidence about human learning',
      facts: 'Current facts and source',
      report: 'Earlier claim',
      unknown: s.stage === 5 ? 'Unknown preferences' : 'What remains open',
    }[key] || label
  return `<label>${e(title)}${options ? `<select name="${key}">${options.map((x) => `<option ${v === x ? 'selected' : ''}>${e(x)}</option>`).join('')}</select>` : min > 1 || key === 'text' || key === 'packet' ? `<textarea name="${key}" maxlength="4000" rows="${key === 'text' ? 6 : 2}">${e(v)}</textarea>` : `<input name="${key}" maxlength="4000" value="${e(v)}">`}</label>`
}
const steps = [
  'Frame a decision and define success',
  'Identify current evidence and reject stale context',
  'Assign distinct responsibilities to reviewers',
  'Collect separate assessments before discussion',
  'Compare each claim to its source',
  'Synthesize a conditional verdict preserving dissent',
  'Specify the human decision and forbidden actions',
  'Write a scoped work order with independent tests',
  'Compare the file and facts separately. Turn any failure into a regression test',
]
export const synthesisTopic = () =>
  [
    'WF-M02',
    'WF-M03',
    'WF-M31',
    'WF-M34',
    'WF-M36',
    'WF-M32',
    'WF-M29',
    'WF-M13',
    'WF-M17',
  ][Math.min(8, s.stage)]
function reading([stage, title, idea, example, task, test, refs, id]) {
  return `<details class="syn-read" ${s.stage === stage ? 'open' : ''}><summary>${id.slice(-2)} · ${e(title)}</summary><p>${e(idea)}</p><blockquote>${e(example)}</blockquote>
 ${brief(refs[0], 'Prepare a review draft. ' + example + ' ' + task + ' State what is missing. Do not act.', test, 'Challenge the strongest unsupported assumption and return a revision showing what evidence would change the recommendation.')}${refs.map((id) => `<a class="textlink" href="#${id}">${id}</a>`).join(' ')}</details>`
}
function panel() {
  const c = cases[s.index],
    i = s.stage,
    available = present(s)
  const duplicate = available.some((a, j) =>
    available
      .slice(0, j)
      .some(
        (b) =>
          a.digest === b.digest ||
          (a.provider && a.provider.toLowerCase() === b.provider.toLowerCase()),
      ),
  )
  const reply = (x) =>
    `<article><b>${x.id} · ${e(x.origin)}</b><p>${e(x.text || 'Unavailable')}</p>${x.provider ? `<p>${e(x.provider)} · ${e(x.model)} · ${e(x.assumptions)}</p>` : ''}</article>`
  return `<div class="eyebrow">WF-SYN-01 · Decision tools</div><h1 tabindex="-1">Strategic Synthesis</h1>
 <p>Use AI to compare recommendations with the same evidence. A minority objection can change the decision. Read the full example or adapt the local draft. You can return to the library at any time.</p>
 <div class="syn-tools"><label>Fictional case<select id="syn-case">${options(
   cases.map((r, i) => (i < 2 ? 'Benchmark · ' : '') + r[0]),
   s.index,
 )}</select></label>
 <label>Response source<select id="syn-mode">${options(['Guided · offline simulation', 'Manual · bring your own model'], +(s.mode === 'byom'))}</select></label>
 ${button('start', 'Start over')}</div>
 <p>Fictional material only. No real transactions. ${s.mode === 'guided' ? 'Three authored cards simulate advice.' : 'You choose external tools separately. Review the packet before sharing. Origin is user-attested.'} No provider requests or proof of independence. Semantic review pending.</p>
 ${s.assessment ? '<section class="ai-brief" role="status"><h3>Evidence hold · no supported verdict</h3><p>Only the structured fields below were checked. No sentence in the recommendation, dissent or final finding has been independently verified. Treat all prose as a proposal, including claims of approval. Obtain a separate review against the original record before relying on it.</p>' + pre(s.assessment) + '</section>' : ''}
 <section class="ai-brief"><h2>Worked decision · fictional</h2>
 <p>${e(c[1])} ${e(c[3])} ${e(c[4])}</p>
 <pre id="syn-model-request">${e('Consider this fictional decision independently. ' + c[1] + ' ' + c[3] + ' ' + c[4] + ' Give a recommendation, the strongest objection and the evidence that would change your view. Draft only.')}</pre><button data-copy="syn-model-request" class="outline">Copy advisory request</button>
 <p>For separate advice, use the same message in each approved chat before sharing any replies. These three replies are authored illustrations only.</p>
 ${c[6].map((line, j) => '<p><b>' + String.fromCharCode(65 + j) + '</b> · ' + e(line) + ' ' + e(examples[s.index][3][j]) + '</p>').join('')}
 <p><b>Recommendation</b> · ${e(examples[s.index][0])} ${e(examples[s.index][1])}</p>
 <p><b>Follow up</b> · ${e(c[7])}</p><p><b>Revised decision</b> · ${e(examples[s.index][2])}</p>
 <p>Keep the original and revision separate. The example stays fixed while you edit. Check the proposed wording against your own evidence. A new draft requires an explicit choice at the simulated handoff.</p>
 </section>
 <div class="syn-strip"><strong>${i} of 9 records · Revision ${s.revision}</strong><span>${available.length}/3 replies ${available.length < 3 ? '· partial' : ''}</span><span>${i > 6 ? 'Simulated draft only' : 'Hold'} · human review pending</span></div>
 <div class="syn-layout"><aside><h2>Field guide</h2>${lessons.map(reading).join('')}<a href="#executive" class="textlink">Executive Operations</a> · <a class="textlink" href="#council">Council Studio</a> · <a class="textlink" href="#practice">Prompt Lab</a> · <a class="textlink" href="#academy">Dashboard Academy</a></aside>
 <div class="syn-main">
 <h2 tabindex="-1" id="syn-stage">${i < 9 ? i + 1 + ' / ' + stages[i] : 'Review the evidence'}</h2>
 <p>${e(s.data[0]?.question || c[1])}</p>
 ${brief(synthesisTopic(), steps[Math.min(i, 8)] + '. ' + c[1] + ' Current ' + c[2] + ': ' + c[3] + ' ' + c[4] + ' Return that draft with a counterexample and evidence. No external action.', 'Check each assertion against ' + c[2] + '. ' + c[4], c[7] + ' Return a second verdict and identify changed evidence.')}
 <p>Walk through a complete example in <a class="textlink" href="#B09-01">Weigh evidence over votes</a>. Then compare the active record below, draft your decision and challenge it with the changed premise.</p>
 ${
   i < 9
     ? '<p class="syn-instruction">' +
       e(
         lessons
           .filter((x) => x[0] === i)
           .map((x) => x[4])
           .join(' '),
       ) +
       '</p>'
     : ''
 }
 <section class="syn-record"><b>Current record · ${ref(s)}</b><p>${e(source(s))}</p><small>Superseded · ${e(c[5])}</small></section>
 ${s.packet ? `<details ${i === 3 ? 'open' : ''}><summary>Frozen packet · exact UTF-8</summary>${pre(s.packet)}<p>SHA-256 · ${s.hash}</p><div class="actions">${button('copy', 'Copy packet')}${button('compare', 'Compare with initial question')}${button('packet', 'Save identical packet')}</div></details>` : ''}
 ${i >= 4 ? `<h3>Initial responses</h3>${duplicate ? '<p>Repeated content or provider. Check for correlated assumptions.</p>' : ''}<div class="syn-replies">${s.slots.map(reply).join('')}</div>` : ''}
 ${i >= 5 ? `<details ${i === 5 ? 'open' : ''}><summary>Claim comparison</summary>${pre(s.data[4])}</details>` : ''}
 ${s.decision ? `<p><b>Retained dissent</b> · ${e(s.data[5].dissent)}</p><details ${i === 6 ? 'open' : ''}><summary>Decision record</summary>${pre(s.decision)}${s.decisionHash}</details>` : ''}
 ${s.order ? `<details><summary>Draft order · YAML</summary>${pre(s.order.yaml)}</details>${button('order', 'Save YAML for review')}${button('orchestration', 'Open in Orchestration on Hold')}${pre(s.manifest)}` : ''}
 ${i === 8 ? file('verify', 'Reopen the saved YAML file') + '<p>Matching bytes alone cannot establish correctness.</p>' : ''}
 ${i >= 8 ? `<blockquote>Transfer · ${e(c[7])}</blockquote>` : ''}
 ${i === 3 && s.mode === 'byom' ? file('response', 'Optional text or JSON import') + '<p>Import plain text or a JSON object with one text field. Commit each answer before comparison. For an unavailable slot leave the details blank.</p>' : ''}
 ${i < 9 ? `<form id="syn-form">${fields(s).map(control).join('')}<button class="primary">${['Save brief', 'Confirm context', 'Freeze packet', 'Commit response' + (s.mode === 'guided' ? 's' : ' ' + 'ABC'[s.slots.length]), 'Save comparison', 'Review decision', 'Record simulation', 'Stage draft in mock inbox', 'Compare file and save finding'][i]}</button></form>` : `<p>File matches this revision. This is a byte check only. Save YAML again to include your held finding. The final export has not been verified. Meaning and factual support are unverified. A separate reviewer must compare the claims with the original evidence.</p>${pre(s.data[8])}<p>Preserve changed evidence with the previous version. Keep unresolved disagreements visible for the decision owner.</p>`}
 <p role="status" tabindex="-1" id="syn-status"></p>
 <details><summary>Optional local assistance</summary><p>Off by default. Only the excerpt you enter below goes to the active local worker. Any suggestion still needs review. Check the evidence before using it.</p><label>Fictional excerpt<textarea id="syn-excerpt" maxlength="600"></textarea></label><button type="button" data-act="ai">Local AI settings</button>${button('help', 'Explain excerpt')}${button('stop', 'Cancel and unload')}<p role="status" id="syn-tip"></p>${button('accept', 'Keep as a note')}${button('reject', 'Discard suggestion')}<p id="syn-note"></p></details>
 <details><summary>History and revisions · ${s.events.length} events</summary><p>Changing inputs retires replies, decisions and authority. Export your checkpoint first.</p>${[
   0, 1, 2,
 ]
   .filter((j) => j <= i && i > 0)
   .map((j) => button('edit' + j, 'Revise ' + stages[j]))
   .join(' ')}${pre(s.events)}${pre(errorLog)}</details>
 <details><summary>Save or recover this project</summary><p>Committed steps only. Local files include raw replies and older revisions. Review before exporting. Files are unencrypted and cannot prove identity. Starting over clears this session only.</p>${button('save', 'Download checkpoint')}${file('restore', 'Restore checkpoint')}${button('restore', 'Validate and restore')}</details>
 </div></div>`
}
export function synthesis(save, bridge) {
  share = bridge
  download = save
  return '<section id="syn" class="wrap page">' + panel() + '</section>'
}
function render(message) {
  generation++
  const el = document.querySelector('#syn')
  if (!el) return
  el.innerHTML = panel()
  $('#syn-status').textContent = message
  $('#syn-stage').focus()
}
document.addEventListener('input', (ev) => {
  if (ev.target.closest('#syn-form') && ev.target.name)
    drafts[ev.target.name] = ev.target.value
})
function fail(err) {
  const m =
    err instanceof SyntaxError ? 'Malformed JSON. Check the file.' : err.message
  errorLog = [
    ...errorLog.slice(-9),
    { stage: s.stage, revision: s.revision, refusal: m },
  ]
  if ($('#syn-status')) {
    $('#syn-status').textContent = m
    $('#syn-status').focus()
  }
}
async function read(id, limit) {
  const f = $('#syn-' + id).files[0]
  if (!f || f.size > limit) throw Error('Choose a file within the size limit.')
  return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(
    await f.arrayBuffer(),
  )
}
document.addEventListener('change', async (ev) => {
  const key = ev.target.id
  if (!['syn-response', 'syn-case', 'syn-mode'].includes(key)) return
  try {
    if (key === 'syn-response') {
      const input = $('[name=text]')
      input.value = drafts.text = responseText(await read('response', 8192))
    } else await action('start')
  } catch (err) {
    fail(err)
  }
})
async function action(id) {
  if (id === 'stop') {
    generation++
    stop()
    return
  }
  if (id === 'help') {
    const text = safe($('#syn-excerpt').value),
      token = ++generation,
      out = $('#syn-tip')
    out.textContent = 'Checking local availability…'
    const tip =
      state.phase === 'Ready'
        ? (
            await interpret(
              text,
              'Explain this synthetic excerpt. No decisions.',
            )
          ).answer
        : null
    if (token === generation)
      out.textContent = tip
        ? 'Single-source local suggestion · ' + tip
        : 'Offline guide · ' +
          lessons.find((l) => l[0] === Math.min(s.stage, 8))[2]
    return
  }
  if (id === 'accept' || id === 'reject') {
    generation++
    if (id === 'accept') $('#syn-note').textContent = $('#syn-tip').textContent
    $('#syn-tip').textContent = ''
    return
  }
  if (busy) return
  busy = true
  try {
    if (id === 'orchestration' || id === 'compare') return share(id, s)
    if (id === 'packet') return download('brief.txt', s.packet)
    if (id === 'copy') {
      await navigator.clipboard.writeText(s.packet)
      $('#syn-status').textContent = 'Packet copied.'
      return
    }
    if (id === 'order') return download('draft.yaml', s.order.yaml)
    if (id === 'save') return download('project.json', await checkpoint(s))
    let next
    if (id === 'restore' || id === 'start') {
      if (
        (s.events.length || Object.keys(drafts).length) &&
        !confirm('Replace the current project? Unsaved work will be lost.')
      ) {
        render('Kept current project.')
        return
      }
      next =
        id === 'restore'
          ? await restore(await read('restore', 4200000))
          : begin(
              +$('#syn-case').value,
              +$('#syn-mode').value ? 'byom' : 'guided',
            )
      errorLog = []
    } else if (id.startsWith('edit')) {
      if (
        !confirm('Retire current approvals and replies and revise this packet?')
      )
        return
      const j = Number(id.slice(-1))
      next = await advance(s, { revise: j })
      drafts = { ...s.data[j] }
    } else {
      const values = Object.fromEntries(new FormData($('#syn-form')))
      if (s.stage === 8) {
        const text = await read('verify', 1000000)
        if (text !== s.order.yaml)
          throw Error(
            'File differs from the frozen order. Recover the original.',
          )
        values.fileHash = await digest(text)
      }
      next = await advance(s, values)
    }
    if (!id.startsWith('edit')) drafts = {}
    if (id === 'restore' || id === 'start' || id.startsWith('edit'))
      share('retire', s)
    s = next
    render(
      id === 'restore'
        ? 'Exercise replayed. No real permission granted.'
        : s.assessment
          ? 'Evidence hold. Narrative claims remain unresolved. Only simulation may continue.'
          : '',
    )
  } finally {
    busy = false
  }
}
import { digest } from './review.js'
document.addEventListener('click', (ev) => {
  const id = ev.target.closest('#syn [data-syn]')?.dataset.syn
  if (id) action(id).catch(fail)
})
document.addEventListener('submit', (ev) => {
  if (ev.target.id === 'syn-form') {
    ev.preventDefault()
    action('next').catch(fail)
  }
})
