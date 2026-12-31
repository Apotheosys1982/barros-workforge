import guideSource from '../curriculum/files/desk.html?raw'
import { esc as e } from './board.js'
import { findArticle } from './books.js'
import { ordersHTML } from './orders.js'

const copy = (key, label, value) =>
  `<pre id="${key}">${e(value)}</pre><button type="button" class="outline" data-copy="${key}">Copy ${label}</button>`
function paragraphs(text) {
  return text
    .split(/\n\s*\n/)
    .map((chunk) => {
      if (
        /^(?:Markdown|YAML-style|JSON-style|HTML-style|Numbered instructions)\n/.test(
          chunk,
        )
      )
        return `<pre>${e(chunk)}</pre>`
      if (/^(?:<!doctype|<html|[{[]|\w+:\s*\n\s{2,})/i.test(chunk))
        return `<pre>${e(chunk)}</pre>`
      return chunk
        .split(
          /\n(?=(?:You|Operator|Reader|Assistant|AI|Human|Student|Tutor|Learner)\s*[:·])/i,
        )
        .map((p) => {
          const voice =
            /^(You|Operator|Reader|Assistant|AI|Human|Student|Tutor|Learner)\s*[:·]/i.exec(
              p,
            )
          return `<p class="${voice ? 'spoken-line' + (/assistant|ai|tutor/i.test(voice[1]) ? ' assistant' : '') : ''}">${voice ? '<b>' + e(voice[0]) + '</b>' + e(p.slice(voice[0].length)) : e(p)}</p>`
        })
        .join('')
    })
    .join('')
}
const downloads = {
  'T01.05': 'interview-card-v2.txt',
  'T04.01': 'seats.html',
  'T04.02': 'places.html',
  'T04.03': 'dashboard.html',
}
function resources(c) {
  const file = downloads[c.id]
  const assets =
    {
      'T08.03': ['desk.pdf', 'desk.html'],
      'T08.04': ['impact.xlsx', 'impact.csv'],
    }[c.id] || []
  return `<div class="chapter-actions">${file ? `<button data-read-file class="outline">Download ${file}</button>` : ''}
    ${assets.map((name) => `<a href="/examples/${name}" download>Download ${name}</a>`).join('')}
    ${c.id === 'T04.03' ? '<a href="#academy">Explore dashboard briefs and data →</a>' : ''}</div>`
}
function expanded(sample) {
  if (!sample) return ''
  return `<h2>A complete expansion</h2><p>${e(sample.title)} · ${sample.phrase.length.toLocaleString('en-US')} characters. Save the long phrase and short trigger in separate fields. Expand the shortcut in an empty message, then add the current request before you send it.</p>
    <h3>Shortcut</h3>${copy('full-trigger', 'shortcut', sample.trigger)}
    <h3>Phrase</h3>${copy('full-phrase', 'phrase', sample.phrase)}
    <h3>Today’s request</h3>${copy('full-today', 'request', sample.today)}
    <h3>Worked reply</h3>${paragraphs(sample.output)}
    <h3>Change the request</h3>${paragraphs([sample.change, sample.effect, sample.check].join('\n\n'))}`
}
export function textbookView(c) {
  return `<article data-reader="${c.id}" class="chapter textbook">
    <div class="kicker chapter-meta"><a href="#textbooks">← Textbooks</a><a href="/okf/chapters/${c.id}.md" download class="lesson-download">Save chapter ↓</a></div>
    <p class="folio">${e(c.volume)} · ${c.index} of 5 · ${c.minutes} min read</p>
    <h1>${e(c.title)}</h1>
    <div class="essay"><p class="essay-lead">${e(c.lead)}</p>
      ${c.sections.map(([title, body]) => `<section><h2>${e(title)}</h2>${paragraphs(body)}</section>`).join('')}
      <section><h2>A request you can adapt</h2>${copy('book-example', 'prompt', c.prompt)}
      <h2>Worked result</h2>${copy('book-output', 'result', c.result)}
      ${resources(c)}${c.id === 'T08.03' ? '<h3>Compare the six-page collection</h3><div class="chapter-actions"><a href="/desk.html" target="_blank" rel="noopener">Printable collection ↗</a><a href="/desk.pdf" download="printable-collection.pdf">Six-page PDF ↓</a></div>' : ''}${expanded(c.extra)}</section>
      <section><h2>Check the work</h2>${paragraphs(c.check)}
      <h2>Take it further</h2>${paragraphs(c.transfer)}</section>
    </div>
    <h3>Related practice</h3>
    ${c.modules
      .filter((id) => findArticle(id))
      .map(
        (id) =>
          `<a class="related" href="#${id}">${e(findArticle(id).title)} ↗</a>`,
      )
      .join('')}
    <nav aria-label="Chapters" class="book-links">${c.previous ? `<a href="#${c.previous.id}">← ${e(c.previous.title)}</a>` : '<a href="#textbooks">All textbooks</a>'}
    ${c.next ? `<a href="#${c.next.id}">${e(c.next.title)} →</a>` : '<a href="#textbooks">Return to textbooks →</a>'}</nav>
  </article>`
}
export function mountChapter(root, c, saveFile) {
  // A host may annotate served HTML. Save the exact teaching source instead.
  const guide = root.querySelector('a[href="/examples/desk.html"]')
  if (guide)
    guide.onclick = (event) => {
      event.preventDefault()
      saveFile('desk.html', guideSource)
    }
  const control = root.querySelector('[data-read-file]')
  if (control)
    control.onclick = () =>
      saveFile(
        downloads[c.id],
        c.id === 'T04.03' ? ordersHTML(false) : c.result,
      )
}
