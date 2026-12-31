import { findModule, levels, searchModules } from './module-guide.js'
import { findArticle } from './books.js'
import { threadIndex, chatTitle, active, eligible } from './threads.js'
import { esc } from './board.js'
import { navigation } from './studio-home.js'

export const emblem =
  '<svg class="studio-mark" aria-hidden="true" viewBox="0 0 28 26" fill="currentColor"><path d="M1 3l6 3v12l-6-3zm9 3 7-4v18l-7 4zm10-1 7-3v12l-7 4z"/></svg>'
export function tray(route, icon) {
  return `<div class="brand"><a href="#home">${emblem} WorkForge</a><button id="shut" aria-label="Close menu">${icon('x')}</button></div>
  <button id="new-thread">${icon('square-pen')} New chat</button>
  <label class="tray-search">${icon('search')}<input id="search" type="search" aria-label="Search chats and modules" placeholder="Search chats and modules" autocomplete="off"></label>
  <div id="tray-scroll">
    <a href="#coordinator" class="coord" ${route === 'coordinator' ? 'aria-current="page"' : ''}>${icon('workflow')} Executive Coordinator</a>
    <a href="#studio/home" class="coord" ${route.startsWith('studio/') ? 'aria-current="page"' : ''}>${icon('book-open')} Project Studio</a>
    <div id="chat-list"></div>
    <div id="tree"></div>
    <div class="work-links">${navigation(route, icon)}</div>
  </div>
  <div class="tray-end"><button id="storage-link" data-open="prefs">${icon('history')} <span></span></button><a href="#settings" aria-label="Settings">${icon('settings-2')}</a></div>`
}
const folds = new Map()
export function section(
  id,
  name,
  html,
  expanded = true,
  search = false,
  number = '',
) {
  return `<details data-fold="${id}" ${search || (folds.get(id) ?? expanded) ? 'open' : ''}><summary>${number ? '<b>' + number + '</b>' : ''}${esc(name)}</summary>${html}</details>`
}
export function rememberFold(details) {
  if (details.dataset.fold) folds.set(details.dataset.fold, details.open)
}
export function moduleRow(a, title = a.title) {
  return `<div class="lesson-link"><a href="#${a.id}" title="${esc(a.title)}">${esc(title)}</a><button type="button" data-discuss="${a.id}" title="Open module" aria-label="Open module for ${esc(a.title)}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" aria-hidden="true"><path d="M3 20l1.4-4A9 9 0 1 1 8 20Z"/></svg></button></div>`
}
const readIcon =
  '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 5Q6 2 2 4v15q4-2 10 1 6-3 10-1V4q-4-2-10 1v15"/></svg>'
function moduleLink(m, current) {
  return `<div class="lesson-link topic-row">
  <a href="#module/${m.id}" data-discuss="${m.id}" ${m.id === current ? 'aria-current="page"' : ''} title="Open module · ${esc(m.title)}">${esc(m.title)}</a>
  <a href="#${m.readingId}" class="read-link" aria-label="Read ${esc(m.title)}" title="Read chapter">${readIcon}</a></div>`
}
export function modules(q, rows, current) {
  const matches = searchModules(q, rows)
  if (!matches.length) return ''
  const groups = levels
    .map((level) => {
      const group = matches.filter((m) => m.level === level)
      return group.length
        ? section(
            'tier-' + level,
            level,
            group.map((m) => moduleLink(m, current)).join(''),
            group.some((m) => m.id === current),
            !!q,
            String(group.length),
          )
        : ''
    })
    .join('')
  return section(
    'volumes',
    'Learning modules',
    groups +
      '<a href="#modules" class="catalogue-link">Browse all modules →</a>',
    true,
    !!q,
  )
}
export function moduleList(q = '') {
  const matches = searchModules(q)
  return (
    levels
      .map((level) => {
        const group = matches.filter((m) => m.level === level)
        return group.length
          ? `<section><h2>${level}</h2>${group.map((m) => `<article><div class="folio">${m.id} · ${esc(m.level)}</div><h3><a href="#module/${m.id}" data-discuss="${m.id}">${esc(m.title)}</a></h3><p>${esc(m.objective)}</p><div><a href="#module/${m.id}" data-discuss="${m.id}">Open module ↗</a> <a href="#${m.readingId}">Resume reading</a></div></article>`).join('')}</section>`
          : ''
      })
      .join('') ||
    '<p>No matching modules. Try a shorter subject or a chapter ID.</p>'
  )
}
export function directory() {
  return `<section class="chapter" id="module-directory"><div class="folio">The AI Operator’s Studio</div><h1>Learning modules</h1><p>Start anywhere. Each title opens the full lesson with a fresh chat available at the bottom. Resume reading to keep the previous discussion, or open a specific thread from Saved or Recent chats.</p><input type="search" id="module-search" aria-label="Search learning modules" placeholder="Search by skill, topic or ID"><div id="directory-list">${moduleList()}</div></section>`
}
export function historyRows(scope, q, icon) {
  const list = threadIndex().filter(
    ({ chat, key }) =>
      !q ||
      chatTitle(chat).toLowerCase().includes(q) ||
      findArticle(key)?.title.toLowerCase().includes(q) ||
      findModule(key)?.title.toLowerCase().includes(q) ||
      chat.draft?.toLowerCase().includes(q) ||
      chat.turns.some((t) =>
        [t.question, t.text, t.generated, t.archivedText].some((v) =>
          v?.toLowerCase().includes(q),
        ),
      ),
  )
  const group = (pin) => {
    const rows = list
      .filter(({ chat }) => !!chat.pinned === pin)
      .map(({ key, chat }) => {
        const label = esc(chatTitle(chat)),
          subject =
            findModule(key) ||
            (key.startsWith('tool:') && key !== 'tool:chat'
              ? {
                  title:
                    key === 'tool:coordinator'
                      ? 'Executive Coordinator'
                      : 'Guide',
                }
              : null)
        const here =
          scope === key && eligible(scope) && active(key).current.id === chat.id
        return `<div class="chat-item" data-key="${esc(key)}" data-id="${chat.id}" ${here ? 'aria-current="true"' : ''}>
        <button data-thread title="${label}">${icon(chat.pinned ? 'bookmark' : chat.draft ? 'pen-line' : 'message-circle')}<span>${label}${subject || chat.draft ? '<small>' + esc([chat.draft ? 'Draft' : '', subject?.title].filter(Boolean).join(' · ')) + '</small>' : ''}</span></button>
        <button data-options aria-label="Options for ${label}" title="Rename, save or delete">${icon('ellipsis')}</button></div>`
      })
      .join('')
    if (q && !rows) return ''
    return section(
      pin ? 'saved' : 'recent',
      pin ? 'Saved chats' : 'Recent chats',
      rows ||
        `<p class="empty-tray">${pin ? 'Use the bookmark in a chat to save it here.' : 'Start a chat or discuss a reading below.'}</p>`,
      !!rows || !pin,
      !!q,
    )
  }
  return group(true) + group(false)
}
