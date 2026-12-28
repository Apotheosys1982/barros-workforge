import library from '../curriculum/library.json' with { type: 'json' }
import register from '../methodology/REGISTRY.json' with { type: 'json' }
import cases from '../curriculum/cases.json' with { type: 'json' }
export const { books, articles } = library
export const glossary = {
  Prompt: 'The message you give an AI, including instructions and facts.',
  Context: 'The facts, source version and boundaries available for this task.',
  Model:
    'Software that generates a continuation from patterns learned during training.',
  HTML: 'Text that specifies the structure and content of a page.',
  CSS: 'Rules that style content and adapt it to the screen.',
  JavaScript: 'Code the browser can run when you click or edit a field.',
  JSON: 'A text format that stores named values and lists for recovery.',
  KPI: 'A key performance indicator. Define its population, formula and unit.',
  OCR: 'Reading characters from an image. Check extracted text against the page.',
  API: 'An agreed way for applications to request data or actions.',
  MCP: 'A protocol for connecting compatible assistants to tools and resources.',
  Revision: 'An identifiable version of a record or file.',
  Harness: 'The checks, permission limits and recovery rules around a task.',
  Graph: 'A map of tasks and which earlier results each requires.',
  Verification:
    'Compare what actually happened with a separately known result.',
  Provenance: 'Where a claim or record came from and how it changed.',
  Authority: 'Who may decide or act, and under what limits.',
}
export const findArticle = (id) => articles.find((x) => x.id === id)
export const book = (id) => books.find((b) => b.id === id)
for (const a of articles) {
  const m = register.entries.find((x) => x.id === a.id)
  const b = book(a.book)
  const w = a.workedExample,
    g = a.tryWithGuidance
  const previous = articles.find(
    (x) => x.book === a.book && x.order === a.order - 1,
  )
  const related = articles
    .filter((x) => x.book === a.book && Math.abs(x.order - a.order) === 1)
    .map((x) => x.id)
  const prerequisites = [
    ...new Set([
      ...(m?.prerequisites || []),
      ...(previous
        ? [previous.id]
        : b.prerequisites.map((k) => articles.find((x) => x.book === k).id)),
    ]),
  ]
  const terms = Object.keys(glossary).filter((x) =>
    (a.title + a.plainLanguageSummary + w.fullCopyReadyPrompt)
      .toLowerCase()
      .includes(x.toLowerCase()),
  )
  Object.assign(a, {
    version: library.version,
    level: m?.level || (b.tier === 'Foundation' ? 1 : 4),
    technical: m?.technique_name || b.title,
    prerequisites,
    related,
    sourceRefs: m?.documented_origin || ['Original synthetic teaching case'],
    track: b.tier,
    qualification: 'Independent learner evidence pending',
    vocabulary: terms.length ? terms : ['Prompt', 'Verification'],
    useCase: cases[a.id]?.scene || a.plainLanguageSummary,
    learningOutcome: m?.intended_learning_outcome || a.title,
    explain: cases[a.id]?.reason || a.plainLanguageSummary,
    runInstructions: [
      'Read the supplied facts and limits.',
      'Copy the whole example or use the reference below.',
      'Compare the result and change one premise.',
    ],
  })
  Object.assign(w, {
    situation: a.useCase,
    syntheticInputs: w.fullCopyReadyPrompt,
    actualVsReferenceOrigin:
      'WorkForge teaching example · authored v2 · no model run implied',
    artifactRefOrReasonNotApplicable:
      a.id + '.' + (w.artifact === 'text' ? 'txt' : 'html'),
    lineAnnotations: [a.plainLanguageSummary, g.original + ' → ' + g.change],
    steps: a.runInstructions,
    expectedResultForEachStep: [g.original, w.expectedOutput, g.expectedResult],
    reset: 'Restore example',
    exportRecoveryOrJustification:
      w.artifact === 'text'
        ? 'Save the worksheet. Reopen it in a text editor.'
        : 'Save JSON backup. Restore JSON after reset.',
  })
  Object.assign(g, {
    whatToDo:
      g.revision || 'Replace “' + g.original + '” with “' + g.change + '”.',
    startingArtifact: w.artifact,
    walkthrough: g.revision
      ? w.fullCopyReadyPrompt +
        '\n\nNow revise this specification. ' +
        g.revision
      : w.fullCopyReadyPrompt.replace(g.original, g.change),
    visibleWorkedAnswer: g.expectedResult,
    revert: w.reset,
    help: a.explain,
  })
}
export const byRoute = (r) =>
  findArticle(['learn', 'practice', 'build'].includes(r) ? 'WF-M01' : r)
export function coaching(a) {
  return [
    a.title,
    a.plainLanguageSummary,
    'First, choose Copy prompt under Observe. Without a model, read the reference here.',
    a.workedExample.fullCopyReadyPrompt,
    'Synthetic example · authored reference',
    a.workedExample.expectedOutput,
    'Next, choose Load revision. Give the revised request to the same assistant, save its second output separately and compare both.',
    a.tryWithGuidance.walkthrough,
    a.oracle,
    a.tryWithGuidance.expectedResult,
    'Choose Restore example to undo.',
  ].join('\n\n')
}
