// Textbooks and the original skill modules have separate stable identities.
// Neither subjects nor conversations borrow a neighboring article's ID.
import library from '../curriculum/textbooks/catalogue.json' with { type: 'json' }
import { manuscripts } from './textbook-inputs.js'
import { macroLessons } from './macro-lessons.js'

export const textbookIndex = library
const all = library.flatMap((b) => b.chapters)
const source = new Map(manuscripts.map((m) => [m.id, m]))
const words = (s) => s.split(/\s+/u).filter(Boolean)
export const chapters = new Map()
export const chapterModules = new Map()
for (const volume of library) {
  for (const [index, entry] of volume.chapters.entries()) {
    const { id, title, modules } = entry
    const draft = source.get(id)
    if (!draft) continue
    const { lead, sections, prompt, result, check, transfer } = draft
    const pos = all.indexOf(entry)
    const previous = all[pos - 1],
      next = all[pos + 1]
    const focus = sections[0][0],
      begin = sections[0][1]
    const related = [previous?.id, next?.id].filter(Boolean)
    const summary = lead.split(/(?<=[.!?])\s+/)[0]
    const topics = [title, ...sections.map(([heading]) => heading)]
    const level =
      volume.number <= 3
        ? 'Beginner'
        : volume.number <= 8
          ? 'Intermediate'
          : 'Advanced'
    const facts = [
      { label: 'concept', terms: title, answer: lead },
      ...sections.map(([terms, answer]) => ({ label: 'steps', terms, answer })),
      { label: 'steps', terms: 'verify check result evidence', answer: check },
      {
        label: 'steps',
        terms: 'apply adapt transfer save preserve',
        answer: transfer,
      },
    ]
    const extra = id === 'T03.03' ? macroLessons['WF-M04'].example : null
    const chapter = {
      ...draft,
      ...entry,
      volume: volume.title,
      index: index + 1,
      previous,
      next,
      extra,
      minutes: Math.ceil(
        words(
          [lead, ...sections.flat(), prompt, result, check, transfer].join(' '),
        ).length / 200,
      ),
    }
    const article = {
      id,
      title,
      chapterId: id,
      chapter,
      technical: title,
      book: id.split('.')[0],
      order: index + 1,
      level,
      topics,
      related,
      version: '0.2.0-studio.11',
      sourceRefs: [id, ...modules],
      plainLanguageSummary: lead,
      oracle: check,
      independentTransfer: transfer,
      learningOutcome: summary,
      explain: begin,
      workedExample: { fullCopyReadyPrompt: prompt, expectedOutput: result },
      tryWithGuidance: {
        walkthrough: transfer,
        expectedResult: check,
        original: summary,
      },
      coach: { focus, explanation: begin },
      practice: {
        version: '0.2.0-studio.11',
        facts,
        product: title,
        reason: begin,
        wrong: check,
        repair: transfer,
        builder: prompt,
      },
      dialogue: {
        goal: lead,
        why: begin,
        lesson: check,
        ask: prompt,
        reply: result,
        stage: volume.title,
      },
      vocabulary: [],
      prerequisites: [],
      sections,
      portable: prompt,
    }
    chapters.set(id, article)
    chapterModules.set(id, {
      id,
      title,
      level,
      readingId: id,
      revision: article.version,
      objective: lead,
      starter: begin,
      check,
      aliases: topics,
    })
  }
}
// This validation runs before publishing either format.
export function requireTextbooks() {
  if (
    library.length !== 12 ||
    manuscripts.length !== 60 ||
    chapters.size !== 60
  )
    throw Error('Incomplete textbook collection')
  for (const [i, v] of library.entries()) {
    if (v.number !== i + 1 || v.chapters.length !== 5)
      throw Error('Incomplete volume ' + v.title)
    v.chapters.forEach(({ id }, j) => {
      const a = chapters.get(id)?.chapter
      if (
        !a ||
        id !== 'T' + String(i + 1).padStart(2, '0') + '.0' + (j + 1) ||
        a.sections.length < 2 ||
        ![
          a.lead,
          ...a.sections.flat(),
          a.prompt,
          a.result,
          a.check,
          a.transfer,
        ].every((v) => typeof v === 'string' && v.trim())
      )
        throw Error('Incomplete chapter ' + id)
    })
  }
  for (const key of ['lead', 'prompt', 'result', 'check', 'transfer']) {
    if (new Set(manuscripts.map((a) => a[key].trim())).size !== 60)
      throw Error('Repeated chapter material in ' + key)
  }
}
export const searchChapters = (query) => {
  const tokens = query.toLowerCase().trim().split(/\s+/).filter(Boolean)
  return [...chapters.values()].filter(({ chapter: c }) => {
    const text = [
      c.id,
      c.volume,
      c.title,
      c.lead,
      ...c.sections.flat(),
      c.prompt,
      c.result,
      c.check,
      c.transfer,
    ]
      .join(' ')
      .toLowerCase()
    return tokens.every((w) => text.includes(w))
  })
}
