// One transaction changes the active revision. Retain a rollback snapshot only
// on explicit replacement. Refuse to write from a stale tab.
import { schema, uid } from './shared.js'
import { teamInitial } from './team-data.js'
export const empty = () => ({
  schema,
  role: '',
  lesson: 'B01-01',
  section: '',
  active: '',
  projects: [],
  notes: [],
  plans: [],
  scenarios: [],
  team: teamInitial(),
})
let handle
function connect() {
  if (handle) return handle
  handle = new Promise((resolve, reject) => {
    const req = indexedDB.open('workforge-learning', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('desk')
    req.onsuccess = () => {
      req.result.onversionchange = () => {
        req.result.close()
        handle = null
      }
      resolve(req.result)
    }
    req.onerror = () => reject(req.error)
    req.onblocked = () => reject(Error('Close other WorkForge tabs to open this local workspace.'))
  })
  return handle
}
async function transaction(run) {
  const db = await connect()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('desk', 'readwrite'),
      store = tx.objectStore('desk')
    const current = store.get('current'),
      prior = store.get('before-import')
    let value
    tx.oncomplete = () => resolve(value)
    tx.onabort = () => reject(tx.error || Error('Unable to save this change.'))
    prior.onsuccess = () => {
      try {
        value = run(store, current.result, prior.result)
      } catch (err) {
        reject(err)
        tx.abort()
      }
    }
  })
}
export function read() {
  return transaction((store, current, prior) => {
    if (!current) {
      current = { token: uid(), data: empty() }
      store.put(current, 'current')
    }
    if (current.data?.schema !== schema)
      throw Error('This archive needs its original version. No data was changed.')
    return { ...current, backup: !!prior }
  })
}
export function write(token, data, mode = 'save') {
  return transaction((store, current, prior) => {
    if (current?.token !== token)
      throw Error('Another tab saved changes. Copy any edits and reopen this page before saving.')
    if (mode === 'backup') {
      if (prior) throw Error('Resolve the previous import before replacing your workspace again.')
      const { team, ...personal } = current.data
      store.put(personal, 'before-import')
    }
    if (mode === 'undo') {
      if (!prior) throw Error('No import snapshot is available.')
      data = { ...prior, team: current.data.team }
    }
    if (['undo', 'discard', 'clear'].includes(mode)) store.delete('before-import')
    const result = { token: uid(), data }
    store.put(result, 'current')
    return { ...result, backup: mode === 'backup' || (mode === 'save' && !!prior) }
  })
}
