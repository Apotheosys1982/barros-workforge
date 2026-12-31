// Keyboard text is data. Never run it through the app activation parser.
export const keyboardSchema = 'workforge/keyboard-phrase/1'
const unsafe =
  /[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069\ud800-\udfff]/u
function checkedText(text, label) {
  if (typeof text !== 'string' || !text.trim() || unsafe.test(text))
    throw Error(
      'Enter readable text for ' +
        label +
        '. Remove hidden control characters.',
    )
  if (text.length > 6000)
    throw Error(
      label +
        ' exceeds 6,000 text units. The original is still here. Shorten it before continuing.',
    )
  return text
}
export function readPhrase(value) {
  const text = checkedText(value, 'Phrase')
  if (/^\s*(?:@@|\/)[\p{L}\p{N}_-]+(?:$|[;\s])/u.test(text))
    throw Error(
      'Move the shortcut into Shortcut. Paste only the reusable instructions in Phrase.',
    )
  return text
}
export function readTrigger(trigger) {
  if (
    typeof trigger !== 'string' ||
    trigger.length > 100 ||
    !/^(?:@@|\/)[\p{L}\p{N}_-]+$/u.test(trigger)
  )
    throw Error(
      'Choose a short trigger such as /outline or @@Outline without spaces.',
    )
  return trigger
}
export function keyboardRecipe({ trigger, phrase }) {
  // Explicit allowlist. Never include the one-off request or model output.
  return {
    schema: keyboardSchema,
    trigger: readTrigger(trigger),
    phrase: readPhrase(phrase),
  }
}
export function recoverKeyboard(item) {
  if (
    item?.schema !== keyboardSchema ||
    Object.keys(item).sort().join() !== 'phrase,schema,trigger'
  )
    throw Error('The saved keyboard fields need review.')
  const { trigger, phrase } = keyboardRecipe(item)
  return { trigger, phrase, today: '' }
}
export function readCurrent(today) {
  return checkedText(today, 'Today’s request')
}
export function keyboardDraft({ phrase, today }) {
  return readPhrase(phrase) + '\n\n' + readCurrent(today)
}
