import cases from '../curriculum/cases.json' with { type: 'json' }
import { esc } from './board.js'
const notes = new Map()
export function fieldwork(m) {
  const id = m.id,
    c = cases[id],
    draft = notes.get(id) || ['', '', '']
  const pad = (i, text) =>
    `<label>${text}<textarea data-pad="${i}" maxlength="3000">${esc(draft[i])}</textarea></label>`
  const next = Object.keys(cases)[Object.keys(cases).indexOf(id) + 1]
  return `<section class="fieldwork" data-case="${id}">
 <div class="eyebrow">Case workshop · Fictional</div><h2>${esc(c.name)}</h2>
 <p>${esc(c.scene)}</p><b>${esc(c.task)}</b>
 ${pad(0, 'Write a first attempt')}
 <details><summary>Compare with a worked answer</summary><div class="exampleText">${esc(c.answer)}</div><h3>Why it works</h3><p>${esc(c.reason)}</p></details>
 <h3>Change one assumption</h3><p>${esc(c.twist)}</p>${pad(1, 'What changes in your approach?')}
 <details><summary>Check the revised case</summary><p>${esc(c.solution)}</p></details>
 <h3>Revise your work</h3><p>${esc(m.proposed_evaluation_criteria)}</p>${pad(2, 'Final version and one check another person could repeat')}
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
