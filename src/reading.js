import { lab as practiceLab, bindLab } from './practicum.js'
import { explainSteps, comparison, gitLab } from './walkthrough.js'
import { bindEvidence, worksheet, evidence } from './direction.js'
import { assets, design } from './design-example.js'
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
 <p><b>AI skill · ${e(a.competency)}</b></p><p><b>What you’ll make</b> · ${tool ? 'A small working browser tool.' : 'A reusable instruction and a checked draft.'} Use this page without an account or model.</p>
 <button class="textlink" data-read="terms">Explain the terms ↓</button>
 <figure aria-label="Worked transformation"><div>${e(g.revision ? w.expectedOutput : g.original)}</div><span aria-hidden="true">→</span><div>${e(g.revision ? g.expectedResult : g.change)}</div><figcaption>Direct the change in words. Compare the results against the source.</figcaption></figure>
 <h2>${e(a.coach.focus)}</h2><p>${e(a.coach.explanation)}</p>
 <div><b>Try to break the result</b><p>${e(a.coach.counterexample)}</p></div>
 ${explainSteps(a)}
 ${email ? '<p><b>Why “Write an email about my order” falls short</b> · It leaves the AI guessing who will read it, what arrived and whether to act. The next message supplies the quantities, limits the length and asks a person to decide.</p>' : ''}
 ${heading(1, 'See the complete example')}
 <p>1. Choose <b>Copy prompt</b>. You can follow the whole example here. If you have an approved ${tool || a.book === 'B06' ? 'coding assistant' : 'AI chat'}, paste the fictional request there and submit it yourself. Keep the first response as version 1. Never include private data.</p>
 <pre id="exact">${e(w.fullCopyReadyPrompt)}</pre><div class="actions">${control('copy', 'Copy prompt')}${control('download', 'Download example')}</div><p id="copy-note" role="status"></p>
 <p><b>Why these constraints matter</b> · ${e(a.coach.focus)}. Compare the first result with the changed case below. Keep the source fixed unless the revised instruction explicitly replaces it.</p>
 <p>2. Compare your answer with this <b>authored reference</b>. Wording can differ. Check the facts and limits.</p><pre class="expected">${e(w.expectedOutput)}</pre>
 <p><b>Check it yourself</b> · ${e(a.oracle)}</p>
 ${heading(2, 'Direct a revision')}
 <p>Read the revised request. Choose <b>Load revision</b> to edit it. Change a requirement in your own words, then copy your draft to the same assistant. Save its new output separately.</p>
 <pre class="revision-prompt">${e(g.walkthrough)}</pre>
 ${email ? '<div class="split"><label>Ordered<input id="ordered" inputmode="numeric" value="10"></label><label>Received<input id="received" inputmode="numeric" value="8"></label></div>' : ''}
 <div class="actions">${control('change', 'Load revision')}${control('reset', 'Restore example')}</div>
 <label>Editable instruction<textarea id="edit-prompt" rows="6" maxlength="6000">${e(worksheets.get(a.id)?.prompt ?? w.fullCopyReadyPrompt)}</textarea></label>
 <div class="actions">${control('copyedit', 'Copy my draft')}</div><p id="edit-note" role="status"></p><p id="difference"  role="status"></p><pre id="revision">${e(w.expectedOutput)}</pre>
 <p><b>Expected after the revision</b> · ${e(g.expectedResult)}</p>
 ${heading(3, 'Run and compare')}
 ${tool || a.book === 'B06' ? `<p>Ask for complete files. Verify the code with a qualified reviewer before running it. Reject unexpected connections, tracking or requests for credentials. Save reviewed HTML without the surrounding code fences. Open each version locally in a desktop browser. If you cannot review code, study the supplied reference instead.</p>` : '<p>Place both responses beside the original facts. Look for a changed fact, a missing limit or an unsupported action. Ask the assistant to correct the first difference you can prove.</p>'}
 ${
   tool
     ? `<h3>Authored comparison files</h3><p>These are fixed examples for checking behavior. Download each and open it from Downloads. Back up a change, reset and restore the JSON. Compare your agent’s output separately.</p><div class="actions">${control('original', 'Original HTML')}${control('html', 'Revised HTML')}</div>
 <details id="fixture-view"><summary>Inspect the revised reference here</summary><div class="portable"></div></details>`
     : ''
 }
 ${a.book === 'B06' ? comparison(a, assets, control) : ''}
 ${a.id === 'B10-01' ? gitLab : ''}
 <p>Without an AI tool, compare the authored examples and describe the change. Leave the real run unobserved.</p>
 ${practiceLab(a.id)}
 <p><b>Keep both versions.</b> Save the first reply and the revised one as separate files. Mark the changed line, the constraint that stayed fixed and any new assumption. If a fact changed without authority, quote the original line and ask the assistant to change only the requested part.</p>
 <p>Optional evidence worksheet · use this after comparing the outputs. An authored example is not evidence that you directed a real assistant.</p>
 ${worksheet()}
 ${heading(4, 'Transfer the skill')}
 <p>${e(a.independentTransfer)}</p><label>Your new instruction, test and evidence<textarea id="transfer-answer" rows="3"></textarea></label><p>Save a text copy for a reviewer. Only a separately observed attempt can establish independent use.</p>
 <div class="actions">${control('save', 'Save my worksheet')}${nav(lab[b.id], 'Open related studio →')}</div>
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
  bindLab(root, a.id)
  const read = bindEvidence(root, worksheets.get(a.id)?.proof)
  root.addEventListener('input', () => {
    worksheets.get(a.id).proof = read()
  })
  function show() {
    worksheets.set(a.id, {
      proof: read(),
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
    if (k.startsWith('asset-')) {
      const link = document.createElement('a')
      const original = k.startsWith('asset-old-')
      link.download = k.slice(original ? 10 : 6)
      link.href = design(link.download, original)
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 5000)
      return
    }
    if (k === 'copyedit') {
      try {
        await navigator.clipboard.writeText(editor.value)
        $('#edit-note').textContent = 'Draft copied.'
      } catch {
        editor.select()
        $('#edit-note').textContent = 'Use Copy to keep your selected draft.'
      }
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
      editor.focus()
      return
    }
    const file = document.createElement('a'),
      html = k === 'html' || k === 'original'
    const text = html
      ? portable(a, k === 'html')
      : [
          a.title,
          w.actualVsReferenceOrigin,
          w.fullCopyReadyPrompt,
          w.expectedOutput,
          g.walkthrough,
          a.oracle,
          g.expectedResult,
          a.independentTransfer,
          ...(k === 'save'
            ? [
                editor.value,
                evidence(read()),
                JSON.stringify(read(), null, 2),
                $('#transfer-answer').value,
              ]
            : []),
        ].join('\n\n')
    file.href = URL.createObjectURL(
      new Blob([text], { type: html ? 'text/html' : 'text/plain' }),
    )
    file.download = html
      ? k === 'original'
        ? a.id + '-original.html'
        : a.id === 'B04-01'
          ? 'discrepancy-dashboard.html'
          : a.id + '.html'
      : a.id + '-' + k + '.txt'
    file.click()
    setTimeout(() => URL.revokeObjectURL(file.href), 5000)
  })
}
