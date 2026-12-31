import { bindKeyboard } from './keyboard.js'

// Keep the current line in reach after wrapping changes, including rotation.
// Leave a user editing an earlier line in control of the scroll position.
export function fitDraft(field) {
  const previous = field.scrollTop
  const atEnd = field.selectionStart === field.value.length
  if (matchMedia('(max-width: 700px), (pointer: coarse)').matches) {
    field.style.removeProperty('height')
    field.classList.toggle('single-line', !field.value.includes('\n'))
    if (field.scrollHeight > field.clientHeight) field.classList.remove('single-line')
    field.scrollTop = atEnd ? field.scrollHeight : previous
    return
  }
  field.style.height = 'auto'
  if (!field.value) return
  field.style.height = Math.min(120, field.scrollHeight) + 'px'
  field.scrollTop = atEnd ? field.scrollHeight : previous
}

export function followViewport() {
  return bindKeyboard(fitDraft)
}
