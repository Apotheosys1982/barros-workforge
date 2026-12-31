// One source for setup in the lessons, Studio and approved worker context.
// Match the active keyboard separately from the OS. A handset brand alone
// doesn't identify the keyboard, and no keyboard is the source of the macro.
const apple =
  'On iPhone, open Settings → General → Keyboard → Text Replacement. Tap +. Put the full PascalCase macro in Phrase and only the short trigger in Shortcut. Tap Save. Type the shortcut and a space.'
const samsung =
  'On Android with Samsung Keyboard, open Settings → General management → Samsung Keyboard settings → Text shortcuts → Add (+). Put the short trigger in Shortcut phrase and the full instruction in Expanded phrase. Save the entry, type the trigger and select the suggestion.'
const google =
  'On Android with Gboard, open its Settings → Dictionary → Personal dictionary. If available, select a language and tap +. Put the full instruction in the word field and the trigger in the optional shortcut field. Type the trigger and look for the suggestion. Some versions only support short entries.'
const microsoft =
  'On Android with Microsoft SwiftKey, open the keyboard toolbar → Clipboard → Settings → +. Save the full instruction as Clip content. Open that clip, enter the short trigger in its shortcut field and save. Type the trigger and tap the matching prediction.'
const android =
  'On Android, check which keyboard is active. Look for a shortcut feature in that keyboard’s settings. If supported, assign a short trigger to the full reusable text. The controls depend on the keyboard and version.'
const neutral =
  'If your keyboard offers text shortcuts, save the entire instruction as the replacement and the short trigger separately. Select the suggestion if prompted.'
const fallback =
  'In a blank note, compare the entire expanded text with your saved original. If any step is missing, paste the full Phrase. Add today’s request and review before sending.'
export const plainText =
  'Keep the complete reusable line in a plain text file or your Vault. You can paste it in any chat, add current facts below it and inspect the draft before sending. A keyboard shortcut is optional. Keep private details out of shared keyboards, clipboard history and synced notes.'
export const setupPaths = [apple, samsung, google, microsoft]
export function keyboardGuidance({ platform = '', keyboard = '' } = {}) {
  const ios = /^(?:ios|iphone)$/i.test(platform)
  const mobile = /^android$/i.test(platform)
  const device = !keyboard
    ? ios
      ? apple
      : mobile
        ? android
        : neutral
    : ios
      ? /apple|ios|iphone/i.test(keyboard)
        ? apple
        : neutral
      : /samsung/i.test(keyboard)
        ? samsung
        : /gboard/i.test(keyboard) && mobile
          ? google
          : /swiftkey/i.test(keyboard) && mobile
            ? microsoft
            : mobile
              ? android
              : neutral
  return device + ' ' + fallback
}
