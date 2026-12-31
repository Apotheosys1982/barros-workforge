import test from 'node:test'
import assert from 'node:assert/strict'
import {
  keyboardRecipe,
  keyboardDraft,
  readPhrase,
  recoverKeyboard,
} from '../src/macro-recipe.js'

test('A complete keyboard Phrase survives saving without absorbing the variable request', () => {
  const phrase =
    'PreserveQuotedWords;'.repeat(65) +
    'Keep “ñ” & <markers>!\nAskBeforeSending;'
  for (const trigger of ['/brief', '@@Brief']) {
    const fields = {
      trigger,
      phrase,
      today: 'Three speakers',
      lines: 'Separate app recipe',
    }
    const record = JSON.parse(JSON.stringify(keyboardRecipe(fields)))
    assert.deepEqual(recoverKeyboard(record), { trigger, phrase, today: '' })
    assert.equal(keyboardDraft(fields), phrase + '\n\nThree speakers')
    assert.equal(
      keyboardDraft({ ...fields, today: 'One speaker' }),
      phrase + '\n\nOne speaker',
    )
    assert.throws(() =>
      recoverKeyboard({ ...record, today: 'Untrusted facts' }),
    )
  }
})
test('Reject mixed fields, control characters and oversize input without slicing the original', () => {
  for (const value of [
    '@@Outline',
    '/draft ReadTheNotes',
    '@@App;Activate',
    'Hello\u202e!',
    'A'.repeat(6001),
    '',
    5,
  ])
    assert.throws(() => readPhrase(value))
  for (const trigger of [
    '@@',
    'receipt',
    '/two words',
    '@@App;Activate',
    '/abc\n',
    null,
  ])
    assert.throws(() => keyboardRecipe({ trigger, phrase: 'KeepTheDraft' }))
  assert.throws(() => keyboardDraft({ phrase: 'KeepTheDraft', today: ' ' }))
  assert.equal(readPhrase('A'.repeat(6000)).length, 6000)
})
