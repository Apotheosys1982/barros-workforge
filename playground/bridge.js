// Served only inside an isolated evaluation origin. No arbitrary payloads.
const { host, id, commit, database } = config
const revision = location.hash.slice(1)
if (window === parent || !/^[a-f0-9-]{36}$/.test(revision)) return
if (location.pathname === '/fresh/') {
  localStorage.clear()
  sessionStorage.clear()
  const enter = () => location.replace('/#' + revision)
  if (database) {
    const req = indexedDB.deleteDatabase(database)
    req.onsuccess = enter
    req.onblocked = () =>
      (document.title = 'Close the previous workspace to reset')
  } else enter()
  return
}
document.addEventListener(
  'click',
  (e) => {
    const a = e.target.closest('a')
    if (a && !a.download && a.origin !== location.origin) e.preventDefault()
  },
  true,
)
window.addEventListener('load', () => {
  if (id === 'fieldnote') {
    for (const key of ['download', 'enable', 'remember', 'restore']) {
      const b = document.getElementById(key)
      if (b) {
        b.disabled = true
        b.hidden = true
        b.onclick = null
      }
    }
    const note = document.querySelector('#model-choice')
    if (note)
      note.textContent =
        'Study guide edition · Local AI is managed in WorkForge.'
  }
  const signals = {
    fieldnote: [/PHYS 195 and MATH 151/i, 'catalog'],
    claims: [/\bMismatch\b/, 'mismatch'],
    realty: [/Approve local revision|Reject document/i, 'review'],
    lex: [/2026-05-14/, 'timeline'],
  }
  const tell = (type, signal) =>
    parent.postMessage({ id, commit, revision, type, signal }, host)
  tell('ready', 'open')
  window.addEventListener('message', (e) => {
    if (e.source !== parent || e.origin !== host || e.data !== revision) return
    const [pattern, code] = signals[id]
    tell('observation', pattern.test(document.body.innerText) ? code : 'open')
  })
})
