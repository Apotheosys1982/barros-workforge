import { findArticle } from './books.js'
import { esc } from './board.js'
export const pathsByStudio = {
  compare: 'WF-M02',
  macro: 'WF-M04',
  vault: 'WF-M15',
  council: 'WF-M31',
  configuration: 'WF-M12',
  orchestration: 'WF-M23',
  verification: 'WF-M36',
}
export function brief(id, request, check, revision) {
  const a = findArticle(id)
  if (!a) return ''
  const task = request || a.workedExample.fullCopyReadyPrompt
  return `<section class="ai-brief"><h3>${esc(a.competency)}</h3>
 <p>Give this fictional brief to an approved assistant, or study it offline. Keep its first answer. The controls below test a sample only.</p>
 <pre tabindex="0" aria-label="AI brief">${esc(task)}</pre><button type="button" class="outline" data-brief>Copy AI brief</button><span role="status"></span>
 <p><b>Request a revision</b> · ${esc(revision || a.tryWithGuidance.walkthrough)}</p>
 <p><b>Independent check</b> · ${esc(check || a.workedExample.expectedOutput + ' ' + a.oracle)}</p>
 <a class="textlink" href="#${id}">Worked example, evidence record and new assignment →</a></section>`
}
document.addEventListener('click', async (ev) => {
  const btn = ev.target.closest('[data-brief]')
  if (!btn) return
  const block = btn.previousElementSibling
  try {
    await navigator.clipboard.writeText(block.textContent)
    btn.nextElementSibling.textContent = ' Copied.'
  } catch {
    getSelection().selectAllChildren(block)
    btn.nextElementSibling.textContent = ' Select Copy on your device.'
  }
})
