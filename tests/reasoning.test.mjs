import { test } from 'node:test'
import assert from 'node:assert/strict'
import { reasoning } from '../src/reasoning.js'
import { findArticle } from '../src/books.js'
const explain = (id, q, prior) => reasoning(q, findArticle(id), prior)
test('Observed times retain units, direction, comparison limits and corrections', () => {
  const q = 'Before indexing the job took 80 seconds. It now takes 1 minute.'
  const r = explain('WF-M35', q)
  assert.match(r, /fell by 20 seconds/)
  assert.match(r, /25%/)
  assert.match(r, /cause/)
  assert.match(
    explain('WF-M35', 'Uploads went from 9 to 12 minutes.'),
    /rose by 3 minutes/,
  )
  assert.match(explain('WF-M35', 'Originally 12 minutes and now 6.'), /50%/)
  assert.match(
    explain(
      'WF-M35',
      'Actually 4 minutes now.',
      'Before 16 minutes. After 9 minutes.',
    ),
    /75%/,
  )
  assert.match(
    explain('WF-M35', 'The new run was 3 hours. The old run was 2 hours.'),
    /rose by 1 hour/,
  )
  assert.match(explain('WF-M35', 'We moved from 0 to 8 seconds.'), /undefined/)
})
test('A speaker, a simulated role and an observed action are different sources', () => {
  assert.match(
    explain(
      'WF-M08',
      'The sign reads “Gallery may close if wet”. Did it close?',
    ),
    /Gallery may close if wet/,
  )
  assert.match(
    explain(
      'WF-M40',
      'Would one assistant playing a dozen voices be independent?',
    ),
    /zero independent/,
  )
  assert.match(
    explain('WF-M34', 'A panel was shown the consensus. Is this blind?'),
    /Disclose/,
  )
  assert.match(
    explain('B12-02', 'The screen shows 618 corrections. Who reviewed them?'),
    /618/,
  )
  assert.match(
    explain(
      'B09-01',
      'Everyone agrees except a reviewer who cannot confirm backup.',
    ),
    /saved file/,
  )
})
test('Human communication retains the supplied schedule and does not act', () => {
  const change = explain(
    'B12-01',
    'Orientation moved from Tuesday to Saturday with no time yet.',
  )
  assert.match(change, /Saturday/)
  assert.doesNotMatch(change, /Tuesday/)
  assert.match(change, /awaiting confirmation/)
  assert.match(change, /No message was sent/)
  assert.match(explain('B12-01', 'Meeting moved to Sunday at 14:15.'), /14:15/)
  assert.match(
    explain('B11-03', 'Does it default to cloud inference?'),
    /^There is no automatic/,
  )
  assert.match(
    explain('B11-02', 'I hold revision 2 but the gateway is at 8.'),
    /2 and 8/,
  )
  assert.equal(explain('WF-M10', 'How much is a ticket?'), null)
  assert.equal(explain('WF-M01', 'An agenda is missing.'), null)
})
