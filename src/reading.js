import {textbookView,mountChapter} from './textbook-view.js'
import { findModule } from './module-guide.js'
import { macroLessons } from './macro-lessons.js'
import { lessonCopy } from './lesson-copy.js'
import {
  story,
  onwards,
  grounding,
  transcript,
  transferBrief,
} from './journey.js'
import { essayOpening, readingTitle } from './essay-view.js'
import { friday } from './friday.js'
import { ordersLesson, ordersHTML, ordersTransfers } from './orders.js'
import { methodFor } from './method.js'
import { examples, compose } from './documents.js'
import { capacity, controls, mountCapacity } from './capacity.js'
import { lab as practiceLab, bindLab } from './practicum.js'
import { explainSteps, comparison, gitLab } from './walkthrough.js'
import { baseSales, sales, salesPrompt, follow } from './output.js'
import { assets, design } from './design-example.js'
import { articles, book, books, findArticle, glossary } from './books.js'
import { esc as e } from './board.js'
import { mount } from './portable.js'
import code from './portable.js?raw'
import toolCSS from './tools.css?raw'
import './tools.css'

const control = (action, label) =>
  `<button type="button" class="outline" data-read="${action}">${label}</button>`
function portable(a, revised) {
  const w = a.workedExample
  return (
    '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'"><title>' +
    e(a.title) +
    '</title><style>body{max-width:900px;margin:5vw auto;padding:1rem;font:1rem/1.5 system-ui;color:#19382d}' +
    toolCSS +
    '</style><main><h1>' +
    e(a.title) +
    '</h1><p>' +
    e(a.plainLanguageSummary) +
    '</p><div class="portable"></div></main><script>' +
    code.replace('export function mount', 'function mount') +
    '\nmount(document.querySelector(".portable"),' +
    JSON.stringify(w.artifact) +
    ',' +
    JSON.stringify(a.id) +
    ',' +
    revised +
    ')</script></html>'
  )
}
export function saveFile(name, text) {
  const link = document.createElement('a')
  link.download = name
  link.href = URL.createObjectURL(
    new Blob([text], {
      type: name.endsWith('.html') ? 'text/html' : 'text/plain',
    }),
  )
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 15000)
}
const copy = (id, label) =>
  '<button class="outline" data-copy="' + id + '">' + label + '</button>'
function dashboard() {
  const base = sales(baseSales)
  return `<section class="monthly"><h2>How do I make a dashboard without learning to code first?</h2>
 <p>Describe the decision and give the numbers. Ask for a single file. HTML gives each value a place in a table, CSS keeps the columns readable on a phone and JavaScript lets you sort them without changing the total.</p>
 <pre id="sales-request">${salesPrompt}</pre>${copy('sales-request', 'Copy dashboard prompt')}
 <h3>Working reference · $500</h3>${base.table}<p>$120 + $180 + $200 = $500. Save sales.html and open it in a browser. Sort by sales puts March first and leaves the total unchanged. This example was authored for this page.</p>
 ${control('sales', 'Download sales.html')}<details><summary>HTML source</summary><pre id="sales-code">${e(base.html)}</pre>${copy('sales-code', 'Copy source')}</details>
 <h3>Keeping the first three months</h3><pre id="follow">${follow}</pre>${copy('follow', 'Copy April revision')}<p>The total becomes $600 because the original $500 stays and April adds $100. Replacing March would lose $200.</p>${control('april', 'Download April version')}</section>`
}
const eventPage = capacity({ planned: 27, observed: 21, unit: 'chairs' })
function documents() {
  return `<section id="drafting-desk"><h2>Drafting desk</h2><p>Choose the kind of document you need. Both versions are shown. Use the composer to create a separate editable brief with fictional facts. The assistant never sends a document.</p>
 <div class="actions">${examples.map(([label], i) => '<button data-jump="' + i + '">' + label + '</button>').join('')}</div>
 ${examples
   .map(([label, q, revision, why], i) => {
     const first = compose(q),
       second = compose(revision, first.doc)
     return (
       '<section id="document-' +
       i +
       '"><h3>' +
       label +
       '</h3><p>' +
       e(why) +
       '</p><pre id="request-' +
       i +
       '">' +
       e(q) +
       '</pre>' +
       copy('request-' + i, 'Copy request') +
       '<button data-compose="' +
       i +
       '">Use in composer</button><div class="reply">' +
       e(first.text) +
       '</div><pre id="edit-' +
       i +
       '">' +
       e(revision) +
       '</pre>' +
       copy('edit-' + i, 'Copy revision') +
       '<div class="reply">' +
       e(second.text) +
       '</div><button data-pair="' +
       i +
       '">Save both drafts</button></section>'
     )
   })
   .join('')}</section>`
}
function fieldNotes(a) {
  const m = methodFor(a)
  if (!m) return ''
  return (
    '<section class="fieldnotes"><div class="kicker">Another use for this technique</div><h2>' +
    e(m.title) +
    '</h2><p>' +
    e(m.why) +
    '</p><p>' +
    e(m.example) +
    '</p><pre id="transfer-prompt">' +
    e(m.prompt) +
    '</pre>' +
    copy('transfer-prompt', 'Copy this prompt') +
    '<div class="reply">' +
    e(m.result) +
    '</div><p>' +
    e(m.repair) +
    '</p><button data-suggest>Draft a work order for this example</button></section>'
  )
}
const sequence = [
  ['WF-M20', 'Give a specialist a recurring job'],
  ['B12-01', 'Make six documents from one brief'],
  ['WF-M40', 'Use accounts and independent advice'],
  ['WF-M22', 'Hand work to a coding agent'],
  ['B03-01', 'Build a browser tool'],
  ['B06-02', 'Add icons and a share card'],
  ['B06-01', 'Prepare the page for search'],
  ['B11-01', 'Share a review build'],
  ['WF-M27', 'Prevent a recurring mistake'],
]
function fieldGuide(g) {
  if (!g) return ''
  const example = (key, value, label) =>
    '<pre id="' + key + '">' + e(value) + '</pre>' + copy(key, label)
  return `<section class="field-guide" aria-label="Operator guide"><p>${e(g.summary)}</p>
 ${
   g.id === 'WF-M20'
     ? `<p>Start with a real question. If the answer is a one-off email, simply <a href="#drafting">ask for a draft</a>. If the same request returns every week, keep the rules, source records and human approvals where another person can inspect them.</p>
 <nav aria-label="Build your operating environment">${sequence.map(([id, label]) => '<a class="related" href="#' + id + '">' + label + '</a>').join('')}</nav>`
     : ''
 }
 ${['B12-01', 'WF-M40'].includes(g.id) ? '<p><b>One case, two views.</b> Follow the same eight repair requests from <a href="#B12-01">source register and six documents</a> to <a href="#WF-M40">advisory review and a message held for approval</a>. One record remains unexplained. Ask the Assistant “What changed at the repair desk?”</p>' : ''}
 <p>${e(g.conversation)}</p>
 <h2>The full request</h2>${example('guide-prompt', g.prompt, 'Copy guide prompt')}
 <h2>What you get</h2><div class="reply" id="guide-result">${e(g.result)}</div>
 <div class="actions">${g.files.map((f, i) => control('guide-' + i, 'Download ' + e(f.name))).join('')}
 ${g.archive ? '<a href="/' + e(g.archive) + '" download>Download the complete example · ZIP</a>' : ''}
 ${g.site ? '<a href="/identity/before.html">Before</a><a href="/identity/">Working site</a>' : ''}</div>
 ${g.id === 'B12-01' ? '<p><a class="related" href="/desk.pdf" download>Download the six-page review copy · PDF</a><a class="related" href="/desk.html">Read the printable collection</a></p>' : ''}
 ${g.site ? '<figure class="card-sample"><img src="/identity/room-v1.png" loading="lazy" alt="Preview image supplied with the seat planner"><figcaption>Artwork in the package. Individual sites decide how to display it.</figcaption></figure>' : ''}
 <p>${e(g.why)}</p>
 ${g.steps.map((s, i) => '<h3>' + (i + 1) + '. ' + e(s.heading) + '</h3><p>' + e(s.text) + '</p>' + (s.code ? example('guide-step-' + i, s.code, 'Copy example ' + (i + 1)) : '')).join('')}
 <h3>Ask for a revision</h3>${example('guide-revise', g.revision, 'Copy follow-up')}
 <div class="reply">${e(g.revised)}</div>
 <h3>Using the method elsewhere</h3><p>${e(g.transfer)}</p>
 <h3>Keep exploring</h3>
 ${sequence
   .filter(
     ([id], i) =>
       i === (sequence.findIndex(([x]) => x === g.id) + 1) % sequence.length,
   )
   .map(
     ([id, label]) =>
       '<a class="related" href="#' + id + '">' + label + ' ↗</a>',
   )
   .join(
     '',
   )}<a class="related" href="#environment">All operator guides</a>${g.links.map((l) => '<a class="related" href="' + e(l.url) + '" rel="noreferrer">' + e(l.label) + ' ↗</a>').join('')}
 <p>The Assistant can explain the guide here. For a copy, ask for the guide prompt or a guide file.</p>
 </section>`
}
export function article(a) {
  if (a.chapter) return textbookView(a.chapter)
  const check = findModule(a.id)?.check
  const inspect = check
    ? '<section class="result-check"><h2>Check the result yourself</h2><p>' +
      e(check) +
      '</p></section>'
    : ''

  const w = a.workedExample,
    g = a.tryWithGuidance,
    b = book(a.book)
  const heading = `<div class="kicker chapter-meta"><span><a href="#${b.id}">${e(b.title)}</a> / ${e(a.dialogue.stage)}</span><a class="lesson-download" href="/okf/modules/${e(a.id)}.md" download="WorkForge-${e(a.id)}.md" aria-label="Download ${e(readingTitle(a))} as Markdown">Save guide ↓</a></div>
  <h1>${e(readingTitle(a))}</h1>${essayOpening(a)}`
  if (a.case)
    return `<article data-reader="${a.id}" class="chapter">${heading}${story(a)}${inspect}${onwards(a)}</article>`
  return `<article data-reader="${a.id}" class="chapter">
 ${heading}
 ${story(a)}
 <section id="field-example"><h2>${e(a.guide?.title || (a.id === 'WF-M01' ? 'When the exact format matters' : 'Apply the method to another case'))}</h2>
 ${a.id === 'B05-01' ? grounding() : ''}
 ${a.id === 'WF-M12' ? '<p>In a conversation, indentation can show which detail belongs to which goal. A heading in Markdown, an informal YAML-style outline, a numbered list and a JSON-style message can all express the same instruction. Use the one you can review. A machine that imports an actual settings file needs correct syntax and types. The file tool below is for that separate job.</p>' : ''}
 ${a.guide ? '<div class="actions guide-shortcuts"><button class="outline" data-to="guide-prompt">Full prompt</button><button class="outline" data-to="guide-result">Result and files</button><button class="outline" data-to="second-example">' + e(a.title) + '</button></div>' : ''}
 ${fieldGuide(a.guide)}
 ${a.guide ? '<h2 id="second-example">' + e(a.title) + ' · A second example</h2>' : ''}<p class="opening-text">${e(a.plainLanguageSummary)}</p>
 ${a.id === 'WF-M12' ? '<section id="machine-lesson"></section><label>Reopen a saved prompt packet<input type="file" id="open-packet" accept=".yaml,.yml"></label><p role="status" id="packet-status"></p>' : ''}
 ${a.id === 'WF-M01' ? '<p>The editor’s original rule works for guides. A different writing job needs a different rule. For a short workplace note, keep the plain language and draft-only boundary. Replace the troubleshooting tip with an exact comparison and a request for a decision. Watch what changes in the message when only the source facts change.</p>' : ''}


 <h2>What to send</h2><pre id="exact">${e(w.fullCopyReadyPrompt)}</pre>${copy('exact', 'Copy prompt')}
 <h2>Worked answer</h2><div class="reply" id="worked">${e(w.expectedOutput)}</div>
 ${a.id === 'B04-01' ? ordersLesson(e) : ''}
 <p>${e(a.practice.reason)}</p><h3>${e(a.coach.focus)}</h3><p>${e(a.coach.explanation)}</p>
 ${macroLessons[a.id] ? '' : explainSteps(a)}
 <figure><div><small>Original</small>${e(g.original)}</div><span aria-hidden="true">→</span><div><small>Revision</small>${e(g.change)}</div></figure>
 <h2>How the change affects the result</h2><pre id="revised">${e(g.walkthrough)}</pre>${copy('revised', 'Copy revision')}
 <h3>Revised answer</h3><div class="reply">${e(g.expectedResult)}</div>
 <h3>Why a plausible reply can be wrong</h3><p>${e(a.practice.wrong)}</p><p>${e(a.practice.facts[2].answer)}</p>
 <pre id="fix">${e(a.practice.repair)}</pre>${copy('fix', 'Copy correction')}
 <p class="byline">Authored examples · Fictional data · ${a.id} v${a.practice.version}</p>
 ${control('notes', 'Download both examples')}
 ${w.artifact !== 'text' ? '<h2>Working reference</h2>' + (a.id === 'B04-01' ? '' : control('original', 'Original HTML')) + control('html', 'Revised HTML') + '<div class="portable"></div>' : ''}
 ${a.book === 'B06' ? comparison(a, assets, control) : ''}
 ${a.id === 'B10-01' ? gitLab : ''}
 ${a.practice.builder ? '<h3>Complete build instruction</h3><pre id="builder">' + e(a.practice.builder) + '</pre>' + copy('builder', 'Copy build instruction') : ''}
 ${
   a.id === 'WF-M01'
     ? `<h2>From a note to a working dashboard</h2><p>For a one-time event the draft above may be all you need. If you routinely handle changing attendance, give the calculation to a coding assistant. Explain the decision the page should help you make, specify the subtraction, and say what happens when the confirmed count exceeds the plan. Here is the full request beside a working example.</p>
 <pre id="capacity-request">${eventPage.prompt}</pre>${copy('capacity-request', 'Copy dashboard prompt')}${controls}
 ${control('capacity', 'Download capacity.html')}
 <h3>One more chair confirmed</h3><pre id="capacity-change">${eventPage.change}</pre>${copy('capacity-change', 'Copy revised request')}
 <p>27 − 22 = 5. Only the confirmed count changes. Open capacity.html in your browser, choose Export JSON and keep capacity.json. Reopen the HTML, choose Reopen JSON and select the saved file. The two counts return and the page recalculates their difference.</p>`
     : ''
 }
 ${a.id === 'WF-M02' ? documents() : ''}
 ${practiceLab(a.id)}
 ${a.id === 'B04-01' ? ordersTransfers(e) + dashboard() : ''}
 ${macroLessons[a.id] ? '' : fieldNotes(a)}</section>
 <h3>Terms used here</h3>${a.vocabulary.map((k) => '<p><b>' + e(k) + '</b> · ' + e(glossary[k]) + '</p>').join('')}
 <h3>Related reading</h3><a class="related" href="#structured">Turn a conversation into a prompt another AI can use ↗</a>${a.related.map((id) => (findArticle(id) ? '<a class="related" href="#' + id + '">' + e(findArticle(id).title) + ' ↗</a>' : '')).join('')}
 ${inspect}${onwards(a)}</article>`
}
export function setupReader(a) {
  const root = document.querySelector('[data-reader]')
  if(a.chapter)return mountChapter(root,a.chapter,saveFile)
  const w = a.workedExample
  if (root.querySelector('.portable'))
    mount(root.querySelector('.portable'), w.artifact, a.id)
  if (a.id === 'WF-M01') mountCapacity(root, 27, 21, 'chairs')
  bindLab(root, a.id)
  if (root.querySelector('#lab-go')) root.querySelector('#lab-go').click()
  root.addEventListener('click', (ev) => {
    if (ev.target.dataset.to) {
      const n = document.getElementById(ev.target.dataset.to)
      n.tabIndex = -1
      n.focus({ preventScroll: true })
      n.scrollIntoView({ block: 'start' })
      return
    }
    const { jump, pair } = ev.target.dataset
    if (jump !== undefined)
      document.getElementById('document-' + jump).scrollIntoView()
    if (pair !== undefined) {
      const [, q, follow] = examples[+pair],
        f = compose(q)
      saveFile(
        'document.md',
        [q, f.text, follow, compose(follow, f.doc).text].join('\n\n'),
      )
    }
    const k = ev.target.dataset.read
    if (!k) return
    if (k === 'roles' && a.branches) {
      const instructions = a.branches
        .filter((branch) => branch.roleName)
        .map((branch) => branch.roleName + '\n' + branch.turns[0][3])
      return saveFile(
        'editor-and-reviewer.txt',
        [
          'Editor\n' + a.portable,
          ...instructions,
          'Use each instruction separately. Give the editor the current assignment. Give the reviewer the goal and actual draft. Check each finding against the original. Keep personal details out of shared examples.',
        ].join('\n\n'),
      )
    }
    if (k === 'draft-rule' && a.case) {
      const draft = a.case.find(([stage]) => stage === 'Iterate')
      if (draft) return saveFile(a.id + '-draft-and-rule.txt', draft[3])
    }
    if (k === 'restart' && a.case) {
      const note = a.case.find(([stage]) => stage === 'Preserve')
      if (note) return saveFile(a.id + '-restart.txt', note[3])
    }
    if (k === 'friday') return saveFile('status-update.html', friday())
    if (k === 'conversation')
      return saveFile(a.id + '-conversation.txt', transcript(a))
    if (k === 'portable') return saveFile(a.id + '-brief.txt', transferBrief(a))
    if (k.startsWith('guide-')) {
      const f = a.guide.files[Number(k.slice(6))]
      return saveFile(f.name, f.content)
    }
    if (a.id === 'B04-01' && ['original', 'html'].includes(k))
      return saveFile(
        k === 'html' ? 'dashboard-revised.html' : 'dashboard.html',
        ordersHTML(k === 'html'),
      )
    if (k === 'capacity') return saveFile(eventPage.name, eventPage.body)
    if (k.startsWith('asset-')) {
      const link = document.createElement('a'),
        old = k.startsWith('asset-old-')
      link.download = k.slice(old ? 10 : 6)
      link.href = design(link.download, old)
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 5000)
      return
    }
    if (k === 'sales' || k === 'april')
      return saveFile(
        k === 'sales' ? 'sales.html' : 'april.html',
        sales(k === 'sales' ? baseSales : [...baseSales, ['April', 100]]).html,
      )
    if (k === 'notes')
      return saveFile(
        a.id + '.txt',
        [
          a.title,
          ...lessonCopy(a.id),
          'Authored example',
          w.fullCopyReadyPrompt,
          w.expectedOutput,
          a.tryWithGuidance.walkthrough,
          a.tryWithGuidance.expectedResult,
          a.practice.reason,
          a.practice.repair,
          ...(macroLessons[a.id] ? [] : Object.values(methodFor(a))),
        ].join('\n\n'),
      )
    if (k === 'html' || k === 'original')
      saveFile(a.id + '-' + k + '.html', portable(a, k === 'html'))
  })
}
