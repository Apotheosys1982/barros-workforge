import { findArticle } from './books.js'
import { brief, pathsByStudio } from './brief.js'
import {
  projects,
  workedProject,
  assignment,
  options,
  lessonTitles,
  topics,
  blank,
  prompt,
  graph,
  nodes,
  review,
  execute,
  sample,
  restore,
} from './course.js'
import { esc, mountBoard } from './board.js'
import chapters from '../curriculum/chapters.json' with { type: 'json' }
import bundle from './board.local?raw'
import boardCSS from './board.css?raw'
import './board.css'
import './workshop.css'
export const isWorkshop = (r) =>
  /^workshop-0-[0-4]-dispatch$/.test(r) ||
  /^workshop(?:-[012]-[0-4](?:-transfer)?)?$/.test(r)
function download(file, body, type) {
  const a = document.createElement('a')
  a.download = file
  a.href = URL.createObjectURL(new Blob([body], { type }))
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 3000)
}
function html(c) {
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"><title>${esc(c.title)}</title><style>body{font:17px/1.55 system-ui;background:#f7f6f1;color:#132f25;max-width:1000px;margin:4vw auto;padding:18px}${boardCSS}</style><main id="board"></main><script type="application/json" id="config">${JSON.stringify(c).replaceAll('<', '\\u003c')}</script><script>${bundle.replace(/<\/script/gi, '<\\/script')}</script></html>`
}
const sessions = new Map()
export function workshop(r) {
  const j = Number(r.split('-')[1] || 0),
    t = r.endsWith('-transfer'),
    s = workedProject(j)
  if (r.endsWith('dispatch')) s.queue = true
  const config = sessions.get(r) || sample(j, t, s)
  sessions.set(r, config)
  return `<section class="wrap page" id="course"><h1>Dashboard builder</h1><p>Choose a reference, change its records and save a self-contained HTML dashboard. No connection to operational records.</p><div class="actions">${projects.map((p, i) => '<a class="outline" href="#workshop-' + i + '-0">' + esc(p.title) + '</a>').join('')}<a class="outline" href="#workshop-0-0-dispatch">Dispatch</a></div>
 <div id="liveBoard"></div><button id="saveBoard" class="primary">Save HTML</button><p role="status" id="exportState"></p><h2>Prompt for a coding assistant</h2><pre id="boardPrompt"></pre><button data-copy="boardPrompt">Copy prompt</button><a class="textlink" href="#academy">All dashboards →</a></section>`
}
export function afterCourse() {
  const root = document.querySelector('#liveBoard')
  if (!root) return
  const c = sessions.get(location.hash.slice(1))
  const rows = mountBoard(root, c)
  function update() {
    const values = rows()
    if (values) c.rows = structuredClone(values)
    document.querySelector('#boardPrompt').textContent = values
      ? 'Build one offline HTML dashboard using semantic tables, filters, a responsive chart and a JSON backup. No network or external changes. Reject duplicate IDs and missing fields. Show ' +
        c.metric +
        ' using ' +
        c.formulaLabel +
        '. Use this fictional configuration · ' +
        JSON.stringify(c)
      : 'Apply valid changes before creating a prompt.'
    return values
  }
  update()
  root.addEventListener('click', update)
  document.querySelector('#saveBoard').onclick = () => {
    const values = update()
    document.querySelector('#exportState').textContent = values
      ? 'Saved applied values. Filters and decisions are temporary.'
      : 'Apply changes or restore the example first.'
    if (values)
      download('dashboard.html', html({ ...c, rows: values }), 'text/html')
  }
}
