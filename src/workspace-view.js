import { outputs } from './workspace-actions.js'
import { sessionView } from './working-session.js'
import { workGuide } from './books.js'
import { esc as e } from './board.js'

export function welcome(icon, coordinator = false) {
  const routes = coordinator
    ? [
        [
          'synthesis',
          'workflow',
          'Compare assessments',
          'Weigh the evidence and keep useful dissent.',
        ],
        [
          'executive',
          'book-open',
          'Review a handoff',
          'Check the scope, roles and expected result.',
        ],
        [
          'method',
          'compass',
          'How to delegate',
          'Turn a decision into a work order.',
        ],
      ]
    : [
        [
          'B01-01',
          'book-open',
          'Your first conversation',
          'Begin with an idea you’re still figuring out.',
        ],
        [
          'method',
          'compass',
          'Build your AI workspace',
          'Keep your preferences and reuse instructions.',
        ],
        [
          'coordinator',
          'workflow',
          'Plan with the Coordinator',
          'Compare options and prepare a handoff.',
        ],
      ]
  return `<section class="chapter" id="intro">
  <canvas id="horizon" aria-hidden="true"></canvas>
  <h1>${coordinator ? 'Executive Coordinator' : 'What’s on your mind?'}</h1>
  <p>${coordinator ? 'Describe a decision or something you want to accomplish. You can compare options, change a constraint or ask for a work order.' : 'Welcome to WorkForge. Start with a rough idea, learn how to direct AI, or turn a decision into instructions you can use.'}</p>
  <div class="start-links">${routes.map(([id, glyph, title, hint]) => `<a href="#${id}">${icon(glyph)}<span>${title}<small>${hint}</small></span>${icon('chevron-right')}</a>`).join('')}</div>
  <p class="byline">${coordinator ? 'This workspace has its own history. You choose what to bring here, what to share and who can act.' : 'Type or dictate in your own words. The built-in guide uses local lessons and tools. You can turn on a local model for more open-ended conversation.'}</p>
 </section>`
}
export function methodPage() {
  const block = ({ kind, id, route, text, copy, save }) => {
    if (kind === 'a')
      return `<a class="method-link" href="#${e(route)}">${e(text)}</a>`
    if (kind === 'button')
      return `<button ${copy ? 'data-copy' : 'data-save-method'}="${e(copy || save)}">${e(text)}</button>`
    if (kind === 'blockquote')
      return `<blockquote ${id ? 'id="' + e(id) + '"' : ''}>${e(text).replaceAll('\n', '<br>')}</blockquote>`
    return `<p>${e(text)}</p>`
  }
  return `<article class="chapter practice-guide"><a href="#chat">← Your workspace</a>
    <p class="folio">Working with AI</p><h1>${e(workGuide.title)}</h1>
    <p class="lead-skill">${e(workGuide.lead)}</p>
    ${workGuide.sections.map((s) => '<h2>' + e(s.heading) + '</h2>' + s.content.map(block).join(' ')).join('')}</article>`
}
export function workPanel(turns) {
  const view = sessionView(turns)
  if (!view) return ''
  const last = turns.at(-1)
  const file = last?.output?.sessionKind
  return `<section class="work-record" aria-label="Current work">
 <div class="record-label"><strong>Executive Coordinator</strong><span>Revision ${e(view.revision)}</span></div>
 <details><summary>What I’m working from</summary><p>${e(view.objective)}</p>${view.choice ? '<p><strong>Your choice</strong> · ' + e(view.choice) + '</p>' : ''}${view.artifact ? '<p>File · ' + e(view.artifact) + '</p>' : ''}</details>
 <p class="hand-note">${file ? 'This draft stays here until you choose to share it.' : 'Use this conversation to prepare a draft. You decide what happens next.'}</p>
 <div class="work-choices">${outputs.map(([kind, label, why]) => `<button data-produce="${kind}" title="${e(why)}">${label}</button>`).join('')}</div>
 <a href="#method">How to use these files ↗</a>
 </section>`
}
