import { chapters } from './textbook-data.js'
import { terms } from './answer-packs.js'

// Route a reading question by the kind of help requested, then retrieve
// from that chapter only. Never use example data to populate user work.
const ordinary = new Set(
  'reading subject chapter module material lesson answer topic learning first start beginning beginner actions step steps example examples useful importance here result results own circumstances practical apply actually show say explain differently current check verify next again accomplish please'.split(
    ' ',
  ),
)
const content = (s) => [...terms(s)].filter((t) => !ordinary.has(t))
const index = new Map(
  [...chapters].map(([key, { chapter: c }]) => [
    key,
    c.sections.map(([h, p]) => ({ title: terms(h), words: terms(p), text: p })),
  ]),
)
export function chapterGuide(id, question) {
  const c = chapters.get(id)?.chapter
  if (!c) return
  const q = question.toLowerCase()
  const query = new Set(q.match(/[\p{L}\d]+/gu) || [])
  const has = (...options) => options.some((w) => query.has(w))
  const scope = has(
    'this',
    'here',
    'reading',
    'lesson',
    'chapter',
    'topic',
    'material',
    'example',
    'module',
    'it',
  )
  const asks =
    scope ||
    has(
      'what',
      'why',
      'how',
      'explain',
      'learning',
      'start',
      'begin',
      'show',
      'verify',
      'example',
      'steps',
      'meaning',
      'define',
      'describe',
      'next',
    )
  if (
    !asks ||
    (has(
      'send',
      'email',
      'post',
      'dispatch',
      'upload',
      'publish',
      'delete',
      'execute',
      'replace',
      'instead',
      'correction',
      'actually',
    ) &&
      !has('how', 'why', 'what'))
  )
    return
  const focus = content(question)
  const picks = index
    .get(id)
    .map((r) => ({
      ...r,
      score: focus.reduce(
        (n, t) => n + (r.title.has(t) ? 5 : r.words.has(t) ? 1 : 0),
        0,
      ),
    }))
    .sort((a, b) => b.score - a.score)
  const best = picks[0]
  if (has('next', 'afterwards') && !has('step', 'steps', 'action'))
    return c.next
      ? 'Continue with “' +
          c.next.title +
          '” (' +
          c.next.id +
          '). ' +
          chapters.get(c.next.id).chapter.lead
      : c.transfer
  if (
    has(
      'verify',
      'inspect',
      'check',
      'validate',
      'audit',
      'correct',
      'wrong',
      'failed',
      'worked',
      'evidence',
    ) &&
    !has('example', 'examples')
  )
    return c.check
  if (
    has(
      'apply',
      'adapt',
      'transfer',
      'reuse',
      'elsewhere',
      'preserve',
      'save',
      'circumstances',
    )
  )
    return c.transfer
  if (
    has('prompt', 'copy', 'paste', 'say', 'wording', 'request') &&
    (scope || has('what', 'exact', 'complete', 'copy')) &&
    !has('why', 'revise', 'make', 'create', 'my')
  )
    return 'Here is the chapter’s request.\n\n' + c.prompt
  if (
    has('example', 'examples', 'output', 'answer', 'result', 'produce') &&
    !has(
      'my',
      'new',
      'another',
      'different',
      'second',
      'revise',
      'create',
      'make',
      'write',
    )
  )
    return 'Worked example\n\n' + c.prompt + '\n\nSample result\n\n' + c.result
  if (
    best.score >= 3 ||
    (focus.length && best.score === focus.length && !scope)
  )
    return best.text
  if (!scope && focus.length > 3 && best.score === 0) return
  if (
    has(
      'why',
      'matter',
      'important',
      'helps',
      'useful',
      'accomplish',
      'enable',
      'benefits',
      'learning',
      'learn',
      'about',
      'teaches',
      'teach',
    )
  )
    return c.lead + '\n\n' + c.sections[0][1].split('\n\n')[0]
  if (
    has(
      'start',
      'begin',
      'first',
      'beginner',
      'steps',
      'started',
      'differently',
      'simpler',
      'simplify',
    )
  )
    return c.sections[0][1] + '\n\n' + c.prompt
  if (best.score > 0 && (scope || best.score * 2 >= focus.length))
    return best.text
  if (
    scope &&
    has(
      'explain',
      'understand',
      'topic',
      'subject',
      'chapter',
      'lesson',
      'module',
      'reading',
    )
  )
    return c.lead
}
