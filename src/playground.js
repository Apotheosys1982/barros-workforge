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
  location.origin === 'https://mentor004--barros-workforge.netlify.app'
const origin = (a) =>
  preview()
    ? 'https://wf004-' + a.id + '--barros-workforge.netlify.app'
    : 'http://127.0.0.1:' + a.port
const signals = {
  fieldnote: 'catalog',
  claims: 'mismatch',
  realty: 'review',
  lex: 'timeline',
}
export function valid(a, revision, msg, type) {
  return (
    !!msg &&
    Object.keys(msg).sort().join() === 'commit,id,revision,signal,type' &&
    msg.id === a.id &&
    msg.commit === a.commit &&
    msg.revision === revision &&
    msg.type === type &&
    (msg.signal === 'open' ||
      (type === 'observation' && msg.signal === signals[a.id]))
  )
}
const run = executive({
  inspect: {
    run: ({ task }) =>
      valid(task.app, task.revision, task.data, 'observation')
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
  return `<section class="wrap lab"><small>WORKFORGE / APPLIED PRACTICE</small><h1>Playground</h1><p>Choose a decision to investigate. Work in one application at a time with fictional records. Leaving the workspace ends the session.</p>${apps.map((a, i) => `<a class="labrow" href="#play-${a.id}"><small>0${i + 1}</small><strong>${a.name}</strong><span>${a.goal}</span><span>Open ↗</span></a>`).join('')}</section>`
}
export function lab(a) {
  return `<section class="lab workbench"><div class="labtools"><a href="#playground">← Playground</a><h1>${a.name}</h1><small>${a.tag}</small><button id="toggleLab">Free explore</button><button id="resetLab">Reset workspace</button></div><div class="labgrid"><aside id="brief"><small>GUIDED PRACTICE · SYNTHETIC ONLY</small><h2>${a.goal}</h2><ol>${a.steps.map((s) => '<li>' + s + '</li>').join('')}</ol>
 ${a.id === 'fieldnote' ? '' : '<button id="sample">Download practice image</button>'}
 <form id="rubric"><label><span id="challenge">${a.check}</span><input name="value" maxlength="50" required autocomplete="off"></label><button class="primary" disabled>Check answer</button></form>
 <p role="status" id="judgment"></p><button id="transfer" hidden>Try a different case</button>
 <button id="shareLab" disabled>Share result with Mentor</button><p><small>Shares the case, visible status and answer outcome only. No text, files or records. Your answer checks do not certify application work.</small></p>
 <a class="textlink" href="#${a.lesson}">Related lesson · ${a.lesson}</a> · <a class="textlink" href="https://github.com/Apotheosys1982/${a.repo}/tree/${a.commit}">Source</a></aside>
 <div id="stage"><p id="loading" role="status">Opening ${a.name}…</p><iframe title="${a.name} evaluation" sandbox="allow-scripts allow-forms allow-same-origin allow-downloads allow-modals" referrerpolicy="no-referrer"></iframe></div></div></section>`
}
function image(id) {
  const lines = {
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
  let revision, ready, pending, transfer, receipt, timer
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
    if (!ready && valid(a, revision, e.data, 'ready')) {
      clearTimeout(timer)
      ready = true
      status.hidden = true
      form.querySelector('button').disabled = false
      return
    }
    if (!ready || !pending || !valid(a, revision, e.data, 'observation')) return
    const task = pending
    pending = null
    clearTimeout(timer)
    const { results, trace } = await assess({ ...task, data: e.data })
    if (task.revision !== revision || !frame.isConnected) return
    receipt = { app: a, revision, transfer, ...results.review, trace }
    result.textContent =
      (receipt.ok
        ? 'Correct. ' + (transfer ? 'Explain which assumption changed.' : a.why)
        : 'Review the source and try again. ' + a.steps[1]) +
      ' Visible status · ' +
      receipt.signal +
      '.'
    send.disabled = false
    $('transfer').hidden = transfer || !receipt.ok
  }
  form.onsubmit = (e) => {
    e.preventDefault()
    if (!ready || pending) return
    pending = {
      app: a,
      revision,
      value: form.elements.namedItem('value').value.trim(),
      transfer,
    }
    send.disabled = true
    frame.contentWindow.postMessage(revision, origin(a))
    timer = setTimeout(fail, 5000)
  }
  $('transfer').onclick = () => {
    transfer = true
    form.reset()
    $('challenge').textContent = a.transfer
    result.textContent = ''
    $('transfer').hidden = true
    send.disabled = true
    form.querySelector('input').focus()
  }
  send.onclick = () => {
    if (receipt?.revision === revision && ready) share(receipt)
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
    revision = null
  }
}
