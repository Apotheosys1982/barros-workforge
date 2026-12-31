import test from 'node:test'
import assert from 'node:assert/strict'
import { calculate, countDraft, inspectValues } from '../src/inspect.js'

test('both orders of words and figures preserve source and observation', () => {
  for (const q of [
    'We booked 61 lanterns and got 44.',
    '44 lanterns arrived. 61 lanterns were expected.',
    'Actual: 44 lanterns. Target: 61 lanterns.',
    'Received 44 lanterns but expected 61.',
    'We have 44 lanterns against 61 requested.',
    'There are 44 lanterns on hand. 61 were ordered.',
    '61 lanterns scheduled 44 confirmed',
    '44 lanterns received 61 expected',
  ]) {
    const x = inspectValues(q)
    assert.deepEqual(
      x?.values,
      { planned: 61, observed: 44, unit: 'lanterns' },
      q,
    )
    assert.match(x.text, /Hold 17 lanterns/)
  }
  assert.match(
    inspectValues(
      'Actually 64 lanterns arrived',
      '61 lanterns booked, 44 confirmed',
    ).text,
    /Hold 3 lanterns.*over/,
  )
  assert.match(
    inspectValues('1 box expected, 2 boxes received').text,
    /Hold 1 box /,
  )
})

test('billing effects use the signed difference and integer cents', () => {
  for (const [q, sign] of [
    ['Ordered 17 racks, billed for 11 at $3.07 each.', '−$18.42'],
    ['Billed for 17 racks but ordered 11 racks at USD 3.07.', '$18.42'],
    ['Original 29, proposed quantity 19, unit price 1.7 dollars.', '−$17.00'],
    ['We ordered 4 and were invoiced for 7 at $0.01 a unit.', '$0.03'],
  ]) {
    const x = inspectValues(q)
    assert.ok(x?.values, q)
    assert.equal(x.text.split(' = ').at(-1).split('. Gross')[0], sign)
  }
  assert.match(
    inspectValues('Cash received $16.99, spent $32.01, promised $4.10').text,
    /−\$15\.02.*−\$10\.92/,
  )
})

test('a denominator is identified, bounded and never inferred from incompatible data', () => {
  assert.match(
    inspectValues('8 won out of 20 closed and 32 total').text,
    /40.00%.*25.00%/,
  )
  assert.match(inspectValues('8 wins, 24 total, 4 open').text, /40.00%.*33.33%/)
  assert.match(inspectValues('6 won 9 lost 5 undecided').text, /40.00%.*30.00%/)
  assert.match(
    inspectValues('Now 9 pending', '6 won, 9 lost, 5 pending').text,
    /40.00%.*25.00%/,
  )
  assert.match(
    inspectValues('0 wins 0 losses, 8 pending').text,
    /Unknown.*0.00%/,
  )
  assert.match(inspectValues('12 wins and 4 lost').text, /75.00%.*unknown/i)
  assert.throws(() => calculate('rate', { won: 2, lost: 1, waiting: -1 }))
  assert.throws(() => calculate('rate', { won: 2, total: 3.5 }))
})

test('mixed records, unsupported prices, duplicate or contradictory counts stop before computing', () => {
  for (const q of [
    'Row A1 shows 37 expected. Row B1 shows 3 received.',
    'A: 15 ordered, B: 14 shipped.',
    'We planned 30 kits and received 25 boxes.',
    '41 trays planned, 39 confirmed, 39 confirmed.',
    'Got 15 or 18, expected 31.',
    'Expected about 14, got 12.',
    'We booked 26 and got - 3.',
    '7.6 ordered but billed for 11 at $0.80.',
    '36 ordered and 54 billed at $2.349.',
    '36 ordered and 54 billed at $2.39 or $4.13.',
    '36 ordered and 54 billed at -$2.39.',
    'Cash received $31 and spent £11.',
    'Cash received $22 and received $22.00.',
    '8 wins, 10 losses, 17 resolved.',
    '8 wins, 10 losses, 27 total, 4 pending.',
    '8 wins, 8 wins, 10 losses.',
    '4 won, 1 lost, 2 total.',
  ]) {
    const x = inspectValues(q)
    assert.match(x?.text || '', /clarification/, q)
    assert.equal(x.values, undefined)
  }
})

test('unsent notes preserve the recipient and disclose unknowns', () => {
  const q =
    'We booked 40 projectors and got 32. Draft a note for the facilities supervisor.'
  const draft = countDraft(q, inspectValues(q).values)
  assert.match(draft, /Draft only · facilities supervisor/)
  assert.match(draft, /40 projectors.*32.*shortfall of 8.*cause unknown/i)
  assert.match(
    countDraft('Note to a client', { planned: 4, observed: 5 }),
    /surplus of 1.*confirm/i,
  )
  assert.match(countDraft('Tell the supervisor', undefined), /not confirmed/)
  assert.doesNotMatch(draft, /already sent|due to|caused by/i)
})
