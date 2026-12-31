import cases from '../curriculum/cases.json' with { type: 'json' }
import { esc } from './board.js'
const notes = new Map()
export function fieldwork(m) {
  const id = m.id,
    c = cases[id],
    draft = notes.get(id) || [c.answer, c.solution, c.answer + ' ' + c.solution]
  notes.set(id, draft)
  const pad = (i, text) =>
    `<label>${text}<textarea data-pad="${i}" maxlength="3000">${esc(draft[i])}</textarea></label>`
  const next = Object.keys(cases)[Object.keys(cases).indexOf(id) + 1]
  return `<section class="fieldwork" data-case="${id}">
 <div class="eyebrow">Case workshop · Fictional</div><h2>${esc(c.name)}</h2>
 <p>${esc(c.scene)}</p><b>${esc(c.task)}</b>
 <h3>Worked approach</h3><p>${esc(c.answer)}</p><p>${esc(c.reason)}</p>
 <h3>Change the situation</h3><p>${esc(c.twist)}</p><p>${esc(c.solution)}</p>
 <details><summary>Review criteria</summary>${esc(m.proposed_evaluation_criteria)}</details>
 ${pad(0, 'Edit the original approach')}${pad(1, 'Check the changed rule')}${pad(2, 'Keep the useful parts in your revision')}
 <button class="outline" data-revert>Restore worked version</button>
 <button class="outline" data-case-save>Export my work</button><p role="status">Self-review · Drafts stay in this tab until reload.</p>
 ${next ? `<a class="textlink" href="#${next}">Next case · ${esc(cases[next].name)} →</a>` : ''}</section>`
}
document.addEventListener('input', (e) => {
  if (!e.target.matches('[data-pad]')) return
  const id = e.target.closest('[data-case]').dataset.case
  const a = notes.get(id) || ['', '', '']
  a[+e.target.dataset.pad] = e.target.value
  notes.set(id, a)
})
document.addEventListener('click', (e) => {
  if (e.target.matches('[data-revert]')) {
    const box = e.target.closest('[data-case]'),
      id = box.dataset.case,
      c = cases[id],
      d = [c.answer, c.solution, c.answer + ' ' + c.solution]
    notes.set(id, d)
    box.querySelectorAll('[data-pad]').forEach((el, i) => (el.value = d[i]))
    return
  }
  if (!e.target.matches('[data-case-save]')) return
  const box = e.target.closest('[data-case]'),
    id = box.dataset.case,
    c = cases[id],
    draft = notes.get(id)
  if (!draft?.every((x) => x.trim())) {
    box.querySelector('[role=status]').textContent =
      'Finish all three drafts before exporting.'
    return
  }
  const a = document.createElement('a')
  a.download = id + '-practice.txt'
  a.href = URL.createObjectURL(
    new Blob(
      [
        [
          id,
          c.name,
          c.scene,
          c.task,
          draft[0],
          c.twist,
          draft[1],
          'Revision',
          draft[2],
          'Self-reviewed practice · No independent grade',
        ].join('\n\n'),
      ],
      { type: 'text/plain' },
    ),
  )
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  box.querySelector('[role=status]').textContent =
    'Downloaded your attempt, response and revision.'
})
