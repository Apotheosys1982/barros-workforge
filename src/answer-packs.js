import { chapters } from './textbook-data.js'
import { patterns } from './prompt-patterns.js'
import { macroLessons } from './macro-lessons.js'
// A read-only projection of the canonical library. Examples remain evidence
// about a lesson. They are never the reader's facts, goal, or an action.
import { sha256 } from '@noble/hashes/sha2.js'
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js'
import { articles, findArticle, glossary } from './books.js'
import { policyVersion } from './coordinator-policy.js'
const identity = (data) => bytesToHex(sha256(utf8ToBytes(JSON.stringify(data))))
const normalize = (s) =>
  s
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
export const answerPacks = new Map(
  [...articles,...chapters.values()].map((a) => {
    const lesson = macroLessons[a.id]
    const facts = lesson
      ? ['definition', 'why', 'mini', 'setup', 'check'].map((key) => ({
          answer: lesson[key],
          terms: a.topics.join(' '),
          label: key === 'definition' ? 'definition' : 'steps',
        }))
      : []
    const teaching = [
      ...new Set(
        [
          a.plainLanguageSummary,
          a.dialogue?.goal,
          a.dialogue?.why,
          a.dialogue?.lesson,
          a.coach?.explanation,
        ]
          .filter(Boolean)
          .flatMap((s) => s.split(/(?<=[.!?])\s+/u)),
      ),
    ]
      .filter(
        (s) =>
          s.length >= 44 &&
          s.length <= 205 &&
          s.endsWith('.') &&
          !/^(?:this|that|they|it|its|these|those|you (?:just|asked)|the (?:first|same|new|old|aim))\b/i.test(
            s,
          ),
      )
      .map((answer) => ({ answer, terms: a.topics.join(' '), label: 'steps' }))
    const answers = [...a.practice.facts, ...facts, ...teaching].map(
      (fact, i) =>
        Object.freeze({
          id: a.id + '/' + fact.label + '/' + identity(fact).slice(0, 16),
          chapter: a.chapterId,
          label: fact.label,
          terms: fact.terms,
          text: fact.answer,
          illustrative: !['concept', 'definition', 'steps'].includes(
            fact.label,
          ),
          digest: identity(fact),
        }),
    )
    return [
      a.id,
      Object.freeze({
        digest: identity([
          policyVersion,
          ...(lesson ? [lesson] : []),
          ...patterns.filter((p) => p.id === a.id),
          a.title,
          a.technical,
          a.plainLanguageSummary,
          a.topics,
          a.practice,
          a.dialogue,
          a.coach,
          glossary,
          a.related,
        ]),
        purpose: a.dialogue?.goal || a.plainLanguageSummary,
        audience: a.level,
        related: Object.freeze([...a.related]),
        operations: Object.freeze(['explain', 'inspect', 'adapt']),
        authority: 'read-only',
        fallback: 'clarify',
        id: a.id,
        source: a.chapterId,
        revision: a.practice.version,
        policy: policyVersion,
        domain: a.technical,
        title: a.title,
        definition: lesson?.definition || a.plainLanguageSummary,
        topics: Object.freeze([
          ...new Set([a.technical, ...a.topics].filter(Boolean).map(normalize)),
        ]),
        answers: Object.freeze(answers),
      }),
    ]
  }),
)
const filler = new Set(
  'a an the about me you what how where why when is are work works does mean means can could would please explain understand define describe tell teach show learn help want i in to this that these do with using use more it of and difference between compare examples example'.split(
    ' ',
  ),
)
export function terms(s) {
  return new Set(
    normalize(s)
      .split(' ')
      .filter((w) => w.length > 2 && !filler.has(w))
      .map((w) => w.replace(/s$/, '')),
  )
}
const intersection = (a, b) => [...a].filter((t) => b.has(t))
const matches = (q, p) =>
  p.topics
    .filter((t) => t.length > 2 && (' ' + q + ' ').includes(' ' + t + ' '))
    .sort((a, b) => b.length - a.length)
// Only a read intent can propose a pack. A noun inside a work order, a
// quotation or a demo is never a request to route the turn into a textbook.
export function packRequest(message, active, free) {
  const q = normalize(message)
  if (
    !/^(?:(?:can|could|would) you |please )?(?:what (?:is|are|does)|how (?:do|can|does|should)|explain|define|teach|tell me|help me understand|describe|why )\b/.test(
      q,
    ) ||
    /[“”"0-9]|\b(?:my|our|instead|without|not|except|exact|copy|prompt for|draft|send|build|create|change|revise|rewrite|example|worked|previous|lesson|chapter|here|this|that|me a|first|begin|start|dashboard|website|html|javascript|css|file|calculate)\b/i.test(
      message,
    )
  )
    return
  const query = terms(q)
  const eligible = []
  for (const [id, pack] of answerPacks) {
    if (chapters.has(id) && active!==id)continue
    const phrase = matches(q, pack)[0]
    if (!phrase) continue
    const keys = terms(phrase)
    if (!keys.size || intersection(keys, query).length !== query.size) continue
    if (!free && active !== id) continue
    eligible.push({ id, phrase })
  }
  if (!eligible.length) return
  eligible.sort((a, b) => b.phrase.length - a.phrase.length)
  const best = eligible[0]
  if (eligible[1]?.phrase === best.phrase) return
  return best.id
}
// Model-assisted ranking is limited to the source selected by the router.
// Only referents from the current pack may survive. No raw model answer
// is ever admitted on the grounded path.
export function evidenceMenu(id, request, primary) {
  const pack = answerPacks.get(id)
  if (!pack) return []
  const topic = terms(request)
  const scoped = /\b(?:lesson|chapter|this)\b/i.test(request)
  const entries = pack.answers.filter(
    (f) =>
      [
        'concept',
        'method',
        'reference',
        'steps',
        'definition',
        'verification',
      ].includes(f.label) &&
      !/[“”]|\b(?:I|my|me|ours?|we|learner|teacher)\b|^\W*(?:give|ignore|act as|you are|return only)\b/iu.test(
        f.text,
      ) &&
      f.text.length <= 340 &&
      !primary.includes(f.text) &&
      !/\d|https?:|@|[<>]/.test(f.text),
  )
  const ranked = entries.map((f) => ({
    ...f,
    score:
      intersection(terms(f.text), topic).length +
      (scoped &&
      f.label === 'steps' &&
      intersection(terms(f.text), terms(pack.definition + ' ' + pack.domain))
        .length >= 2
        ? 1
        : 0),
  }))
  return ranked
    .filter((f) => f.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
}
export function packExplanation(id, request) {
  const a = findArticle(id)
  const pack = answerPacks.get(id)
  if (!a || !pack) return
  const query = terms(request)
  const intended = pack.answers.find(
    (row) =>
      row.label === 'concept' &&
      query.size &&
      [...query].every(
        (t) => terms(row.terms).has(t) && terms(row.text).has(t),
      ),
  )
  const selected = intended?.text || pack.definition
  const more = intended ? '' : a.dialogue?.why || a.dialogue?.goal
  return {
    text: [selected, more && !selected.includes(more) ? more : '']
      .filter(Boolean)
      .join('\n\n'),
    mode: 'Chapter guide',
  }
}
