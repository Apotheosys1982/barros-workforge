import test from 'node:test'
import assert from 'node:assert/strict'
import { runInNewContext } from 'node:vm'
import {
  ordersHTML,
  ordersPrompt,
  ordersLesson,
  ordersTransfers,
} from '../src/orders.js'
import { findArticle } from '../src/books.js'

// Execute the actual script embedded in the downloaded HTML. These ports supply
// just the controls used by mount. Layout and file handling require a browser.
function openFile(revised = false) {
  const file = ordersHTML(revised)
  const script = file.match(/<script>([\s\S]+?)<\/script>/)[1]
  const controls = {}
  const cells = []
  const rows = [0, 1, 2].map(() => {
    const output = {},
      button = {}
    return {
      output,
      button,
      classList: { toggle() {}, remove() {} },
      querySelector: (name) => (name === 'output' ? output : button),
    }
  })
  const root = {
    dataset: {},
    querySelector(s) {
      if (s === '[data-tool="undo"]') return null
      return (controls[s] ??= {})
    },
    querySelectorAll(s) {
      if (s === '[data-cell]') {
        cells.length = 0
        for (const [, cell] of controls['.tool-rows'].innerHTML.matchAll(
          /data-cell="([\d,]+)"/g,
        ))
          cells.push({ dataset: { cell }, hasAttribute: () => false })
        return cells
      }
      if (s === 'tbody tr') return rows
      if (s === 'output') return rows.map((r) => r.output)
      if (s === '[data-hold]') return rows.map((r) => r.button)
      throw Error(s)
    },
  }
  runInNewContext(
    script,
    { document: { querySelector: () => root }, structuredClone },
    { timeout: 500 },
  )
  return {
    summary: () =>
      controls['.tool-result'].innerHTML.replaceAll(/<[^>]+>/g, ''),
    error: () => controls['.tool-result'].textContent,
    edit(index, value) {
      const target = cells.find((x) => x.dataset.cell === index)
      target.value = value
      root.oninput({ target })
    },
    click(tool) {
      root.onclick({ target: { dataset: { tool } } })
    },
    rows,
    controls,
  }
}

test('One order prompt, the working file and seven complete transfers', () => {
  const chapter = findArticle('B04-01')
  assert.equal(ordersPrompt, chapter.workedExample.fullCopyReadyPrompt)
  assert.ok(
    ordersPrompt.length <= 2000 &&
      chapter.tryWithGuidance.walkthrough.length <= 2000,
  )
  assert.match(ordersPrompt, /100, unit price \$25/)
  assert.match(
    ordersPrompt,
    /3 orders, 2 matched, 1 exception and \+\$2,250\.00/,
  )
  assert.match(ordersLesson(String), /data-read="original" data-orders/)
  assert.equal(
    [...ordersTransfers(String).matchAll(/data-copy="order-use-\d"/g)].length,
    7,
  )
  assert.doesNotMatch(ordersHTML(), /<script[^>]+src=|<link |https?:\/\//)
})

test('Original file recomputes signed impact and keeps a zero-price exception visible', () => {
  const page = openFile()
  assert.match(page.controls['.tool-rows'].innerHTML, /<table>/)
  assert.equal(page.summary(), '3 rows · 1 flagged · +$2,250.00 · 2 matched')
  assert.equal(page.rows[0].button.disabled, false)
  assert.equal(page.rows[1].button.disabled, true)
  page.edit('0,2', '9')
  assert.equal(page.summary(), '3 rows · 1 flagged · −$25.00 · 2 matched')
  page.edit('0,3', '0')
  assert.equal(page.summary(), '3 rows · 1 flagged · $0.00 · 2 matched')
  page.edit('0,2', '10')
  assert.equal(page.summary(), '3 rows · 0 flagged · $0.00 · 3 matched')
  page.click('reset')
  assert.match(page.summary(), /2,250/)
})

test('Revised file handles offsetting amounts, cents, missing values and duplicate records', () => {
  const p = openFile(true)
  p.click('offset')
  assert.equal(
    p.summary(),
    '3 rows · 2 flagged · $0.00 · Gross $100.00 · 1 matched',
  )
  p.edit('0,3', '22.99')
  assert.equal(
    p.summary(),
    '3 rows · 2 flagged · −$4.02 · Gross $95.98 · 1 matched',
  )
  p.edit('1,3', '')
  assert.match(p.error(), /Unit USD needs/)
  assert.equal(p.controls['[data-tool="export"]'].disabled, true)
  assert.ok(p.rows.every((r) => r.button.disabled && !r.output.textContent))
  p.edit('1,3', '13')
  assert.equal(
    p.summary(),
    '3 rows · 2 flagged · −$19.02 · Gross $110.98 · 1 matched',
  )
  p.edit('1,0', 'a')
  assert.match(p.error(), /Duplicate ID/)
  p.click('reset')
  assert.equal(
    p.summary(),
    '3 rows · 1 flagged · +$2,250.00 · Gross $2,250.00 · 2 matched',
  )
})
