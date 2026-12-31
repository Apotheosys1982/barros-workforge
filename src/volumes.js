import { articles, books } from './books.js'
import { esc } from './board.js'
import { textbookIndex, chapters, searchChapters } from './textbook-data.js'
function reading({ id, title }) {
  return `<a href="#${id}">${esc(title)}</a>`
}
export function textbooks(resume) {
  const index = textbookIndex
    .map(
      (b) => `<section class="volume">
  <span class="kicker">Book ${String(b.number).padStart(2, '0')}</span>
  <h2>${esc(b.title)}</h2><ol>${b.chapters.map((c) => `<li data-entry="${c.id}">${reading(c)}</li>`).join('')}</ol>
  </section>`,
    )
    .join('')
  const catalogue = books
    .map(
      (b) =>
        `<h3>${esc(b.title)}</h3><ul>${articles
          .filter((a) => a.book === b.id)
          .map((a) => `<li>${reading(a)}</li>`)
          .join('')}</ul>`,
    )
    .join('')
  const last = chapters.get(resume)
  return `<section class="chapter practice-guide bookcase">
    <header><a href="#home">← WorkForge</a><h1>Textbooks</h1>
    <p>Start with an unfinished thought. Learn how to develop it with AI, compare approaches, direct work and check what you get back. Read in order or go straight to the skill you need.</p>
    <p class="chapter-actions"><a href="#T01.01">Start with a conversation →</a>${last ? `<a href="#${last.id}">Resume · ${esc(last.title)}</a>` : ''}</p>
    <label for="book-search">Search all twelve books</label>
    <input type="search" id="book-search" placeholder="Find chapters, examples and prompts">
    <span role="status" id="found-books">60 chapters</span></header>
    ${index}<details><summary>Browse the practice modules</summary>${catalogue}</details></section>`
}
export function setupLibrary() {
  const search = document.getElementById('book-search')
  search.oninput = () => {
    const found = new Set(searchChapters(search.value).map((a) => a.id))
    document.querySelectorAll('.volume').forEach((group) => {
      for (const li of group.querySelectorAll('li'))
        li.hidden = !found.has(li.dataset.entry)
      group.hidden = !group.querySelector('li:not([hidden])')
    })
    document.getElementById('found-books').textContent = found.size
      ? found.size + (found.size === 1 ? ' chapter' : ' chapters')
      : 'No chapters found. Try a shorter search.'
  }
}
