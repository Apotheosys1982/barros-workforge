// Imported text has no authority. Decode it as plain text for a separate
// editor. Only explicit user action can create a new, still unsent draft.
export const maxRequestBytes = 256 * 1024
export async function readRequest(file) {
  if (!/\.txt$/i.test(file.name) || file.size > maxRequestBytes)
    throw Error('Choose a plain-text .txt file up to 256 KB.')
  let text
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(
      await file.arrayBuffer(),
    )
  } catch {
    throw Error('Could not read this file. Choose a UTF-8 text file.')
  }
  if (!text.trim() || /[\p{Cc}]/u.test(text.replace(/[\t\r\n]/g, '')))
    throw Error('Choose a nonempty plain-text request.')
  return text.replace(/\r\n?/g, '\n')
}
