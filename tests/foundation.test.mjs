import test from 'node:test'
import assert from 'node:assert/strict'
import { foundation } from '../src/foundation.js'

const explain = (id, text) => foundation(text, { id })

test('Retain controlling evidence, ask when authority remains unknown', () => {
  assert.match(
    explain(
      'WF-M03',
      'A draft says Sunday but the approved timetable says Monday.',
    ),
    /Retain Monday.*Sunday unverified/,
  )
  assert.match(
    explain('B05-02', 'Both records are signed. Monday and Sunday disagree.'),
    /^Hold/,
  )
  assert.match(
    explain('B05-01', 'Our scan shows either B or 8 on the label.'),
    /B and 8.*imported value/,
  )
  assert.equal(explain('B05-01', 'Where is Paris?'), null)
})
test('Retain resolved configuration and identifiers', () => {
  const r = explain(
    'WF-M11',
    'My settings use weekends in Eastern time with view-only access. What else?',
  )
  assert.match(r, /weekends, Eastern time, view-only/)
  assert.match(r, /affect the result · audience, format\./)
  const code = explain('WF-M12', 'Use route 00089 and set the switch off.')
  assert.match(code, /route: "00089"\nenabled: false/)
})
test('Different branches and authority statements give different decisions', () => {
  const q =
    'An invoice and a label both use the order. A package joins them. Only the '
  assert.match(
    explain('WF-M23', q + 'label changed.'),
    /Rebuild label and then package.*Keep order and invoice/,
  )
  assert.match(
    explain('WF-M23', q + 'order changed.'),
    /Rebuild order, invoice, label and then package/,
  )
  assert.match(
    explain(
      'WF-M19',
      'We approved a three-day pilot. The team recommends an expansion.',
    ),
    /only the three-day pilot/,
  )
  for (const claim of [
    'An assistant approved a pilot.',
    'We never approved a pilot.',
    'If we authorized a pilot, what next?',
  ])
    assert.equal(explain('WF-M19', claim), null)
})
