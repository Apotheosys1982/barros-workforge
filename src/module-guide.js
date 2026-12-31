import { chapterModules } from './textbook-data.js'
import catalogue from '../curriculum/modules.json' with { type: 'json' }

export const levels = ['Beginner', 'Intermediate', 'Advanced']
export const findModule = (id) => chapterModules.get(id)||catalogue.find((m) => m.id === id)
const words = (s) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .match(/[\p{L}\d]+/gu) || []
const skip = new Set(
  'a an the for about in i to me my can you please show how do is want learn'.split(
    ' ',
  ),
)
export function searchModules(query = '', rows = []) {
  const tokens = words(query).filter((w) => !skip.has(w))
  const phrase = tokens.join(' ')
  return catalogue
    .map((m) => {
      const names = [m.title, ...m.aliases, m.id].map((s) =>
        words(s)
          .filter((w) => !skip.has(w))
          .join(' '),
      )
      const body = [
        ...names,
        m.level.toLowerCase(),
        m.objective.toLowerCase(),
      ].join(' ')
      const score = !phrase
        ? 1
        : names.includes(phrase)
          ? 5
          : names.some((n) => n.includes(phrase))
            ? 4
            : tokens.every((w) => body.includes(w))
              ? 3
              : rows.some((r) => r.id === m.id)
                ? 1
                : 0
      return { m, score }
    })
    .filter((r) => r.score)
    .sort((a, b) => b.score - a.score)
    .map((r) => r.m)
}
export function moduleContext(id) {
  const m = findModule(id)
  if (!m) return
  const { title, level, objective, readingId, starter } = m
  return {
    id,
    title,
    level,
    objective,
    readingId,
    starter,
    revision: m.revision,
    check: m.check,
    reviewTerms: m.reviewTerms,
  }
}
// These are limited template operations. Recover only fields used by this
// procedure, and only across adjacent, same-module, operator-supplied turns.
function subjectOf(q) {
  const description = q.match(
    /\b(?:an?|the|our|my)\s+([\p{L}\d -]{2,56}?)\s+(?:macro|shortcut|panel|council)\b/iu,
  )?.[1]
  const after = q.match(
    /\b(?:for|about|on|to review|to check|to assess|to plan|to decide|to choose)\s+(.+)/iu,
  )?.[1]
  return [description, after]
    .filter(Boolean)
    .join(' for ')
    .replace(
      /^(?:(?:an?|the|my|our|checking|reviewing|planning|assessing|writing|creating|drafting)\s+)+/i,
      '',
    )
    .replace(/[?.!]+$/, '')
    .trim()
    .slice(0, 220)
}
function council(topic, instruction) {
  return (
    'Use one decision and one evidence packet. Give each reviewer a different reason to disagree. Here is a reusable instruction.\n\n“Simulate a council about ' +
    topic +
    '. ' +
    instruction +
    'First separate the decision, my constraints and the evidence I supplied. Ask for the missing decision if it is unclear. Have a practitioner compare feasibility, an affected person challenge usefulness and a skeptic find the assumption most likely to fail. For each, give a recommendation, its evidence and what would change it. Compare at least two options, preserve the strongest dissent and propose a reversible next step. Leave the decision with me.”\n\nThese are simulated perspectives. For independent reviews, give the same approved material to separate reviewers before showing them one another’s answers. Compare their sources and keep any unresolved disagreement.'
  )
}
// The same check is available in the reader, the portable lesson and
// scoped assistance. Only the operator can supply their project details.
export function asksForCheck(question) {
  const tokens = words(question)
  const has = (...terms) => terms.some((t) => tokens.includes(t))
  return (
    tokens.length <= 18 &&
    has(
      'verify',
      'test',
      'check',
      'validate',
      'trust',
      'trusting',
      'failure',
      'wrong',
      'confirm',
      'evaluate',
      'judge',
    ) &&
    has(
      'result',
      'results',
      'work',
      'this',
      'it',
      'output',
      'answer',
      'draft',
      'verify',
      'response',
      'correct',
      'worked',
      'right',
      'that',
      'these',
      'reliable',
    ) &&
    !has(
      'write',
      'compile',
      'produce',
      'create',
      'build',
      'download',
      'send',
      'dispatch',
      'file',
      'open',
      'approval',
      'email',
    )
  )
}
export function moduleGuide(question, module, turns = []) {
  const m = findModule(module?.id)
  if (!m || chapterModules.has(m.id)) return null
  const q = question.trim()
  const instruction = words(q)
  const has = (...terms) => terms.some((t) => instruction.includes(t))
  const intro = has(
    'lesson',
    'module',
    'chapter',
    'learning',
    'topic',
    'here',
    'this',
    'that',
    'it',
  )
  const start =
    has('begin', 'start', 'started', 'beginner', 'basics') &&
    (intro || instruction.length <= 5)
  const concept = has(
    'teach',
    'teaching',
    'learn',
    'learning',
    'about',
    'why',
    'matter',
    'enable',
    'accomplish',
    'explain',
    'simpler',
    'purpose',
    'useful',
    'say',
    'phrase',
    'ask',
  )
  if (asksForCheck(q) && m.check)
    return 'Here’s a way to check the lesson example.\n\n' + m.check
  if (
    m.id === 'WF-M12' &&
    has(
      'yaml',
      'parser',
      'syntax',
      'hierarchy',
      'hierarchical',
      'executable',
    ) &&
    has(
      'need',
      'must',
      'require',
      'required',
      'parser',
      'executable',
      'difference',
    )
  )
    return (
      'You can use structured prompts directly in a chat. ' +
      m.objective +
      '\n\n' +
      m.starter +
      '\n\nFor example, indent “keep the draft private” under Limits. The assistant reads that as an instruction. If a program later imports a configuration file, follow that program’s format and validate the file separately.'
    )
  const build = has(
    'example',
    'show',
    'write',
    'make',
    'design',
    'give',
    'create',
    'build',
    'set',
    'assemble',
    'draft',
    'teach',
    'demonstrate',
    'prepare',
    'need',
    'want',
    'help',
    'use',
    'apply',
    'configure',
    'organize',
    'form',
    'convene',
    'choose',
  )
  const revision = has(
    'adapt',
    'tailor',
    'apply',
    'change',
    'revise',
    'modify',
    'customize',
    'instead',
    'also',
    'include',
    'add',
    'replace',
    'now',
    'actually',
    'keep',
    'switch',
    'update',
  )
  const related = turns
    .slice(-4)
    .filter((t) => t.moduleAnswer && t.preparedInstruction && t.id === m.id)
  const previous = related.at(-1)
  const current = subjectOf(q)
  const inScope =
    has(
      'macro',
      'macros',
      'shortcut',
      'pascalcase',
      'council',
      'panel',
      'roles',
      'perspectives',
    ) ||
    intro ||
    (revision && previous)
  const councilRequest =
    ['WF-M31', 'WF-M09'].includes(m.id) && !has('macro', 'shortcut')
  if (
    councilRequest &&
    inScope &&
    (build || revision || start) &&
    !has('website', 'html', 'coding', 'javascript', 'workorder') &&
    !has('why', 'what', 'meaning', 'define', 'explain', 'learning', 'teaching')
  ) {
    const base =
      related
        .map((t) => subjectOf(t.question))
        .filter(Boolean)
        .at(-1) || ''
    const audience = q.match(
      /\b(?:audience|readers?|recipients?)\s+(?:is|are|to|with|will be)\s+(.+?)(?=\s+and\b|[?.!,]|$)/i,
    )?.[1]
    const topic =
      audience && base
        ? base.split(' for ')[0] + ' for ' + audience
        : current || base
    if (!topic) return m.objective + '\n\n' + m.starter
    const change =
      revision && base && !current
        ? 'Apply this latest direction in place of conflicting details — ' +
          q.replace(/[.?!]+$/, '') +
          '. '
        : ''
    return council(topic, change)
  }
  if (instruction.length <= 13 && (start || (intro && concept)))
    return m.objective + '\n\n' + m.starter
  return null
}
export const isInstruction = (text) =>
  typeof text === 'string' &&
  (text.includes('@@') ||
    text.includes('“Simulate a council') ||
    text.includes('“Act as'))
