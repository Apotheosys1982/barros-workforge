import { projects, workedProject, sample } from './course.js'
import { esc, mountBoard, report } from './board.js'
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
const sessions = new Map(),
  originals = new Map()
export function workshop(r) {
  const j = Number(r.split('-')[1] || 0),
    t = r.endsWith('-transfer'),
    s = workedProject(j)
  const dispatch = r.endsWith('dispatch')
  if (t) s.threshold = String(projects[j].second)
  if (dispatch) {
    s.title = 'Dispatch handoff'
    s.audience = 'Dispatch lead'
    s.queue = {
      limit: 30,
      rows: [
        ['A', 'West', 'Meter', 'Open', 30],
        ['B', 'West', 'Pump', 'Closed', 80],
        ['C', 'East', 'Valve', 'Open', 40],
      ],
    }
  }
  const config = sessions.get(r) || sample(j, t || dispatch, s)
  if (!originals.has(r)) originals.set(r, structuredClone(config))
  sessions.set(r, config)
  return `<section class="wrap page" id="course"><h1>Dashboard builder</h1><p>Get a coding assistant to build a report you can check. Copy the request below into your coding tool, ask for a single HTML file and open it locally. The working example here is your reference. Save HTML keeps an offline copy of this example.</p><div class="actions">${projects.map((p, i) => '<a class="outline" href="#workshop-' + i + '-0">' + esc(p.title) + '</a>').join('')}<a class="outline" href="#workshop-0-0-dispatch">Dispatch</a></div>
 <p>${esc(dispatch ? 'At a 30 minute cutoff, A is on time, B is closed and C needs attention. The two open calls average 35 minutes.' : t ? projects[j].challenge : projects[j].example)}</p>
 <p id="boardExpected"></p><button class="outline" data-copy="boardPrompt">Copy build prompt</button>
 <p>Change one condition in the same chat</p><pre id="boardFollow">${esc(['Add a separate count for open jobs exactly at the cutoff. Keep them in the average and out of the late list.', 'Also show the rate across all opportunities. Keep the closed rate beside it and label both denominators.', 'Show the signed total beside the gross difference, keeping incomplete lines separate. Equal totals with different quantities must stay flagged.'][j])} Return the complete updated HTML and explain what changed.</pre><button class="outline" data-copy="boardFollow">Copy revision</button>
 <div id="liveBoard"></div><button id="saveBoard" class="primary">Save HTML</button><p role="status" id="exportState"></p><h2>Prompt for a coding assistant</h2><pre id="boardPrompt"></pre><button data-copy="boardPrompt">Copy prompt</button><a class="textlink" href="#workshop-${j}-0${t ? '' : '-transfer'}">${t ? 'Original data' : 'Adapt to a different case'} →</a> <a class="textlink" href="#academy">All dashboards →</a></section>`
}
export function afterCourse() {
  const root = document.querySelector('#liveBoard')
  if (!root) return
  const c = sessions.get(location.hash.slice(1))
  const base = originals.get(location.hash.slice(1))
  const rows = mountBoard(root, base)
  if (JSON.stringify(c.rows) !== JSON.stringify(base.rows)) {
    root.querySelector('textarea').value = JSON.stringify(c.rows)
    root.querySelector('[data-board=apply]').click()
  }
  function update() {
    const values = rows()
    if (values) c.rows = structuredClone(values)
    const result = values && report(c, values)
    const check = values
      ? 'All teams · ' +
        result.caption +
        ' → ' +
        (result.result ?? 'no comparable rows') +
        ' ' +
        c.unit +
        '. Priority IDs in source order — ' +
        (result.ids.split('').join(', ') || 'none') +
        '.'
      : 'Apply valid data to refresh the example.'
    document.querySelector('#boardExpected').textContent = check
    document.querySelector('#boardPrompt').textContent = values
      ? 'Build one offline HTML dashboard using semantic tables, filters, a responsive chart and a JSON backup. No network or external changes. Reject duplicate IDs and missing fields. Show ' +
        c.metric +
        ' using ' +
        {
          operations:
            'total open minutes divided by open jobs. Only open jobs over ' +
            c.threshold +
            ' minutes are late',
          crm:
            '100 × Won divided by Won plus Lost. New and Proposal are stale above ' +
            c.threshold +
            ' idle days. Keep repeated contacts separate',
          transactions:
            'sum the absolute difference between ordered × unitCents and entered × priceCents for each complete row and divide by 100. Flag missing entries and quantity or price mismatches independently',
        }[c.kind] +
        '. Show an unavailable value when the denominator is zero. Team filters change totals. Search changes only visible rows. Expected output — ' +
        check +
        ' Recompute after edits. Use this fictional configuration · ' +
        JSON.stringify(c)
      : 'Apply valid changes before creating a prompt.'
    return values
  }
  update()
  root.addEventListener('click', update)
  root.querySelector('textarea').addEventListener('input', update)
  document.querySelector('#saveBoard').onclick = () => {
    const values = update()
    document.querySelector('#exportState').textContent = values
      ? 'Saved applied values. Filters and decisions are temporary.'
      : 'Apply changes or restore the example first.'
    if (values)
      download('dashboard.html', html({ ...c, rows: values }), 'text/html')
  }
}
