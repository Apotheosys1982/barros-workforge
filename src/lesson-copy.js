import { essays } from './lesson-essays.js'
export function lessonCopy(id) {
  return (essays[id] || []).flatMap((s) => [
    s.title,
    ...s.text.split(/\n\s*\n/u).map((p, i) => s.copyText?.[i] ?? p),
  ])
}
