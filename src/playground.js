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
  location.origin === 'https://review009c--barros-workforge.netlify.app'
const origin = (a) =>
  preview()
    ? 'https://wf009c-' + a.id + '--barros-workforge.netlify.app'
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
      const expected = task.transfer ? task.app.other : task.app.answer
      const ok =
        task.app.id === 'claims'
          ? /^\d+(\.\d{1,2})?$/.test(task.value) &&
            Number(task.value) === Number(expected)
          : task.value.trim().toLowerCase() === expected.toLowerCase()
      return { ok, signal: deps.inspect }
    },
  },
})
export const assess = (task) =>
  run(task, [{ id: 'inspect' }, { id: 'review', needs: ['inspect'] }])
export function gallery() {
  return `<section class="wrap lab"><small>WORKFORGE / APPLIED PRACTICE</small><h1>Playground</h1><p>Optional domain demonstrations. To practice AI direction, open the related lesson, request a change to a comparable tool and verify the generated result. Work in one application at a time with fictional records. Leaving the workspace ends the session.</p>${apps.map((a, i) => `<a class="labrow" href="#play-${a.id}"><small>0${i + 1}</small><strong>${a.name}</strong><span>${a.goal}</span><span>Open ↗</span></a>`).join('')}</section>`
}
export function lab(a) {
  return `<section class="lab workbench"><div class="labtools"><a href="#playground">← Playground</a><h1>${a.name}</h1><small>${a.tag}</small><button id="toggleLab">Free explore</button><button id="resetLab">Reset workspace</button></div><div class="labgrid"><aside id="brief"><small>GUIDED PRACTICE · SYNTHETIC ONLY · Demonstration, no AI skill credit</small><h2>${a.goal}</h2><ol>${a.steps.map((s) => '<li>' + s + '</li>').join('')}</ol>
 ${a.id === 'fieldnote' ? '' : '<button id="sample">Download practice image</button>'}
 ${transferUI}<small>KNOWLEDGE CHECK · independent of the open record</small><form id="rubric"><label><span id="challenge">${a.check}</span><input name="value" maxlength="50" required autocomplete="off"></label><button class="primary" disabled>Check answer</button></form>
 <p role="status" id="judgment"></p><button id="transfer" hidden>Try another knowledge question</button>
 <button id="shareLab" disabled>Share result with Mentor</button><p><small>Shares the case, observed status and answer outcome only. No text, files or records. Your answer checks do not certify application work.</small></p>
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
    form = $('rubric'),
    send = $('shareLab'),
    result = $('judgment')
  let latest, revision, ready, pending, transfer, receipt, timer
  const review = bindCase(a, frame, origin(a), () => revision, image)
  function fail() {
    ready = false
    pending = null
    frame.hidden = true
    status.hidden = false
    form.querySelector('button').disabled = true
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
    form.reset()
    $('challenge').textContent = a.check
    result.textContent = ''
    $('transfer').hidden = true
    send.disabled = true
    form.querySelector('button').disabled = true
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
      form.querySelector('button').disabled = false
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
      (receipt.ok
        ? 'Correct. ' + (transfer ? 'Explain which assumption changed.' : a.why)
        : 'Review the source and try again. ' + a.steps[1]) +
      ' Selected record at check · ' +
      receipt.signal +
      '.'
    if (task.sharing) share(receipt)
    send.disabled = false
    $('transfer').hidden = transfer || !receipt.ok
  }
  form.onsubmit = (e) => {
    e.preventDefault()
    sample(false)
  }
  function sample(sharing) {
    if (!ready || pending) return
    latest = crypto.randomUUID()
    pending = {
      request: latest,
      sharing,
      app: a,
      revision,
      value: form.elements.namedItem('value').value.trim(),
      transfer,
    }
    send.disabled = true
    frame.contentWindow.postMessage({ revision, request: latest }, origin(a))
    timer = setTimeout(fail, 5000)
  }
  form.oninput = () => {
    if (!ready) return
    clearTimeout(timer)
    pending = receipt = latest = null
    result.textContent = ''
    send.disabled = true
    $('transfer').hidden = true
  }
  $('transfer').onclick = () => {
    form.oninput()
    transfer = true
    form.reset()
    $('challenge').textContent = a.transfer
    result.textContent = ''
    $('transfer').hidden = true
    send.disabled = true
    form.querySelector('input').focus()
  }
  send.onclick = () => {
    if (receipt?.revision === revision && ready) sample(true)
  }
  $('resetLab').onclick = start
  $('toggleLab').onclick = (e) => {
    const el = $('brief')
    el.hidden = !el.hidden
    e.target.textContent = el.hidden ? 'Guided practice' : 'Free explore'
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
