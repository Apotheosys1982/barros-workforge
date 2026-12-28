import { articles, book, books, findArticle, glossary } from './books.js'
import { esc as e } from './board.js'
import { mount } from './portable.js'
import code from './portable.js?raw'
import toolCSS from './tools.css?raw'
import './tools.css'
import './reading.css'
const nav = (id, title) => `<a class="textlink" href="#${id}">${e(title)}</a>`
const chapterLink = (id) => nav(id, findArticle(id)?.title || id)
const control = (action, label) =>
  `<button type="button" class="outline" data-read="${action}">${label}</button>`
const pages = (b) => articles.filter((a) => a.book === b.id)
const lab = {
  B01: 'practice',
  B02: 'compare',
  B03: 'workshop',
  B04: 'academy',
  B05: 'playground',
  B06: 'academy',
  B07: 'configuration',
  B08: 'executive',
  B09: 'synthesis',
  B10: 'verification',
  B11: 'chat',
  B12: 'executive',
}
export function catalogue(b) {
  return `<section class="wrap page reader">${b ? nav('library', '← All textbooks') : ''}<div class="eyebrow">${b ? b.tier : '12 textbooks · 40 methods · 60 chapters'}</div><h1>${b ? e(b.title) : 'Learning Library'}</h1>
<p>${b ? e(b.opening) : 'Choose a book or search for a task. Every chapter includes an example you can inspect before trying it yourself.'}</p>
${b ? '<div>' + b.prerequisites.map((k) => nav(k, book(k).title)).join(' · ') + '</div>' : ''}
${b ? '' : '<p class="actions"><a class="textlink" href="#workshop">Dashboard workshop</a><a class="textlink" href="#academy">Dashboard Academy</a><a class="textlink" href="#executive">Executive Operations Studio</a><a class="textlink" href="#synthesis">Strategic Synthesis</a></p>'}
<div class="filters"><label>Search ${b ? 'this book' : 'all chapters'}<input id="query" type="search" placeholder="Try invoice, browser or graph"></label><label>Level<select id="level"><option value="">All levels</option>${Array.from({ length: 7 }, (_, i) => '<option>' + (i + 1) + '</option>').join('')}</select></label></div>
<div id="results"></div></section>`
}
export function results() {
  const b = book(location.hash.slice(1)),
    q = document.querySelector('#query'),
    level = document.querySelector('#level').value
  const matches = articles.filter(
    (a) =>
      (!b || a.book === b.id) &&
      (!level || a.level === +level) &&
      q.value
        .trim()
        .toLowerCase()
        .split(/\s+/)
        .every((word) =>
          [
            a.id,
            a.title,
            a.technical,
            book(a.book).title,
            a.plainLanguageSummary,
            a.workedExample.fullCopyReadyPrompt,
            a.workedExample.expectedOutput,
            a.independentTransfer,
            a.vocabulary.join(' '),
            a.id === 'WF-M23'
              ? 'graph engineering'
              : a.id === 'WF-M29'
                ? 'harness engineering'
                : '',
          ]
            .join(' ')
            .toLowerCase()
            .includes(word),
        ),
  )
  document.querySelector('#results').innerHTML =
    '<p role="status">' +
    matches.length +
    ' chapters' +
    (!matches.length ? ' · Try a shorter phrase or clear the level.' : '') +
    '</p><div class="shelves">' +
    books
      .map((k) => {
        const group = matches.filter((a) => a.book === k.id)
        return group.length
          ? `<section><small>${k.id.slice(1)} / ${k.tier}</small><h2>${matches.length === 1 || b ? e(k.title) : nav(k.id, k.title)}</h2>${group.map((a) => `<a href="#${a.id}" class="chapter-link ${a.id.startsWith('WF') ? 'entry' : ''}"><span>${e(a.title)}</span><small>${a.id}</small></a>`).join('')}</section>`
          : ''
      })
      .join('') +
    '</div>'
}
function portable(a) {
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
    ')</script></html>'
  )
}
const modes = ['Read', 'Observe', 'Experiment', 'Build', 'Verify']
const heading = (i, t) =>
  `<h2 tabindex="-1" id="part${i}"><small>${modes[i]}</small>${e(t)}</h2>`
const worksheets = new Map()
export function article(a, extra = '') {
  const w = a.workedExample,
    g = a.tryWithGuidance,
    b = book(a.book),
    tool = w.artifact !== 'text',
    email = a.id === 'WF-M01'
  return `<article class="wrap page reader" data-reader="${a.id}"><div class="crumb">${nav('library', 'Library')} / ${nav(b.id, b.title)} / ${a.chapterId}</div>
 <div class="reader-grid"><aside><b>In this chapter</b>${modes.map((m, i) => `<button data-read="part${i}">0${i + 1} · ${m}</button>`).join('')}<hr><b>In this book</b>${pages(
   b,
 )
   .map((x) => chapterLink(x.id))
   .join('')}</aside>
 <div class="prose"><h1 tabindex="-1" id="part0">${e(a.title)}</h1><p class="lead">${e(a.plainLanguageSummary)}</p>
 <p><b>What you’ll make</b> · ${tool ? 'A small working browser tool.' : 'A reusable instruction and a checked draft.'} Use this page without an account or model.</p>
 <button class="textlink" data-read="terms">Explain the terms ↓</button>
 <figure aria-label="Worked transformation"><div>${e(g.original)}</div><span aria-hidden="true">→</span><div>${e(g.change)}</div><figcaption>Change one input. Compare the two results below.</figcaption></figure>
 ${email ? '<p><b>Why “Write an email about my order” falls short</b> · It leaves the AI guessing who will read it, what arrived and whether to act. The next message supplies the quantities, limits the length and asks a person to decide.</p>' : ''}
 ${heading(1, 'See the complete example')}
 <p>1. Choose <b>Copy prompt</b>. You can follow the whole example here. If you have an approved ${tool ? 'coding assistant' : 'AI chat'}, paste the fictional request there and submit it yourself. Never include private data.</p>
 <pre id="exact">${e(w.fullCopyReadyPrompt)}</pre><div class="actions">${control('copy', 'Copy prompt')}${control('download', 'Download example')}</div><p id="copy-note" role="status"></p>
 <p>2. Compare your answer with this <b>authored reference</b>. Wording can differ. Check the facts and limits.</p><pre class="expected">${e(w.expectedOutput)}</pre>
 ${tool ? `<p>3. Use the running example. The numbers below come from this page’s code. ${a.id === 'B03-02' ? 'Choose Add one, then Save JSON backup. Add two more and refresh. Under Restore JSON choose the saved file. The count returns to 3 because only the first click was saved.' : 'Try the controls before downloading. The downloaded example always starts with the original data.'}</p><div class="portable"></div>` : ''}
 ${heading(2, 'Change one thing')}
 <p>${e(g.whatToDo)} ${a.id === 'B04-01' ? 'Hold row A before changing its billed quantity. After trying 12, type 10 in Billed. The flag should clear, with the earlier hold still in history.' : ''}</p>
 ${email ? '<div class="split"><label>Ordered<input id="ordered" inputmode="numeric" value="10"></label><label>Received<input id="received" inputmode="numeric" value="8"></label></div>' : ''}
 <div class="actions">${control('change', 'Try the change')}${control('reset', 'Restore example')}</div>
 <label>Editable instruction<textarea id="edit-prompt" rows="6" maxlength="6000">${e(worksheets.get(a.id)?.prompt ?? w.fullCopyReadyPrompt)}</textarea></label>
 <p id="difference" role="status"></p><pre id="revision">${e(w.expectedOutput)}</pre>
 <p><b>Expected after the change</b> · ${e(g.expectedResult)}</p><p>${e(a.explain)}</p>
 ${heading(3, 'Keep your work')}
 <p>${tool ? 'Download the HTML below. On a desktop, open Downloads and double-click the file in a browser. Change a value, choose Save JSON backup, reset, then select that file under Restore JSON. Compare the recovered values. Opening local files on a phone varies by device.' : 'Edit the instruction above. Download your text and reopen it in a text editor. Compare it with the original before reusing it. A local edit does not generate a new AI answer.'}</p>
 <div class="actions">${tool ? control('html', 'Download working HTML') : ''}${control('save', 'Save my worksheet')}${nav(lab[b.id], 'Open related studio →')}</div>
 ${heading(4, 'Try a different case')}
 <p>Optional independent practice · ${e(a.independentTransfer)}</p><label>Your result and how you checked it<textarea id="transfer-answer" rows="3"></textarea></label><p>Use Save my worksheet to keep the response. Ask a reviewer to repeat your check and record any help you needed. No automatic proficiency score.</p>
 ${extra}
 <h2 id="partTerms" tabindex="-1">Terms and sources</h2><dl>${a.vocabulary.map((t) => '<dt>' + t + '</dt><dd>' + e(glossary[t]) + '</dd>').join('')}</dl>
 <small>${e(w.actualVsReferenceOrigin)} · ${a.id} · ${e(a.sourceRefs.join(', '))}</small>
 <details><summary>Suggested background</summary>${a.prerequisites.map(chapterLink).join(' · ') || 'No previous experience required.'}</details>
 <div class="actions">${a.related.map(chapterLink).join(' · ')}${books[books.indexOf(b) + 1] ? nav(books[books.indexOf(b) + 1].id, 'Next book →') : ''}</div></div></div></article>`
}
export function setupReader() {
  const root = document.querySelector('[data-reader]')
  if (!root) return
  const a = findArticle(root.dataset.reader),
    w = a.workedExample,
    g = a.tryWithGuidance
  const $ = (s) => root.querySelector(s),
    editor = $('#edit-prompt'),
    message = $('#difference')
  if ($('.portable')) mount($('.portable'), w.artifact, a.id)
  function show() {
    worksheets.set(a.id, {
      prompt: editor.value,
      transfer: $('#transfer-answer').value,
    })
    const original = editor.value === w.fullCopyReadyPrompt,
      changed = editor.value === g.walkthrough
    message.textContent = original
      ? 'Original reference'
      : changed
        ? 'Changed reference'
        : 'Custom edit · check against the supplied facts. No model was called.'
    $('#revision').textContent = original
      ? w.expectedOutput
      : changed
        ? g.expectedResult
        : 'Compare your own result with both examples.'
  }
  function email() {
    const x = $('#ordered').value,
      y = $('#received').value
    if (![x, y].every((v) => /^\d{1,6}$/.test(v)) || +y > +x) {
      message.textContent =
        'Use whole counts with received no greater than ordered.'
      $('#revision').textContent = ''
      return
    }
    editor.value = w.fullCopyReadyPrompt.replace(
      g.original,
      'ordered ' + x + ' units and received ' + y,
    )
    show()
    message.textContent =
      'Local calculation · ' + x + ' − ' + y + ' = ' + (x - y)
    $('#revision').textContent = w.expectedOutput.replace(
      'ordered 10 units but received 8, leaving a shortage of 2',
      'ordered ' +
        x +
        ' units but received ' +
        y +
        ', leaving a shortage of ' +
        (x - y),
    )
  }
  $('#transfer-answer').value = worksheets.get(a.id)?.transfer || ''
  $('#transfer-answer').oninput = () => {
    worksheets.get(a.id).transfer = $('#transfer-answer').value
  }
  show()
  editor.oninput = show
  if ($('#ordered')) $('#ordered').oninput = $('#received').oninput = email
  root.addEventListener('click', async (ev) => {
    const k = ev.target.dataset.read
    if (!k) return
    if (k === 'terms') {
      $('#partTerms').focus()
      return
    }
    if (k.startsWith('part')) {
      $('#' + k).focus()
      $('#' + k).scrollIntoView()
      return
    }
    if (k === 'copy') {
      try {
        await navigator.clipboard.writeText(w.fullCopyReadyPrompt)
        $('#copy-note').textContent = 'Prompt copied.'
      } catch {
        const selection = getSelection()
        selection.selectAllChildren($('#exact'))
        $('#copy-note').textContent = 'Selected. Use Copy on your device.'
      }
      return
    }
    if (k === 'change' || k === 'reset') {
      const change = k === 'change'
      editor.value = change ? g.walkthrough : w.fullCopyReadyPrompt
      if ($('#ordered')) {
        $('#ordered').value = change ? '12' : '10'
        $('#received').value = change ? '9' : '8'
        email()
      } else show()
      const button = $('.portable [data-tool="' + k + '"]')
      if (button) {
        if (change) button.click()
        else
          $('.portable').onclick({ target: { dataset: { tool: 'original' } } })
      }
      return
    }
    const file = document.createElement('a'),
      html = k === 'html'
    const text = html
      ? portable(a)
      : [
          a.title,
          w.actualVsReferenceOrigin,
          w.fullCopyReadyPrompt,
          w.expectedOutput,
          g.whatToDo,
          g.expectedResult,
          a.independentTransfer,
          ...(k === 'save' ? [editor.value, $('#transfer-answer').value] : []),
        ].join('\n\n')
    file.href = URL.createObjectURL(
      new Blob([text], { type: html ? 'text/html' : 'text/plain' }),
    )
    file.download = html
      ? a.id === 'B04-01'
        ? 'discrepancy-dashboard.html'
        : a.id + '.html'
      : a.id + '-' + k + '.txt'
    file.click()
    setTimeout(() => URL.revokeObjectURL(file.href), 5000)
  })
}
