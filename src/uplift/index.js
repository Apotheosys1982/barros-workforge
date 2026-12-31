import { guidance } from './guidance.js'
import { esc } from './shared.js'
import * as learn from './learn.js'
import * as projectUI from './project.js'
import * as portfolio from './portfolio.js'
import * as sim from './scenarios.js'
import * as plan from './plan.js'
import * as team from './team.js'
import { read, write, empty } from './store.js'
import { currentEvidence } from './project-model.js'
import { findModule } from '../module-guide.js'

const tabs = {
  home: 'Overview',
  paths: 'Paths',
  tutor: 'Tutor',
  notes: 'Notebook',
  project: 'Projects',
  sim: 'Simulations',
  plan: '90-day plan',
  portfolio: 'Portfolio',
  team: 'Facilitator',
}
const go = (tab) => {
  location.hash = 'studio/' + tab
}
const pages = {
  paths: learn,
  notes: learn,
  tutor: learn,
  project: projectUI,
  portfolio,
  team,
  plan,
  sim,
}
const doors = [
  ['paths', 'Choose a learning path', 'Find a starting point for your role or explore freely.'],
  ['tutor', 'Learn with your tutor', 'Inspect a lesson, a worked example and a way to check it.'],
  ['notes', 'Open your notebook', 'Collect source passages, exact prompts and your own observations.'],
  ['sim', 'Practice a decision', 'Compare perspectives on a disputed invoice or a customer escalation.'],
  [
    'plan',
    'Plan a 90-day trial',
    'Choose a workflow and decide what evidence would justify expanding it.',
  ],
  ['team', 'Teach a group', 'Adapt a handout and review consented, local evidence.'],
]
function home({ data, project }) {
  const role = learn.roles.find((r) => r.id === data.role)
  return `<div class="ul-hero"><div><p class="ul-kicker">WorkForge · Project Studio</p><h1 class="ul-title">${project ? 'Continue your project.' : 'Bring your own problem.'}</h1>
 <p class="ul-lead">${project ? esc(project.objective) : 'Start with something you want to change. Build a usable instruction, calculation or macro, test it and take the result with you.'}</p>
 <div class="ul-actions"><a class="ul-primary" href="#studio/project">${project ? 'Open project' : 'Start a project'} →</a><a class="ul-button" href="#studio/paths">${role ? esc(role.title) : 'Find my path'}</a></div></div>
 <aside><p class="ul-kicker">On this device</p>
 ${[
   ['projects', 'Projects', 'project'],
   ['notes', 'Notes', 'notes'],
   ['scenarios', 'Practice cases', 'sim'],
 ]
   .map(([key, label, d]) => `<a href="#studio/${d}">${label}<strong>${data[key].length}</strong></a>`)
   .join('')}
 <a href="#studio/portfolio">Evidence portfolio <strong>↗</strong></a></aside></div>
 ${
   data.projects.length
     ? `<h2>Recent projects</h2>${data.projects
         .slice(0, 4)
         .map(
           (p) =>
             `<button data-work="${p.id}" class="ul-work">${esc(p.objective)}<small>Revision ${p.revision} · ${currentEvidence(p).length} current checks and reviews →</small></button>`,
         )
         .join('')}`
     : ''
 }
 <h2>Explore your workspace</h2><div class="ul-directory">${doors.map(([id, title, body]) => `<a href="#studio/${id}"><strong>${title} ↗</strong><span>${body}</span></a>`).join('')}</div>
 <p class="ul-muted">No login or model required. Projects and notes stay in this browser profile. Use fictional or approved data. Save a personal portfolio before clearing site data.</p>`
}
async function validate(data) {
  const { team: local, ...personal } = data
  await portfolio.validatePersonal(personal)
  team.validateTeam(local)
  await team.checkTeam(local)
}
export async function mount(root, path, ask) {
  const [, raw, id] = path.split('/')
  const tab = Object.hasOwn(tabs, raw) ? raw : 'home'
  let state,
    busy = false
  root.innerHTML = `<nav aria-label="Project Studio" class="ul-tabs">${Object.entries(tabs)
    .map(
      ([key, title]) =>
        `<a href="#studio/${key}" ${tab === key ? 'aria-current="page"' : ''}>${title}</a>`,
    )
    .join(
      '',
    )}</nav><div id="ul-flash" role="status" aria-live="polite"></div><div id="ul-body">Opening local workspace…</div>`
  const panel = root.querySelector('#ul-body'),
    status = root.querySelector('#ul-flash')
  let timeout
  const flash = (msg) => {
    clearTimeout(timeout)
    status.textContent = msg || ''
    if (msg)
      timeout = setTimeout(() => {
        if (status.isConnected) status.textContent = ''
      }, 6500)
  }
  const ctx = { root: panel, tab, ask, flash, go, save }
  function sync() {
    const data = state.data
    ctx.data = data
    ctx.project = data.projects.find((p) => p.id === data.active)
    ctx.source = {
      moduleId: data.lesson,
      sectionId: data.section,
      projectId: data.active,
      sourceRefs: ctx.project?.artifacts.at(-1)?.sourceRefs || [],
    }
    ctx.backup = state.backup
  }
  function paint(message) {
    if (!root.isConnected) return
    const page = pages[tab]
    panel.innerHTML =
      (page ? page.render(ctx) : home(ctx)) +
      guidance(ctx) +
      '<div class="ul-end"><a href="#studio/home">Project Studio</a><a href="#studio/portfolio">Save or restore</a><a href="#settings">Local AI settings</a></div>'
    if (page) page.bind(ctx)
    else
      for (const b of panel.querySelectorAll('[data-work]'))
        b.onclick = async () => {
          await save({ active: b.dataset.work }, '', false)
          go('project')
        }
    document.title = tabs[tab] + ' · Project Studio · WorkForge'
    flash(message)
  }
  async function save(patch, message = '', redraw = true, mode = 'save') {
    if (busy) throw Error('A change is still saving.')
    busy = true
    try {
      const data = mode === 'clear' ? { ...empty(), team: state.data.team } : { ...state.data, ...patch }
      await validate(data)
      state = await write(state.token, data, mode)
      sync()
      if (redraw) paint(message)
      else if (message) flash(message)
      return true
    } catch (e) {
      flash(e.message)
      throw e
    } finally {
      busy = false
    }
  }
  try {
    state = await read()
    await validate(state.data)
    sync()
    if (!root.isConnected) return
    if (['tutor', 'notes', 'project'].includes(tab) && id && findModule(id)) {
      if (id !== state.data.lesson) await save({ lesson: id, section: '' }, '', false)
      history.replaceState(history.state, '', '#studio/' + tab)
    }
    paint()
    const chosen = root.querySelector('[aria-current]')
    if (chosen) {
      const nav = chosen.parentElement
      const previous = chosen.previousElementSibling
      nav.scrollLeft =
        chosen.offsetLeft + chosen.offsetWidth <= nav.clientWidth
          ? 0
          : previous && previous.offsetWidth + chosen.offsetWidth + 32 < nav.clientWidth
            ? previous.offsetLeft
            : chosen.offsetLeft
    }
  } catch (e) {
    panel.textContent =
      'Unable to open this local workspace. ' +
      e.message +
      ' Your original records have been left in place.'
  }
}
