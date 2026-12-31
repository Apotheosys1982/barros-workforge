import { findModule } from '../module-guide.js'
import { resolvePassage, validPassageRef } from '../passage.js'
import { uid, now, schema, esc as e, validId, validDate, plain, download } from './shared.js'

const fields = 'body,createdAt,id,moduleId,projectId,revision,sourceRefs,tags,updatedAt'
const safeText = (t, limit) => plain(t, limit) && t.trim().length > 0
export function validateNote(n) {
  if (
    !n ||
    Object.getPrototypeOf(n) !== Object.prototype ||
    Object.keys(n).sort().join(',') !== fields ||
    !validId(n.id) ||
    !Number.isSafeInteger(n.revision) ||
    n.revision < 1 ||
    !safeText(n.body, 32000) ||
    !(n.moduleId === '' || (typeof n.moduleId === 'string' && findModule(n.moduleId))) ||
    !(n.projectId === '' || validId(n.projectId)) ||
    !Array.isArray(n.tags) ||
    n.tags.length > 12 ||
    n.tags.some((t) => !safeText(t, 40) || t.includes(',') || t !== t.trim()) ||
    new Set(n.tags.map((t) => t.toLowerCase())).size !== n.tags.length ||
    !Array.isArray(n.sourceRefs) ||
    n.sourceRefs.length > 1 ||
    n.sourceRefs.some((r) => !n.moduleId || !validPassageRef(n.moduleId, r)) ||
    !validDate(n.createdAt) ||
    !validDate(n.updatedAt) ||
    n.updatedAt < n.createdAt
  )
    throw Error('Invalid notebook record. Check the text, up to 12 tags and the lesson reference.')
  return n
}
export function noteVersion({ body, tags = '', moduleId = '', projectId = '', ref }, prev) {
  const seen = new Set()
  const list = []
  for (const raw of tags.split(',')) {
    const tag = raw.trim()
    if (tag && !seen.has(tag.toLowerCase())) {
      seen.add(tag.toLowerCase())
      list.push(tag)
    }
  }
  const stamp = now()
  return validateNote({
    id: prev?.id ?? uid(),
    revision: (prev?.revision ?? 0) + 1,
    body,
    tags: list,
    moduleId,
    projectId,
    sourceRefs: ref ? [ref] : [],
    createdAt: prev?.createdAt ?? stamp,
    updatedAt: stamp,
  })
}
const refOf = (n) => n.sourceRefs[0]
const section = (n) => resolvePassage(n.moduleId, refOf(n))
function source(n) {
  const m = findModule(n.moduleId)
  const title = refOf(n) ? section(n)?.title || 'Earlier source revision' : null
  return [m?.title, title === m?.title ? null : title].filter(Boolean).join(' · ')
}
const normalize = (t) => t.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
export function indexNotes(data) {
  const projects = new Map(data.projects.map((p) => [p.id, p.objective]))
  const entries = data.notes.map((n) => ({
    n,
    text: normalize([n.body, n.moduleId, source(n), projects.get(n.projectId), ...n.tags].join(' ')),
  }))
  return (query = '', moduleId = '', projectId = '') => {
    const tokens = normalize(query).trim().split(/\s+/)
    return entries
      .filter(
        ({ n, text }) =>
          (!moduleId || n.moduleId === moduleId) &&
          (!projectId || n.projectId === projectId) &&
          tokens.every((t) => text.includes(t)),
      )
      .map(({ n }) => n)
  }
}
// A Markdown reader must show even pasted markup as literal text. Pick a
// delimiter longer than any backtick run, leaving the saved body untouched.
const fence = (t) => {
  const delim = String.fromCharCode(96).repeat(
    Math.max(2, ...(t.match(/\x60+/g) || []).map((v) => v.length)) + 1,
  )
  return delim + 'text\n' + t + '\n' + delim
}
export function notebookExport(notes, format) {
  notes.forEach(validateNote)
  if (format === 'json') return JSON.stringify({ schema, kind: 'notebook', notes }, null, 2)
  return (
    '# WorkForge notebook\n\n' +
    notes
      .map((n) =>
        [
          '## ' + (source(n) || 'Independent note'),
          'Revision ' + n.revision + ' · ' + n.updatedAt,
          n.moduleId
            ? 'Lesson ' +
              n.moduleId +
              (refOf(n) ? ' · passage ' + refOf(n).id + ' · source digest ' + refOf(n).digest : '')
            : '',
          n.projectId ? 'Project ' + n.projectId : '',
          n.tags.length ? 'Tags\n\n' + fence(n.tags.join(', ')) : '',
          fence(n.body),
        ]
          .filter(Boolean)
          .join('\n\n'),
      )
      .join('\n\n') +
    '\n'
  )
}

function select(list, first, chosen = '') {
  return (
    '<option value="">' +
    e(first) +
    '</option>' +
    list
      .map(
        ([id, name]) =>
          '<option value="' +
          e(id) +
          '" ' +
          (id === chosen ? 'selected' : '') +
          '>' +
          e(name) +
          '</option>',
      )
      .join('')
  )
}
function projects(data) {
  return data.projects.map((p) => [p.id, p.objective.slice(0, 100)])
}
export function editor(ctx, item, n) {
  const ref = n ? refOf(n) : item?.ref
  const title = n
    ? source(n)
    : [findModule(ref?.readingId)?.title, item?.title].filter(Boolean).join(' · ')
  return `<form class="ul-section" id="learn-editor">
 <h2>${n ? 'Edit note' : 'New note'}</h2>
 ${title ? `<label class="ul-row"><input type="checkbox" name="linked" checked>Link to ${e(title)}</label>` : ''}
 <label>Note<textarea required maxlength="32000" rows="5" name="body" placeholder="What would you change next time?"></textarea></label>
 <label>Tags <span class="ul-muted">Separate with commas</span><input name="tags" maxlength="510" value="${e(n?.tags.join(', '))}"></label>
 ${ctx.data.projects.length ? `<label>Project<select name="project">${select(projects(ctx.data), 'No project', n ? n.projectId : ctx.data.active)}</select></label>` : ''}
 <div class="ul-actions"><button type="submit" class="ul-primary">${n ? 'Save changes' : 'Save note'}</button><button type="button" data-close-note>Cancel</button></div>
 <p class="ul-muted">Saved in this browser. Keep sensitive information out. Notes stay out of chat unless you copy them yourself.</p>
 <p role="alert" data-error></p>
 </form>`
}
export function openEditor(ctx, item, n = null, prefill = '') {
  const target = ctx.root.querySelector('#learn-note-slot')
  const existing = target.querySelector('form')
  if (existing?.dataset.changed && !confirm('Discard the unsaved note?')) return
  target.innerHTML = editor(ctx, item, n)
  const form = target.querySelector('form')
  const body = form.elements.body
  const initial = n?.body ?? prefill
  body.value = initial
  form.oninput = () => (form.dataset.changed = 'yes')
  form.querySelector('[data-close-note]').onclick = () => {
    if (form.dataset.changed && !confirm('Discard this edit?')) return
    target.replaceChildren()
    ctx.root.querySelector('[data-add-note]')?.focus()
  }
  form.onsubmit = async (ev) => {
    ev.preventDefault()
    const submit = form.querySelector('[type="submit"]')
    if (submit.disabled) return
    submit.disabled = true
    try {
      const link = form.elements.linked?.checked
      const note = noteVersion(
        {
          body: body.value === initial.replace(/\r\n?/g, '\n') ? initial : body.value,
          tags: form.elements.tags.value,
          moduleId: link ? (n?.moduleId ?? item.ref.readingId) : '',
          ref: link ? (n ? refOf(n) : item.ref) : null,
          projectId: form.elements.project?.value || '',
        },
        n,
      )
      await ctx.save(
        { notes: [note, ...ctx.data.notes.filter((x) => x.id !== note.id)] },
        n ? 'Note updated.' : 'Saved in Notebook.',
      )
    } catch (err) {
      form.querySelector('[data-error]').textContent = err.message
    } finally {
      submit.disabled = false
    }
  }
  body.focus()
}
export function notebook(ctx, active) {
  const ids = [...new Set(ctx.data.notes.map((n) => n.moduleId).filter(Boolean))]
  return `<p class="ul-kicker">Personal workspace</p><h1 class="ul-title">Notebook</h1>
 <p class="ul-lead">Keep the wording that worked and what you’d check next. Select a lesson or project to return to its notes.</p>
 <div class="ul-actions"><button class="ul-primary" data-add-note>New note</button>${active ? `<button data-linked>Note for ${e(findModule(active.ref.readingId).title)}</button>` : ''}</div>
 <div id="learn-note-slot"></div>
 <section class="ul-section"><label>Search notes<input type="search" maxlength="220" id="learn-search" placeholder="Search text, tags or sources"></label>
 <div class="ul-grid"><label>Lesson<select id="learn-module">${select(
   ids.map((id) => [id, findModule(id).title]),
   'All lessons',
 )}</select></label>
 <label>Project<select id="learn-project">${select(projects(ctx.data), 'All projects')}</select></label></div>
 <p id="learn-count" class="ul-muted" role="status"></p>
 <div class="ul-actions"><button data-note-file="md">Download Markdown</button><button data-note-file="json">Download JSON</button></div>
 <p class="ul-muted">Exports include the matching notes and references. Use <a href="#studio/portfolio">Portfolio</a> for a restorable backup.</p>
 </section><div id="learn-matches"></div>`
}
export function bindNotes(ctx, active) {
  const $ = (s) => ctx.root.querySelector(s)
  const index = indexNotes(ctx.data)
  const matches = () =>
    index($('#learn-search').value, $('#learn-module').value, $('#learn-project').value)
  const render = () => {
    const list = matches()
    $('#learn-count').textContent =
      list.length + ' of ' + ctx.data.notes.length + ' notes selected for export'
    ctx.root.querySelectorAll('[data-note-file]').forEach((b) => (b.disabled = !list.length))
    $('#learn-matches').innerHTML =
      list
        .map((n) => {
          const project = ctx.data.projects.find((p) => p.id === n.projectId)
          return `<article class="ul-section" data-note-id="${n.id}">
 <p class="ul-muted">${e(new Date(n.updatedAt).toLocaleDateString())} · Revision ${n.revision}</p>
 ${n.moduleId ? `<h2><a href="#${e(n.moduleId)}">${e(source(n))}</a></h2>` : ''}
 ${project ? `<p>Project · ${e(project.objective)}</p>` : ''}
 <div class="learn-text">${e(n.body)}</div>
 ${n.tags.length ? `<p class="ul-muted">${e(n.tags.join(' · '))}</p>` : ''}
 <div class="ul-actions"><button aria-label="Edit note from ${e(new Date(n.updatedAt).toLocaleString())}" data-note-action="edit">Edit</button>${section(n) ? '<button data-note-action="source">Revisit passage</button>' : ''}<button aria-label="Delete note from ${e(new Date(n.updatedAt).toLocaleString())}" data-note-action="delete">Delete</button></div></article>`
        })
        .join('') ||
      `<p>${ctx.data.notes.length ? 'No notes match these filters.' : 'Save a note here or open the tutor beside a lesson to keep a passage with your own words.'}</p>`
  }
  for (const id of ['search', 'module', 'project']) $('#learn-' + id).oninput = render
  $('[data-add-note]').onclick = () => openEditor(ctx)
  if (active) $('[data-linked]').onclick = () => openEditor(ctx, active)
  ctx.root.querySelectorAll('[data-note-file]').forEach(
    (b) =>
      (b.onclick = () => {
        const fmt = b.dataset.noteFile
        download(
          'workforge-notes.' + fmt,
          notebookExport(matches(), fmt),
          fmt === 'json' ? 'application/json' : 'text/markdown',
        )
      }),
  )
  $('#learn-matches').onclick = async (ev) => {
    const b = ev.target.closest('[data-note-action]')
    if (!b) return
    const n = ctx.data.notes.find((n) => n.id === b.closest('[data-note-id]').dataset.noteId)
    if (!n) return
    if (b.dataset.noteAction === 'edit') return openEditor(ctx, null, n)
    if ($('#learn-editor')?.dataset.changed && !confirm('Leave this unsaved note?')) return
    if (b.dataset.noteAction === 'source') {
      if (!section(n))
        return ctx.flash('The source changed. Open the current lesson before linking again.')
      await ctx.save({ lesson: n.moduleId, section: refOf(n).id }, '', false)
      ctx.go('tutor')
    }
    if (
      b.dataset.noteAction === 'delete' &&
      confirm('Delete this note from this browser? This won’t remove previously downloaded copies.')
    )
      await ctx.save({ notes: ctx.data.notes.filter((x) => x !== n) }, 'Note removed.')
  }
  render()
}
