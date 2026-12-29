import { answer, packHash } from './mentor.js'
import { findArticle } from './books.js'
import { digest } from './review.js'
const root = 'workforge:threads:009:'
const memory = new Map()
export const eligible = (key) => !!findArticle(key) || key === 'tool:chat'
const lesson = (key) => findArticle(key) || findArticle('WF-M01')
const start = () => ({
  id: crypto.randomUUID(),
  created: new Date().toISOString(),
  turns: [],
})
export function active(key) {
  if (!memory.has(key)) memory.set(key, { current: start(), saved: [] })
  return memory.get(key)
}
export function roll(key, index) {
  const bank = active(key)
  const next = index === undefined ? start() : bank.saved.splice(index, 1)[0]
  if (!next) return
  if (bank.current.turns.length) bank.saved.unshift(bank.current)
  bank.current = next
}
export function clearDisk() {
  generations.clear()
  for (const k of Object.keys(localStorage))
    if (k.startsWith(root)) localStorage.removeItem(k)
}
export function forget() {
  memory.clear()
  clearDisk()
}
export async function archive(key) {
  const a = lesson(key)
  const body = {
    schema: 'workforge/thread/1',
    scope: key,
    book: a.book,
    chapter: a.chapterId,
    hash: await packHash(a),
    ...active(key),
  }
  if (
    [body.current, ...body.saved].reduce((n, s) => n + s.turns.length, 0) > 200
  )
    throw Error('Archive turn limit reached.')
  const raw = JSON.stringify(body)
  if (raw.length > 3500000)
    throw Error('Archive too large. Save individual artifacts.')
  return JSON.stringify({ body, digest: await digest(raw) })
}
const generations = new Map()
export async function persistBank(key, enabled) {
  const ticket = Symbol()
  generations.set(key, ticket)
  if (!eligible(key) || !enabled) return
  const data = await archive(key)
  if (ticket === generations.get(key)) localStorage.setItem(root + key, data)
}
export function stored(key) {
  return localStorage.getItem(root + key)
}
// Never revive executable content or tool state from a file. Rebuild each
// supported artifact with trusted procedures, retaining generated prose as text.
export async function decode(key, data) {
  if (!eligible(key) || typeof data !== 'string' || data.length > 4000000)
    throw Error()
  const { body, digest: hash } = JSON.parse(data),
    a = lesson(key)
  if (
    body.schema !== 'workforge/thread/1' ||
    body.scope !== key ||
    body.hash !== (await packHash(a)) ||
    body.book !== a.book ||
    body.chapter !== a.chapterId ||
    hash !== (await digest(JSON.stringify(body))) ||
    !Array.isArray(body.saved)
  )
    throw Error()
  let count = 0
  async function check(c) {
    if (
      !/^[a-f0-9-]{36}$/.test(c.id) ||
      !Array.isArray(c.turns) ||
      !Number.isFinite(Date.parse(c.created))
    )
      throw Error()
    const turns = []
    for (const t of c.turns) {
      if (
        ++count > 200 ||
        !Number.isFinite(Date.parse(t.time)) ||
        typeof t.model !== 'string' ||
        (t.generated !== undefined && typeof t.generated !== 'string')
      )
        throw Error()
      const r = await answer(
        t.question,
        a.id,
        turns,
        false,
        null,
        null,
        key === 'tool:chat' ? 'chat' : key,
        '',
        t.output?.reopened ? t.output.body : null,
      )
      if (
        t.id !== r.id ||
        t.text !== r.text ||
        t.trace.hash !== r.trace.hash ||
        JSON.stringify(t.output) !== JSON.stringify(r.output)
      )
        throw Error()
      turns.push({
        ...r,
        time: t.time,
        model: t.model,
        generated: t.generated,
        restored: true,
      })
    }
    return { id: c.id, created: c.created, turns }
  }
  const current = await check(body.current)
  const saved = []
  for (const s of body.saved) saved.push(await check(s))
  return { current, saved }
}
export function install(key, bank) {
  memory.set(key, bank)
}
