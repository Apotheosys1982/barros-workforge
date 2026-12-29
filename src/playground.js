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
  location.origin === 'https://review009e--barros-workforge.netlify.app'
const origin = (a) =>
  preview()
    ? 'https://wf009e-' + a.id + '--barros-workforge.netlify.app'
    : 'http://127.0.0.1:' + a.port
const statuses = [
  'pending',
  'mismatch',
  'ready',
  'approved',
  'registry hold',
  'duplicate',
  'in review',
]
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
  return `<section class="wrap lab"><small>WORKFORGE / TOOLS</small><h1>Playground</h1><p>Optional domain demonstrations. The related articles include reusable prompts. Work in one application at a time with fictional records. Leaving the workspace ends the session.</p>${apps.map((a, i) => `<a class="labrow" href="#play-${a.id}"><small>0${i + 1}</small><strong>${a.name}</strong><span>${a.goal}</span><span>Open ↗</span></a>`).join('')}</section>`
}
export function lab(a) {
  return `<section class="lab workbench"><div class="labtools"><a href="#playground">← Playground</a><h1>${a.name}</h1><small>${a.tag}</small><button id="toggleLab">Expand application</button><button id="resetLab">Reset workspace</button></div><div class="labgrid"><aside id="brief"><small>FICTIONAL RECORDS</small><h2>${a.goal}</h2><ol>${a.steps.map((s) => '<li>' + s + '</li>').join('')}</ol>
 ${a.id === 'fieldnote' ? '' : '<button id="sample">Save example image</button>'}
 ${transferUI}<p>${a.why}</p><button id="shareLab" disabled>Share status with WorkForge</button><p id="judgment" role="status"></p><small>Shares only this application’s status with the local assistant.</small>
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
    if (!preview() && location.origin !== 'http://127.0.0.1:4840') return fail()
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
    result.textContent = 'Shared observation · ' + receipt.signal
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
