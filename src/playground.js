import { bindCase, transferUI } from './transfer.js'
import apps from '../playground/registry.json' with { type: 'json' }
import { executive } from '../../workforge-owners/cognitionforge/src/executive.js'
export const activeApp = (r) => apps.find((a) => r === 'play-' + a.id)
export const relatedLab = (id) =>
  apps
    .filter((a) => a.lesson === id || id === 'WF-M16')
    .map(
      (a) =>
        `<a class="entry" href="#play-${a.id}">Practice in ${a.name} →</a>`,
    )
    .join('')
const preview = () =>
  location.origin === 'https://review011s--barros-workforge.netlify.app'
const origin = (a) =>
  preview()
    ? 'https://wf011s-' + a.id + '--barros-workforge.netlify.app'
    : 'http://127.0.0.1:' +
      (a.port + (location.origin === 'http://127.0.0.1:5840' ? 1000 : 0))
const statuses = [
  'pending',
  'mismatch',
  'ready',
  'approved',
  'registry hold',
  'duplicate',
  'in review',
]
// A signal cannot establish field values. Avoid filling gaps with lesson fixtures.
const boundaries = {
  claims:
    'I cannot see quantities, prices, record IDs or the current amount. Open Review order and compare the source and entry. For an independent check, take the two fictional quantities and their unit prices from the selected order. Multiply each quantity by its price, then subtract the source total from the proposed total. A ready status leaves approval separate.',
  realty:
    'I cannot see current dates, signatures or documents. Inspect the confirmed date in the timeline and the proposed date in the amendment. Keep the original date until a signed source and a human review support the change.',
  lex: 'I cannot read the evidence, quotations or source IDs. Check each proposed quotation against its dated source. Use the source reference and the exact words to check for a difference.',
  fieldnote:
    'I cannot see your course history, grades or catalog results. In Fieldnote, name the institution, target course and prior work. Inspect the dated catalog and check with the college before relying on it.',
}
export function playgroundAnswer(app, snapshot, question) {
  if (!Object.hasOwn(boundaries, app.id)) return
  const record =
    /\b(?:explain|results?|signal|status|discrepanc(?:y|ies)|quantit(?:y|ies)|units?|prices?|counts?|amounts?|totals?|values?|how (?:many|much)|records?|current|live|grades?|dates?|signatures?|verified|approved|mismatch|evidence|quotations?)\b/i.test(
      question,
    )
  if (!record) return
  const signal =
    snapshot?.app === app &&
    app.id === 'claims' &&
    statuses.includes(snapshot.signal)
      ? snapshot.signal
      : null
  const observation = signal
    ? 'Last shared observation · ' +
      signal +
      '. This is a status signal only. It cannot establish a saved change. Share status again after edits.'
    : app.id === 'claims'
      ? 'No order status is available. Open the selected order and choose Share status.'
      : 'This application shares no live record details with WorkForge.'
  return observation + '\n\n' + boundaries[app.id]
}
export function valid(a, revision, msg, type, request = null) {
  return (
    !!msg &&
    Object.keys(msg).sort().join() ===
      'commit,id,request,revision,signal,type' &&
    msg.id === a.id &&
    msg.commit === a.commit &&
    msg.revision === revision &&
    msg.type === type &&
    msg.request === request &&
    (type === 'ready'
      ? request === null && msg.signal === 'open'
      : type === 'observation' &&
        typeof request === 'string' &&
        /^[a-f0-9-]{36}$/.test(request) &&
        (msg.signal === 'unknown' ||
          (a.id === 'claims' && statuses.includes(msg.signal))))
  )
}
const run = executive({
  inspect: {
    run: ({ task }) =>
      valid(task.app, task.revision, task.data, 'observation', task.request)
        ? task.data.signal
        : null,
  },
  review: {
    run: ({ task, deps }) => {
      if (!deps.inspect) throw Error('Invalid observation')
      return { signal: deps.inspect }
    },
  },
})
export const assess = (task) =>
  run(task, [{ id: 'inspect' }, { id: 'review', needs: ['inspect'] }])
export function gallery() {
  return `<section class="wrap lab"><small>WORKFORGE / TOOLS</small><h1>Playground</h1><p>See the kind of software you can commission with AI. Open an application, compare its behavior to the worked example and copy a request for a smaller tool of your own. Use fictional records. Leaving ends this session.</p>${apps.map((a, i) => `<a class="labrow" href="#play-${a.id}"><small>0${i + 1}</small><strong>${a.name}</strong><span>${a.goal}</span><span>Open ↗</span></a>`).join('')}</section>`
}
const builds = {
  fieldnote: [
    'Ask an assistant to show which source supports a recommendation.',
    'Use this fictional planning extract for a sample course catalog. At Miramar, PHYS 196 lists PHYS 195 and MATH 151 with C or better, or equivalent. A student reports completing PHYS 195 alone. Display both prerequisites, their source and the outstanding MATH 151 check. Ask whether the PHYS 195 grade was C or better or the college recognizes an equivalent. Treat that report as unverified. Make no eligibility or transfer promises.',
    'Change the completed course to MATH 151 alone. PHYS 195 should now be the open question.',
  ],
  claims: [
    'Teach a coding agent to compare fields before trusting an extracted total.',
    'Compare order 713852 for XR-98, 24 units at $4.75, with a proposed 42 at the same price. Keep the original visible. Show the 18-unit difference and $85.50 excess. Hold mismatches for review. Treat a missing price as unknown.',
    'Use 12 units on both sides at $8.00 ordered and $8.25 proposed. Flag a $3 price difference even though quantities match.',
  ],
  realty: [
    'Direct AI to preserve original evidence when an amendment conflicts.',
    'Show a fictional signed closing of April 16, 2027 next to unsigned Amendment 02 listing April 20 and 26. Highlight both conflicts. Keep April 16 in place and draft a request for a signed correction. Do not send.',
    'A signed correction identifies April 26. Show a proposed change with its source, keep the original and require a human decision.',
  ],
  lex: [
    'Ask AI for the words that support a claim and show where a claim goes too far.',
    'Display fictional dispatch note L-7 dated May 14, 2026 with the lines “delivery requested” and “receipt pending”. Check the proposed quotation “delivery confirmed” against the literal lines. Mark it unsupported and cite L-7 beside the actual wording.',
    'Add a separate receipt dated May 15 stating “delivery confirmed”. Cite the new source and keep the earlier request unchanged.',
  ],
}
export function lab(a) {
  const [goal, task, change] = builds[a.id]
  return `<section class="lab workbench"><div class="labtools"><a href="#playground">← Playground</a><h1>${a.name}</h1><small>${a.tag}</small><button id="toggleLab">Expand application</button><button id="resetLab">Reset workspace</button></div><div class="labgrid"><aside id="brief"><small>FICTIONAL RECORDS</small><h2>${a.goal}</h2><p>${goal}</p><p><b>What to look for</b> · ${a.why}</p><ol>${a.steps.map((s) => '<li>' + s + '</li>').join('')}</ol>
 ${a.example ? `<h3>Separate image example</h3><p>${a.example}</p><button id="sample">Save example image</button>` : ''}
 <h3>Commission a smaller version</h3><p id="lab-commission">Build a self-contained, mobile-friendly HTML page using this synthetic ${a.example ? 'image example' : 'catalog example'}. ${task} Include editable input, a reset button and an explanation of the result. No network access or real actions. Return the complete file and opening instructions.</p><button data-copy="lab-commission">Copy build prompt</button><p><b>Follow up</b> · ${change}</p>${transferUI}<button id="shareLab" disabled>Share status with WorkForge</button><p id="judgment" role="status"></p><small>${a.id === 'claims' ? 'Shares a status snapshot only. Quantities, prices and amounts stay inside ClaimsForge.' : 'The assistant cannot inspect records in this application. The shared status will be unknown.'}</small>
 <a class="textlink" href="#${a.lesson}">Related lesson · ${a.lesson}</a> · <a class="textlink" href="https://github.com/Apotheosys1982/${a.repo}/tree/${a.commit}">Source</a></aside>
 <div id="stage"><p id="loading" role="status">Opening ${a.name}…</p><iframe title="${a.name} evaluation" sandbox="allow-scripts allow-forms allow-same-origin allow-downloads allow-modals" referrerpolicy="no-referrer"></iframe></div></div></section>`
}
function image(id, custom) {
  const lines =
    custom ||
    {
      claims: [
        'PURCHASE ORDER',
        'Order ID: 713852',
        'Customer: Lake Trading',
        'SKU: XR-98',
        'Quantity: 24',
        'Unit price: 4.75',
      ],
      realty: [
        'Amendment 02',
        'Closing: 2027-04-20',
        'Closing: 2027-04-26',
        'UNSIGNED DRAFT',
      ],
      lex: [
        'Dispatch note L-7',
        '2026-05-14',
        'delivery requested',
        'receipt pending',
      ],
    }[id]
  const c = document.createElement('canvas')
  c.width = 1300
  c.height = 1000
  const g = c.getContext('2d')
  g.fillStyle = 'white'
  g.fillRect(0, 0, 1300, 1000)
  g.fillStyle = 'black'
  g.font = '48px Arial'
  lines.forEach((line, i) => g.fillText(line, 100, 140 + 110 * i))
  if (custom) return c.toDataURL('image/jpeg', 0.98)
  const a = document.createElement('a')
  a.href = c.toDataURL('image/jpeg', 0.98)
  a.download = 'fictional-' + id + '.jpg'
  a.click()
}
export function launch(a, share) {
  const $ = (id) => document.getElementById(id),
    frame = document.querySelector('#stage iframe'),
    status = $('loading'),
    send = $('shareLab'),
    result = $('judgment')
  let latest, revision, ready, pending, transfer, receipt, timer
  const review = bindCase(a, frame, origin(a), () => revision, image)
  function fail() {
    ready = false
    pending = null
    frame.hidden = true
    status.hidden = false

    send.disabled = true
    status.innerHTML = `Workspace unavailable. Reset to retry or <a class="textlink" href="${a.url}">leave for the standalone site</a>. Standalone activity is separate.`
  }
  function start() {
    clearTimeout(timer)
    review.reset()
    share(null)
    latest = null
    revision = crypto.randomUUID()
    ready = false
    transfer = false
    receipt = pending = null
    result.textContent = ''
    send.disabled = true

    status.hidden = false
    status.textContent = 'Preparing a clean workspace…'
    frame.hidden = false
    if (
      !preview() &&
      !['http://127.0.0.1:4840', 'http://127.0.0.1:5840'].includes(
        location.origin,
      )
    )
      return fail()
    frame.src = origin(a) + '/fresh/#' + revision
    timer = setTimeout(fail, 15000)
  }
  async function receive(e) {
    if (e.origin !== origin(a) || e.source !== frame.contentWindow) return
    if (ready && e.data?.type === 'source-check') return review.receive(e.data)
    if (!ready && valid(a, revision, e.data, 'ready')) {
      clearTimeout(timer)
      ready = true
      status.hidden = true
      send.disabled = false
      return
    }
    if (
      !ready ||
      !pending ||
      !valid(a, revision, e.data, 'observation', pending.request)
    )
      return
    const task = pending
    pending = null
    clearTimeout(timer)
    const { results, trace } = await assess({ ...task, data: e.data })
    if (
      task.request !== latest ||
      task.revision !== revision ||
      !frame.isConnected
    )
      return
    receipt = { app: a, revision, transfer, ...results.review, trace }
    result.textContent =
      'Shared observation · ' +
      receipt.signal +
      (receipt.signal === 'unknown'
        ? '. No status was available.'
        : '. Only this status was shared.')
    share(receipt)
    send.disabled = false
  }
  function sample(sharing) {
    if (!ready || pending) return
    latest = crypto.randomUUID()
    pending = {
      request: latest,
      sharing,
      app: a,
      revision,

      transfer,
    }
    send.disabled = true
    frame.contentWindow.postMessage({ revision, request: latest }, origin(a))
    timer = setTimeout(fail, 5000)
  }
  send.onclick = () => sample(true)
  $('resetLab').onclick = start
  $('toggleLab').onclick = (e) => {
    const el = $('brief')
    el.hidden = !el.hidden
    e.target.textContent = el.hidden
      ? 'Show source tools'
      : 'Expand application'
    el.parentElement.classList.toggle('wide', el.hidden)
  }
  if ($('sample')) $('sample').onclick = () => image(a.id)
  window.addEventListener('message', receive)
  start()
  return () => {
    clearTimeout(timer)
    window.removeEventListener('message', receive)
    review.reset()
    revision = null
  }
}
