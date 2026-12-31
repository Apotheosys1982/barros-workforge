import { resolvePassage, validPassageRef } from './passage.js'
import { moduleContext } from './module-guide.js'
import { answer, packHash } from './mentor.js'
import { findArticle } from './books.js'
import { digest } from './review.js'
const root = 'workforge:threads:011s:'
const memory = new Map()
export const eligible = (key) =>
  !!findArticle(key) ||
  ['tool:chat', 'tool:method', 'tool:coordinator'].includes(key)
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
  if (bank.current.turns.length || bank.current.draft?.trim())
    bank.saved.unshift(bank.current)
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
// A draft can carry a revision-bound reference, never the viewport,
// a captured selection, or a raw source string supplied by a client.
function serializable(key, c) {
  const { draftPassage, draftPassageStale, ...safe } = c
  if (c.draft && draftPassage) {
    const item = resolvePassage(key, draftPassage)
    if (item) safe.draftPassage = item.ref
    else safe.draftPassageStale = true
  } else if (c.draft && draftPassageStale) safe.draftPassageStale = true
  return safe
}
export async function archive(key) {
  const a = lesson(key)
  const body = {
    schema: 'workforge/thread/1',
    scope: key,
    book: a.book,
    chapter: a.chapterId,
    hash: await packHash(a),
    current: serializable(key, active(key).current),
    saved: active(key).saved.map((c) => serializable(key, c)),
  }
  if (
    [body.current, ...body.saved].reduce((n, s) => n + s.turns.length, 0) > 200
  )
    throw Error('Archive turn limit reached.')
  for (const c of [body.current, ...body.saved]) {
    if (c.draftPassage || c.draftPassageStale) body.passageVersion = 1
    for (const t of c.turns) {
      if (t.passage && !validPassageRef(key, t.passage))
        throw Error('Invalid passage reference')
      if (t.passage || t.passageUnavailable) body.passageVersion = 1
    }
  }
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
export async function decode(key, data, deviceHistory = false) {
  if (!eligible(key) || typeof data !== 'string' || data.length > 4000000)
    throw Error()
  const { body, digest: hash } = JSON.parse(data),
    a = lesson(key)
  if (
    body.schema !== 'workforge/thread/1' ||
    (body.passageVersion !== undefined && body.passageVersion !== 1) ||
    body.scope !== key ||
    body.hash !== (await packHash(a)) ||
    body.book !== a.book ||
    body.chapter !== a.chapterId ||
    hash !== (await digest(JSON.stringify(body))) ||
    !Array.isArray(body.saved)
  )
    throw Error()
  const ids = new Set()
  let count = 0
  async function check(c) {
    if (
      !/^[a-f0-9-]{36}$/.test(c.id) ||
      !Array.isArray(c.turns) ||
      !Number.isFinite(Date.parse(c.created))
    )
      throw Error()
    if (c.draftPassage || c.draftPassageStale) {
      if (
        body.passageVersion !== 1 ||
        !findArticle(key) ||
        !c.draft ||
        (c.draftPassage && !validPassageRef(key, c.draftPassage))
      )
        throw Error()
    }
    const turns = []
    for (const t of c.turns) {
      if (
        ++count > 200 ||
        !Number.isFinite(Date.parse(t.time)) ||
        typeof t.model !== 'string' ||
        (t.generated !== undefined && typeof t.generated !== 'string')
      )
        throw Error()
      if (t.passage || t.passageUnavailable) {
        if (
          body.passageVersion !== 1 ||
          !findArticle(key) ||
          t.output ||
          (t.passage && !validPassageRef(key, t.passage))
        )
          throw Error()
      }
      const r = await answer(
        t.question,
        a.id,
        turns,
        false,
        null,
        null,
        key.startsWith('tool:')
          ? key === 'tool:method' || t.manual === true
            ? 'method'
            : 'chat'
          : key,
        '',
        t.output?.reopened ? t.output.body : null,
        {
          threadId: c.id,
          passage: t.passage || (t.passageUnavailable ? {} : null),
          module:
            t.trace?.authority?.moduleId === key
              ? moduleContext(key)
              : undefined,
        },
      )
      if (
        t.id !== r.id ||
        !!(t.passage || t.passageUnavailable) !==
          !!(r.passage || r.passageUnavailable) ||
        // A greeting is regenerated from the speaker's words. It carries
        // no tool state. Older greeting copy must not block an entire chat.
        (t.text !== r.text &&
          !r.passageUnavailable &&
          !(
            r.trace.authority.social &&
            t.trace?.authority?.social === true &&
            !r.output &&
            !t.output
          )) ||
        t.handoff !== r.handoff ||
        t.trace.hash !== r.trace.hash ||
        JSON.stringify(t.output) !== JSON.stringify(r.output)
      )
        throw Error()
      // An opted-in device may keep a transcript for the reader. It is
      // display-only and never returns to the procedure or model inputs.
      // Imports cannot supply such a transcript, even with a valid digest.
      const historical =
        !r.passageUnavailable &&
        deviceHistory &&
        (t.restored === true
          ? t.archivedText
          : t.trace?.acceptedInterpretation === true &&
              t.trace?.authority?.replace === true
            ? t.generated
            : null)
      turns.push({
        ...r,
        time: t.time,
        // Restore only reproducible procedure and library output. An archive
        // checksum is no proof of model origin, safety or current permission.
        model: 'model-off',
        ...(typeof historical === 'string' &&
        historical.length &&
        historical.length <= 24000
          ? { archivedText: historical }
          : t.generated && !r.passageUnavailable
            ? {
                modelNotice:
                  'Restored the built-in answer. Earlier model text remains only in the original archive.',
              }
            : {}),
        restored: true,
      })
    }
    if (ids.has(c.id)) throw Error()
    ids.add(c.id)
    const clean = { id: c.id, created: c.created, turns }
    if (typeof c.title === 'string' && c.title.trim())
      clean.title = c.title.trim().slice(0, 90)
    if (typeof c.draft === 'string' && c.draft)
      clean.draft = c.draft.slice(0, 2000)
    if (c.pinned === true) clean.pinned = true
    if (clean.draft && !c.draftPassage && c.draftWithoutPassage === true)
      clean.draftWithoutPassage = true
    if (clean.draft && c.draftPassage) {
      const item = resolvePassage(key, c.draftPassage)
      if (item) clean.draftPassage = item.ref
      else clean.draftPassageStale = true
    } else if (clean.draft && c.draftPassageStale)
      clean.draftPassageStale = true
    return clean
  }
  const current = await check(body.current)
  const saved = []
  for (const s of body.saved) saved.push(await check(s))
  return { current, saved }
}
export function install(key, bank) {
  memory.set(key, bank)
}

export function threadIndex() {
  const list = []
  for (const [key, bank] of memory) {
    if (!eligible(key)) continue
    for (const chat of [bank.current, ...bank.saved]) {
      if (!chat.turns.length && !chat.draft?.trim()) continue
      list.push({ key, chat })
    }
  }
  return list.sort(
    (a, b) =>
      Date.parse(b.chat.turns.at(-1)?.time || b.chat.created) -
      Date.parse(a.chat.turns.at(-1)?.time || a.chat.created),
  )
}
export function savedKeys() {
  return Object.keys(localStorage)
    .filter((k) => k.startsWith(root))
    .map((k) => k.slice(root.length))
    .filter(eligible)
}
export function discard(key, id) {
  const b = active(key)
  b.saved = b.saved.filter((c) => c.id !== id)
  if (b.current.id === id) b.current = start()
}
export const chatTitle = (c) =>
  (
    c.title ||
    c.turns.find((t) => !t.readOnly && !t.trace?.authority?.social)
      ?.intentText ||
    c.turns.find((t) => !t.readOnly && !t.trace?.authority?.social)?.question ||
    c.turns.find((t) => t.trace?.semantic?.discovery)?.question ||
    (c.turns[0]?.trace?.authority?.social && c.turns[0]?.question) ||
    c.draft ||
    'New chat'
  )
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 90)

// A changed lesson or procedure can prevent exact replay. Historical text
// remains readable separately, with no insertion into memory or the model.
export async function transcriptOnly(key, data) {
  if (!eligible(key) || typeof data !== 'string' || data.length > 4000000)
    throw Error()
  const { body, digest: hash } = JSON.parse(data)
  if (
    body.schema !== 'workforge/thread/1' ||
    body.scope !== key ||
    !Array.isArray(body.saved) ||
    hash !== (await digest(JSON.stringify(body)))
  )
    throw Error()
  const items = [body.current, ...body.saved]
  let count = 0
  return items
    .map((s, i) => {
      if (!Array.isArray(s.turns)) throw Error()
      return [
        'Conversation ' + (i + 1),
        ...s.turns.map((t) => {
          if (
            ++count > 200 ||
            typeof t.question !== 'string' ||
            typeof t.text !== 'string'
          )
            throw Error()
          return [
            'You · ' + t.question,
            'Earlier reply · ' + t.text,
            typeof t.generated === 'string'
              ? 'Earlier model text · ' + t.generated
              : '',
            typeof t.handoff === 'string' ? 'Earlier draft · ' + t.handoff : '',
          ]
            .filter(Boolean)
            .join('\n\n')
        }),
        typeof s.draft === 'string' ? 'Unsent · ' + s.draft : '',
      ]
        .filter(Boolean)
        .join('\n\n')
    })
    .join('\n\n————————\n\n')
}
