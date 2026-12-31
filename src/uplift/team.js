import { download, esc, fileText, now } from './shared.js'
import { handout, illustrations } from './team-kit.js'
import {
  roleLabels,
  skills,
  importSummary,
  report,
  periodDays,
  prepareSummary,
  consentedFile,
  forgetSummary,
  maxSummaryBytes,
} from './team-data.js'
import { validateProject } from './project-model.js'

export { teamInitial, validateTeam, checkTeam } from './team-data.js'

function kit(team) {
  return `<details class="ul-section">
    <summary>Workshop kit · 35 minutes</summary>
    <h2>Teach someone to check the work</h2>
    <p>Lead a pair from a request with missing facts to a revised message, a calculation they can run and a second task they choose. Read the answers together before trying a new setting.</p>
    <ol>
      <li><a href="#WF-M02">Describe the outcome and limits</a> before opening a tool.</li>
      <li><a href="#B05-02">Reconcile two sources</a> when an earlier assumption changes.</li>
      <li><a href="#WF-M17">Test a failure</a> and keep both versions in <a href="#studio/project">Project Studio</a>.</li>
      <li><a href="#B12-02">Document the work</a> for a colleague to repeat.</li>
    </ol>
    <label for="team-kit">Edit the instructor and learner handout</label>
    <textarea id="team-kit" rows="14" maxlength="24000">${esc(team.handout || handout)}</textarea>
    <p class="ul-muted">Save to this browser or download the text as it appears here. Download before following a lesson link if you have unsaved edits.</p>
    <div class="ul-actions"><button id="team-store" class="ul-primary">Save handout</button>
    <button id="team-print">Download Markdown</button><button id="team-reset">Load original text</button></div>
  </details>`
}

function share({ data, project }) {
  return `<details class="ul-section">
    <summary>Share a project with a facilitator</summary>
    <h2>Choose what leaves this browser</h2>
    <p>The summary contains one saved revision and its check results. It includes a random ID kept by this WorkForge profile for grouping projects, dates and file fingerprints. Your objective, draft, notes, source files, feedback text and reviewer names stay here.</p>
    ${
      data.projects.length
        ? `
      <form id="team-preview">
        <label for="team-project">Saved project</label>
        <select id="team-project" required>${data.projects.map((p) => `<option value="${esc(p.id)}" ${p.id === project?.id ? 'selected' : ''}>${esc(p.objective.slice(0, 96))} · r${p.revision}</option>`).join('')}</select>
        <div class="ul-grid">
          <div><label for="team-alias">Learner alias</label><input id="team-alias" maxlength="36" required placeholder="Use a pseudonym"></div>
          <div><label for="team-label">Use case to share</label><input id="team-label" maxlength="120" required placeholder="For example, compare quotes"></div>
        </div>
        <label for="team-blocker">Blocker to share, if any</label><input id="team-blocker" maxlength="140">
        <p class="ul-muted">Use fictional or cleared details. Share the downloaded file manually with the intended facilitator. A local deletion cannot recall other copies.</p>
        <button type="submit" class="ul-primary">Preview summary</button>
      </form>
      <div id="team-outbound"></div>`
        : `<p><a href="#studio/project">Save your first project</a> before making a summary. You can share a draft while work is incomplete.</p>`
    }
  </details>`
}

const finding = (status) =>
  ({ pass: 'Positive', fail: 'Revise', 'review-needed': 'Open' })[status] || 'Unreviewed'
const progress = (r) => (!r.checked ? 'Draft' : r.clear ? 'Checks passed' : 'Checks failed')
function metrics(r, demo) {
  return `<section class="ul-section">
    <p class="ul-kicker">${demo ? 'Synthetic examples · separate from imports' : 'Imported evidence · this browser'}</p>
    <h2>${r.projects ? r.projects + ' project' + (r.projects === 1 ? '' : 's') + ' from ' + r.people + ' learner ID' + (r.people === 1 ? '' : 's') : 'No summaries yet'}</h2>
    ${
      !r.projects
        ? '<p>Ask each participant to preview and share a summary for a project they choose. A draft can identify a blocker before anyone runs a check.</p>'
        : `
    <p>${r.current} current · ${r.projects - r.current} outside the ${periodDays}-day window</p>
    ${
      r.current
        ? `<dl class="team-totals">
      ${[
        ['Checks run', r.checked],
        ['Structure passed', r.clear],
        ['Self-review', r.self],
        ['Human review', r.reviewed],
      ]
        .map(([title, n]) => `<div><dt>${title}</dt><dd>${n} / ${r.current}</dd></div>`)
        .join('')}
    </dl>`
        : ''
    }
    <p class="ul-muted">Each count uses current projects as its denominator. Drafts count from the revision date, checked work from its test date. Reviews include requests for changes. A learner ID identifies a local profile. Several people may use one profile.</p>
    <h3>Practice by role</h3>
    ${
      r.groups
        .map(
          (g) => `<div class="ul-card">
      <strong>${esc(roleLabels[g.role])} · ${g.count} current</strong>
      ${g.skills.map((s) => `<p>${esc(skills[s.type])} — ${s.count ? `${s.clear} of ${s.count} passed checks, ${s.reviewed} reviewed by a person` : 'No checked example'}</p>`).join('')}
    </div>`,
        )
        .join('') || '<p>Request a fresh check to refresh the report.</p>'
    }
    <h3>Cases and next steps</h3>
    ${r.rows.map((row) => record(row, demo)).join('')}`
    }
    </section>`
}

function record(r, demo) {
  return `<article class="ul-card">
    <p class="ul-kicker">${esc(r.alias)} · ${esc(roleLabels[r.role])} · r${r.revision}</p>
    <h3>${esc(r.useCase)}</h3>
    <p>${r.stale ? 'Older evidence · ' : ''}${progress(r)} · ${esc((r.latest ? new Date(r.latest).toISOString() : r.updatedAt).slice(0, 10))} UTC</p>
    <p class="ul-muted">Self · ${finding(r.self)} &nbsp; Human · ${finding(r.human)}</p>
    ${r.blocker ? `<p><strong>Blocker</strong> — ${esc(r.blocker)}</p>` : ''}
    <p><strong>Next</strong> — ${esc(r.next)}</p>
    ${
      demo
        ? ''
        : `<details><summary>Evidence and retention</summary>
      <p>Project ${esc(r.projectId)} · ${esc(skills[r.artifactType] || 'No current artifact')}</p>
      ${r.artifactHash ? `<p>Artifact SHA-256 · ${esc(r.artifactHash)}</p>` : ''}
      <ul>${r.checks.map((e) => `<li>${esc(e.criterionId)} · ${esc(e.checkKind)} · ${esc(e.status)}<br><small>${esc(e.timestamp)}</small></li>`).join('')}</ul>
      <p>Delete removes this summary. Revoke also retains the project ID to block reimport in this browser. Neither action alters the original or any other copy.</p>
      <div class="ul-actions"><button data-team-remove="delete" data-key="${esc(r.projectId)}">Delete summary</button>
      <button data-team-remove="revoke" data-key="${esc(r.projectId)}">Revoke locally</button></div>
    </details>`
    }
  </article>`
}

function summaryPreview(payload) {
  const [p] = payload.manifest
  return `<div class="ul-card">
    <strong>${esc(payload.learnerAlias)} · ${esc(roleLabels[p.role])} · r${p.revision}</strong>
    <p>${esc(p.useCase)} · ${esc(p.status)}</p>
    ${p.blocker ? `<p>Blocker — ${esc(p.blocker)}</p>` : ''}
    <ul>${payload.evidenceRefs.map((e) => `<li>${esc(e.checkKind)} · ${esc(e.criterionId)} · ${esc(e.status)}</li>`).join('')}</ul>
    <details><summary>Inspect all fields</summary><pre tabindex="0" aria-label="Summary fields">${esc(JSON.stringify(payload, null, 2))}</pre></details>
  </div>`
}

export function render(ctx) {
  const { team } = ctx.data
  return `<div id="team-room">
    <p class="ul-kicker">Facilitator toolkit</p>
    <h1 class="ul-title">Teach the handoff</h1>
    <p class="ul-lead">Run a workshop, collect only the summaries learners choose to share and see where the group needs another example.</p>
    ${kit(team)}
    ${share(ctx)}
    <section class="ul-section">
      <h2>Cohort report</h2>
      <p>This local report uses the latest shared revision of each project. Checks describe output structure. Review findings are reported by participants and cannot establish identity, mastery or adoption.</p>
      <label for="team-file">Preview a consented summary file</label>
      <input type="file" id="team-file" accept=".json,application/json">
      <p class="ul-muted">Project summaries only · up to 24 KB. Imports stay on this device. Anyone with access to this browser profile can read them.</p>
      <div id="team-inbound"></div>
      <div id="team-report">${metrics(report(team.records), false)}</div>
      <details id="team-samples"><summary>Explore three synthetic participants</summary>
        <p>Illustrative records only. These examples never enter your report.</p>
        ${metrics(report(illustrations(now())), true)}
      </details>
    </section>
  </div>`
}

export function bind(ctx) {
  const { root, data, flash, save } = ctx
  const team = data.team
  const el = (id) => root.querySelector('#team-' + id)
  function listen(target, event, task) {
    target?.addEventListener(event, async (e) => {
      e.preventDefault()
      try {
        await task(e)
      } catch (err) {
        flash(
          err instanceof SyntaxError ? 'Invalid JSON file. Choose an unmodified summary.' : err.message,
        )
      }
    })
  }
  const kitText = () => {
    const text = el('kit').value
    if (!text.trim()) throw Error('Write or load a handout first.')
    return text
  }
  listen(el('store'), 'click', () =>
    save({ team: { ...team, handout: kitText() } }, 'Handout saved in this browser.'),
  )
  listen(el('print'), 'click', () => download('workforge-clinic.md', kitText(), 'text/markdown'))
  listen(el('reset'), 'click', () => {
    if (confirm('Replace the current text with the original? Save to keep the change.'))
      el('kit').value = handout
  })
  const form = el('preview')
  let revision = 0
  form?.addEventListener('input', () => {
    revision++
    el('outbound').replaceChildren()
  })
  listen(form, 'submit', async () => {
    const v = ++revision
    const project = data.projects.find((p) => p.id === el('project').value)
    if (!project) throw Error('Choose a project.')
    await validateProject(project)
    if (v !== revision || !form.isConnected) return
    const payload = prepareSummary(project, team.learnKey, {
      alias: el('alias').value,
      useCase: el('label').value,
      blocker: el('blocker').value,
    })
    el('outbound').innerHTML = `<h3 tabindex="-1" id="team-ready">File preview</h3>
      <p>The file below is only a preview. Downloading confirms the consent field and adds a checksum.</p>
      ${summaryPreview(payload)}
      <label class="team-consent"><input type="checkbox" id="team-consent"> I consent to share these fields for facilitator review.</label>
      <button class="ul-primary" id="team-download" disabled>Download summary</button>`
    el('ready').focus()
    const consent = el('consent'),
      button = el('download')
    consent.onchange = () => {
      button.disabled = !consent.checked
    }
    listen(button, 'click', async () => {
      const text = await consentedFile(payload, consent.checked)
      if (v === revision && consent.checked && button.isConnected) {
        download('workforge-cohort-summary.json', text, 'application/json')
        consent.checked = false
        button.disabled = true
        flash('File prepared. Share it manually only with the intended facilitator.')
      }
    })
  })
  const file = el('file')
  let selection = 0
  listen(file, 'change', async () => {
    const seq = ++selection
    el('inbound').replaceChildren()
    if (!file.files.length) return
    const item = file.files[0]
    file.value = ''
    const text = await fileText(item, maxSummaryBytes)
    const next = await importSummary(team, text)
    if (seq !== selection || !file.isConnected) return
    const replaces = next.records.length === team.records.length
    el('inbound').innerHTML = `<h3 id="team-check" tabindex="-1">Review this import</h3>
      <p>The file has a matching checksum and a consent statement. Verify the sender and their consent separately.</p>
      ${summaryPreview(next.records.at(-1))}
      <div class="ul-actions"><button id="team-add" class="ul-primary">${replaces ? 'Replace earlier summary' : 'Import into cohort'}</button>
      <button id="team-cancel">Cancel import</button></div>`
    el('check').focus()
    listen(el('cancel'), 'click', () => {
      file.value = ''
      el('inbound').replaceChildren()
      file.focus()
    })
    listen(el('add'), 'click', () => save({ team: next }, 'Cohort updated in this browser.'))
  })
  for (const button of root.querySelectorAll('[data-team-remove]'))
    listen(button, 'click', () => {
      const revoke = button.dataset.teamRemove === 'revoke'
      if (
        confirm(
          revoke
            ? 'Delete this summary and block its project ID from future imports here?'
            : 'Delete this summary from this browser?',
        )
      )
        return save(
          { team: forgetSummary(team, button.dataset.key, revoke) },
          revoke ? 'Local sharing revoked.' : 'Summary deleted.',
        )
    })
}
