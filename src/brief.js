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
export function brief(id, request, check, revision, title, changed) {
  const a = findArticle(id)
  if (!a) return ''
  const task = request || a.workedExample.fullCopyReadyPrompt
  return `<section class="ai-brief"><h3>${esc(title || a.title)}</h3>
 <p>Copy this fictional request into your assistant. The worked example shows what to look for.</p>
 <pre tabindex="0" aria-label="AI brief">${esc(task)}</pre><button type="button" class="outline" data-brief>Copy AI brief</button><span role="status"></span>
 <p><b>Worked result</b> · ${esc(check || a.workedExample.expectedOutput)}</p>
 <p><b>Follow up</b> · ${esc(revision || a.tryWithGuidance.walkthrough)}</p>
 ${changed || !request ? '<p><b>Revised result</b> · ' + esc(changed || a.tryWithGuidance.expectedResult) + '</p>' : ''}
 <a class="textlink" href="#${id}">Open the complete example →</a></section>`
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
