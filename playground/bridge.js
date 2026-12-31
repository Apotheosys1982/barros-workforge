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
  const tell = (type, signal, request) =>
    parent.postMessage({ id, commit, revision, type, signal, request }, host)
  tell('ready', 'open', null)
  window.addEventListener('message', (e) => {
    const msg=e.data
    if(e.source===parent && e.origin===host && msg && msg.revision===revision &&
      Object.keys(msg).sort().join()==='request,revision,source' && typeof msg.request==='string' && /^[a-f0-9-]{36}$/.test(msg.request) && typeof msg.source==='string'){
      let match=false
      if(id==='fieldnote'&&msg.source==='catalog'){
        const turn=document.querySelector('#history small:last-of-type')
        const replies=[...document.querySelectorAll('#history small')].filter(x=>x.textContent==='Fieldnote')
        match=!!turn && /MATH 151 .*Prerequisite MATH 150/.test(replies.at(-1)?.parentElement.innerText||'')
      }else if(/^[a-f0-9]{64}$/.test(msg.source)){
        const root={claims:'.split.detail',realty:'dialog[open]',lex:'aside'}[id]
        const text=root&&document.querySelector(root)?.innerText||''
        match=id==='claims'?document.querySelector(root)?.dataset.wfState==='Mismatch'&&text.includes('File '+msg.source.slice(0,12)):
          id==='lex'?text.includes(msg.source.slice(0,12)+'#1')&&/Exact match ·/.test(document.querySelector('article')?.innerText):
          id==='realty'&&text.includes(msg.source)&&text.includes('Unsigned draft held')
      }
      parent.postMessage({id,commit,revision,type:'source-check',request:msg.request,match},host)
      return
    }
    if (e.source !== parent || e.origin !== host || !msg ||
      Object.keys(msg).sort().join()!=='request,revision' || msg.revision!==revision ||
      typeof msg.request!=='string'|| !/^[a-f0-9-]{36}$/.test(msg.request)) return
    // Never search history, uploaded text or a transcript for a live status.
    const state=id==='claims' ? document.querySelector('.split.detail')?.dataset.wfState : null
    tell('observation', ['Pending','Mismatch','Ready','Approved','Registry hold','Duplicate','In review'].includes(state)?state.toLowerCase():'unknown',msg.request)
  })
})
