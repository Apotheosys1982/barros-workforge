import { essays } from './lesson-essays.js'
import { esc } from './board.js'
import { findModule } from './module-guide.js'

export function readingTitle(article) {
  return essays[article.id] ? findModule(article.id).title : article.title
}
function paragraph(text, id, lead, prompt, label) {
  if (prompt) {
    return (
      '<pre id="' +
      id +
      '">' +
      esc(text) +
      '</pre><button class="outline essay-action" data-copy="' +
      id +
      '">Copy ' +
      esc(label || 'instruction') +
      '</button>'
    )
  }
  const role = text.split(' — ')[0]
  const style = lead
    ? 'essay-lead'
    : role.length < 28 && role !== text
      ? 'spoken-line' + (role === 'Assistant' ? ' assistant' : '')
      : ''
  return '<p class="' + style + '">' + esc(text) + '</p>'
}
export function essayOpening(a) {
  const parts = essays[a.id]
  if (!parts) return ''
  const contents =
    '<div role="navigation" class="essay-contents" aria-label="On this page"><strong>In this lesson</strong>' +
    [
      ...parts.slice(1),
      { id: 'worked', title: 'More examples and practical guidance' },
    ]
      .map(
        (part, i) =>
          '<button type="button" data-index="' +
          String(i + 1).padStart(2, '0') +
          '" data-to="essay-' +
          esc(part.id) +
          '">' +
          esc(part.title) +
          '</button>',
      )
      .join('') +
    '</div>'
  return (
    parts
      .map((part, i) => {
        const id = 'essay-' + esc(part.id)
        return (
          '<section class="essay" id="' +
          id +
          '">' +
          (i ? '<h2>' + esc(part.title) + '</h2>' : '') +
          part.text
            .split(/\n\s*\n/u)
            .map((p, j) =>
              paragraph(
                part.copyText?.[j] ?? p,
                id + '-' + j,
                !i && !j,
                part.copyBlocks?.includes(j),
                part.copyLabels?.[j],
              ),
            )
            .join('') +
          (!i ? contents : '') +
          '</section>'
        )
      })
      .join('') +
    '<h2 id="essay-worked" class="worked-divider">More examples and practical guidance</h2>'
  )
}
