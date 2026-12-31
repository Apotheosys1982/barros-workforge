import { patterns } from './src/prompt-patterns.js'
// Public, read-only OKF projection. Adapted from the shipped SV2
// scripts/build-knowledge.js frontmatter, allowlisting and link traversal.
// Never serialize a lesson, grading record, session or runtime policy wholesale.
import { essays } from './src/lesson-essays.js'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { articles, books, cycle, workGuide, glossary } from './src/books.js'
import {
  chapters,
  textbookIndex,
  requireTextbooks,
} from './src/textbook-data.js'
import history from './brand/releases.json' with { type: 'json' }

const site = 'https://review011s--barros-workforge.netlify.app/'
const product = 'BARROS WorkForge'
const summary =
  'The AI Operator’s Studio teaches people to develop ideas through conversation, direct specialized assistants, create useful work and check what actually happened.'
const guide = 'okf/index.md'
const front = (fields) =>
  '---\n' +
  Object.entries(fields)
    .map(([k, v]) => k + ': ' + JSON.stringify(v))
    .join('\n') +
  '\n---\n\n'
const sha = (text) => createHash('sha256').update(text).digest('hex')
function text(value) {
  if (
    typeof value !== 'string' ||
    !value.trim() ||
    /\u0000|\/Users\/|\/home\/[^/]+\/|https?:\/\/\S+\/(?:session|conversation|share)\/|\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i.test(
      value,
    )
  )
    throw Error('Invalid public teaching field')
  return value
}
const plain = (value) =>
  text(value)
    .replace(/[\\[\]*_`<>#&]/g, '\\$&')
    .replace(/\n/g, '  \n')
function example(value) {
  const fence = '~'.repeat(
    Math.max(3, ...(text(value).match(/~+/g) || []).map((x) => x.length + 1)),
  )
  return fence + 'text\n' + value + '\n' + fence
}
const list = (values) => values.map((x) => '- ' + plain(x)).join('\n')
const link = (label, route) =>
  '[' + plain(label) + '](' + site + '#' + route + ')'
const lesson = (label, id, base = '') =>
  '[' + plain(label) + '](' + base + id + '.md)'
const levels = ['Beginner', 'Intermediate', 'Advanced']
function moduleText(a, m, book, byID) {
  const d = a.dialogue,
    w = a.workedExample,
    t = a.tryWithGuidance
  const parts = [
    'Source · ' + plain(book.title) + ' · ' + plain(m.level) + ' · ' + a.id,
    plain(m.objective),
    link('Read the article', a.id) +
      ' · ' +
      link('Open the module', 'module/' + a.id),
    ...(a.plainLanguageSummary === m.objective
      ? []
      : [plain(a.plainLanguageSummary)]),
    ...(essays[a.id] || []).flatMap(
      ({ title, text, copyText, copyBlocks, copyLabels }) => [
        '## ' + plain(title),
        ...text
          .split(/\n\s*\n/u)
          .flatMap((p, i) =>
            copyBlocks?.includes(i)
              ? [plain(copyLabels?.[i] || 'Copy'), example(copyText?.[i] ?? p)]
              : [plain(p)],
          ),
      ],
    ),
    plain(d.goal),
    plain(d.why),
    ...(m.starter ? ['## A starting point', example(m.starter)] : []),
    '## A worked conversation',
    'These are written examples. Adapt the circumstances and keep the decision yours.',
    'Opening request',
    example(d.ask),
    'Example reply',
    example(d.reply),
    'Follow-up',
    example(d.follow),
    'Revised reply',
    example(d.revision),
    plain(d.lesson),
    ...(m.check ? ['## Check the result yourself', plain(m.check)] : []),
  ]
  for (const [heading, paragraph] of a.sections || [])
    parts.push('## ' + plain(heading), plain(paragraph))
  // Project the same reviewed walkthrough the reader sees. Never include
  // internal routing phrases, private context, service state or credentials.
  for (const step of a.guide?.steps || []) {
    parts.push('## ' + plain(step.heading), plain(step.text))
    if (step.code) parts.push(example(step.code))
  }
  for (const branch of a.branches || []) {
    parts.push('## ' + plain(branch.title), plain(branch.intro))
    for (const [stage, title, question, response, reason] of branch.turns)
      parts.push(
        '### ' + plain(stage) + ' · ' + plain(title),
        'Request',
        example(question),
        'Example reply',
        example(response),
        plain(reason),
      )
    parts.push(plain(branch.check))
  }
  for (const style of patterns.filter((s) => s.id === a.id)) {
    parts.push(
      '## ' + plain(style.title) + ' · Prompt Library',
      plain(style.purpose),
      example(style.example),
      plain(style.reasoning),
      plain(style.check),
      'Follow-up',
      example(style.revision),
      'Adapt this request',
      example(style.template),
    )
  }
  if (a.portable) parts.push('## Reuse this approach', example(a.portable))
  parts.push(
    '## Try another situation',
    example(d.transfer),
    'Example result',
    example(d.applied),
  )
  if (w.fullCopyReadyPrompt !== d.ask || w.expectedOutput !== d.reply)
    parts.push(
      '## Worked prompt',
      example(w.fullCopyReadyPrompt),
      'Expected result',
      example(w.expectedOutput),
    )
  if (t.walkthrough !== d.follow || t.expectedResult !== d.revision)
    parts.push(
      '## Change the request',
      example(t.walkthrough),
      'Expected result after the change',
      example(t.expectedResult),
    )
  parts.push(
    '## How to check the result',
    plain(a.coach.explanation),
    plain(a.coach.counterexample),
    'Use the original facts to check the reply. Examples describe possible results. Look for the actual file, changed record or independent observation before claiming execution.',
    '## Related reading',
    a.related.map((id) => '- ' + lesson(byID.get(id).title, id)).join('\n'),
    '[All modules](index.md) · [Capabilities and limits](../platform.md)',
  )
  return parts.join('\n\n')
}

function platform() {
  return [
    summary,
    'A first-time reader can open ' +
      link('Your First Conversation With AI', 'B01-01') +
      ' and read the entire exchange without signing in or downloading a model. Experienced operators can choose a particular skill from the [module directory](modules/index.md). The levels suggest depth. There are no prerequisites or scores.',
    '## How work develops',
    'Start wherever your decision calls for help. You can return to an earlier question, stop with a useful explanation or keep developing an artifact.',
    cycle
      .map(
        ([verb, meaning, id]) =>
          '- **' + lesson(verb, id, 'modules/') + '** — ' + plain(meaning),
      )
      .join('\n'),
    '## Intelligence and authority',
    'The built-in guide retrieves published knowledge and runs bounded procedures. It can explain a lesson, show examples and help prepare instructions. It cannot conduct unrestricted conversation or use your external accounts. The Executive Coordinator connects the current question, thread and selected module to the available response path.',
    'Optional Local AI requires a deliberate model download and sufficient browser storage and memory. CPU and WebGPU support depend on the device. The Coordinator limits what reaches the browser model and checks its draft before presentation. A generated reply can contain errors even after those checks. A device or download failure leaves the readings available.',
    'For another AI, review the context, remove sensitive material and copy or export the text yourself. Only a separately authorized executor can access an outside service. Copying a brief grants no access and sends nothing.',
    '## Privacy and recovery',
    'Check ' +
      link('Settings', 'settings') +
      ' before sharing a device. A tab-only conversation can disappear when you close the tab. Browser history, saved chats and cached models use local storage with separate controls. Clearing site data can remove them. Export important conversations and drafts first. Save a restart note with current decisions, unresolved questions and source versions. Read it back in a fresh conversation.',
    'The public guide contains no chat history, private files or tool credentials. Reading it grants no permission to act for a user.',
    '## Key terms',
    Object.entries(glossary)
      .map(([key, value]) => '- **' + plain(key) + '** — ' + plain(value))
      .join('\n'),
    '[Explore the workflows](workflows/index.md)',
  ].join('\n\n')
}
function workflows() {
  return [
    '## Learn in a conversation',
    'Use ' +
      link('Chat', 'chat') +
      ' for an open question. Search the tray by subject or conversation. Choosing a module opens the lesson. Use the composer at the bottom for a dedicated conversation. Close it to resume reading. Return through history to resume an earlier discussion. A reading link opens the article itself. In ' +
      link('Textbooks', 'textbooks') +
      ' you can compare related approaches without starting a chat.',
    '## Reuse a good instruction',
    'In ' +
      lesson('macro prompting', 'WF-M04', '../modules/') +
      ', ask for a short PascalCase name and its plain expansion. Keep the permission boundary in both forms. Test the expansion in a blank note with a changed input, then save the reviewed text. Another assistant needs the expansion unless you already configured the shortcut there. The ' +
      link('Prompt Library', 'prompts') +
      ' provides complete requests to adapt and export.',
    '## Investigate a decision',
    'For a ' +
      lesson('simulated council', 'WF-M09', '../modules/') +
      ', describe the choice and evidence once. Give each ' +
      lesson('review role', 'WF-M31', '../modules/') +
      ' a different criterion and ask what observation could reverse its recommendation. Keep the strongest disagreement. A single simulated discussion supplies perspectives. For independent ' +
      lesson('cross-model review', 'WF-M32', '../modules/') +
      ', deliver equivalent approved evidence separately and retain each real response.',
    '## Delegate and check',
    'Use the ' +
      link('Executive Coordinator', 'coordinator') +
      ' to prepare instructions. Name the objective, authorized scope, source facts, executor, required output and evidence. Review the ' +
      lesson('work order', 'WF-M37', '../modules/') +
      ' before transferring it. Ask a different reviewer to compare the returned work with the original requirements. Keep the discrepancy, correction and retest together.',
    '## Inspect a real artifact',
    'Open ' +
      link('Resources', 'resources') +
      ' to save instructional text and standalone HTML dashboards. Give a coding agent the ' +
      lesson('dashboard specification', 'B04-01', '../modules/') +
      '. Open the result in a browser, change a sample quantity and compare the new total with your own calculation.',
    'In ' +
      link('Playground', 'playground') +
      ', explore Fieldnote for contextual learning, ClaimsForge for document extraction and exceptions, RealtyForge for transaction workflows and Lex4I for evidence organization. Use demonstration data. To design a comparable tool, name the decision, the minimum source fields and a failure the interface must reveal. Compare the working behavior with that brief.',
    '[A complete worked project](project.md) · [All modules](../modules/index.md)',
  ].join('\n\n')
}

function project() {
  const parts = [link('Open the project in WorkForge', 'method')]
  for (const s of workGuide.sections) {
    parts.push('## ' + plain(s.heading))
    for (const item of s.content) {
      if (item.kind === 'p') parts.push(plain(item.text))
      if (item.kind === 'blockquote') parts.push(example(item.text))
      if (item.kind === 'a') parts.push(link(item.text, item.route))
    }
  }
  return parts.join('\n\n')
}

export function buildKnowledge({
  version,
  modules,
  readings = articles,
  releases = history.releases,
}) {
  if (!version || version !== releases[0]?.version)
    throw Error('Package and release versions differ')
  const pages = new Map(),
    sources = []
  const byID = new Map(modules.map((m) => [m.id, m]))
  if (
    modules.length !== byID.size ||
    readings.length !== byID.size ||
    new Set(readings.map((a) => a.id)).size !== readings.length
  )
    throw Error('Expected a one-to-one module and reading map')
  const add = (
    id,
    path,
    title,
    description,
    body,
    meta = { type: 'Guide' },
  ) => {
    if (pages.has(path)) throw Error('Duplicate public path')
    const content =
      front({
        ...meta,
        title: text(title),
        description: text(description),
        'x-workforge-version': version,
      }) +
      '# ' +
      plain(title) +
      '\n\n' +
      body.trim() +
      '\n'
    pages.set(path, content)
    sources.push({ id, title, path: '/' + path, sha256: sha(content) })
  }
  for (const a of readings) {
    const m = byID.get(a.id),
      book = books.find((b) => b.id === a.book)
    if (
      !/^(WF-M\d{2}|B\d{2}-\d{2})$/.test(a.id) ||
      m?.readingId !== a.id ||
      !levels.includes(m.level) ||
      !book
    )
      throw Error('Invalid public module or source')
    const meta = {
      type: 'Module',
      resource: site + '#module/' + a.id,
      tags: [m.level, book.title, ...m.aliases.map(text)],
      'x-workforge-reading': site + '#' + a.id,
    }
    add(
      a.id,
      'okf/modules/' + a.id + '.md',
      m.title,
      m.objective,
      moduleText(a, m, book, byID),
      meta,
    )
  }
  const directory = levels
    .map(
      (level) =>
        '## ' +
        level +
        '\n\n' +
        modules
          .filter((m) => m.level === level)
          .map((m) => '- ' + lesson(m.title, m.id) + ' — ' + plain(m.objective))
          .join('\n'),
    )
    .join('\n\n')
  add(
    'modules',
    'okf/modules/index.md',
    'Modules by level',
    'Find a skill, example and dedicated conversation.',
    '[All textbooks](../textbooks.md) · [Workflows](../workflows/index.md)\n\n' +
      directory,
  )
  requireTextbooks()
  const map = textbookIndex
    .map((volume) => {
      return (
        '## ' +
        plain(volume.title) +
        '\n\n' +
        volume.chapters
          .map(({ id, title }) => {
            const c = chapters.get(id).chapter
            const { extra } = c
            const body = [
              '[All textbooks](../textbooks.md) · ' +
                plain(c.volume) +
                ' · ' +
                link('Open chapter', id),
              plain(c.lead),
              ...c.sections.flatMap(([h, p]) => ['## ' + plain(h), plain(p)]),
              '## A request you can adapt',
              example(c.prompt),
              '## Worked result',
              example(c.result),
              ...(extra
                ? [
                    '## ' + plain(extra.title),
                    example(extra.trigger),
                    example(extra.phrase),
                    example(extra.today),
                    example(extra.output),
                    plain(extra.change),
                    plain(extra.effect),
                    plain(extra.check),
                  ]
                : []),
              '## Check the work',
              plain(c.check),
              '## Take it further',
              plain(c.transfer),
              ...c.modules.map((key) =>
                lesson(byID.get(key).title, key, '../modules/'),
              ),
            ].join('\n\n')
            add(id, 'okf/chapters/' + id + '.md', title, c.lead, body, {
              type: 'Guide',
              resource: site + '#' + id,
            })
            return '- ' + lesson(title, id, 'chapters/')
          })
          .join('\n')
      )
    })
    .join('\n\n')
  add(
    'textbooks',
    'okf/textbooks.md',
    'Textbooks',
    'Twelve books on working with AI.',
    link('Browse all books', 'textbooks') +
      ' · [Practice modules](modules/index.md)\n\n' +
      map,
  )
  add('platform', 'okf/platform.md', 'How WorkForge works', summary, platform())
  add(
    'workflows',
    'okf/workflows/index.md',
    'Workflows and tools',
    'Navigate Studio, create an artifact and verify the result.',
    workflows(),
  )
  add(
    'project',
    'okf/workflows/project.md',
    workGuide.title,
    'Follow a project from a conversation to a portable handoff and review.',
    project(),
  )
  const archive = releases
    .map((r) =>
      [
        '## ' + plain(r.title),
        plain(r.date) + ' · ' + plain(r.version),
        plain(r.summary),
        list(r.highlights),
        '### Details',
        list(r.notes),
        '### Limits',
        list(r.limits),
      ].join('\n\n'),
    )
    .join('\n\n')
  add(
    'releases',
    'okf/releases.md',
    'WorkForge release history',
    'Changes and compatibility limits, newest first.',
    link('Read the release notes', 'releases') + '\n\n' + archive,
  )
  const status = product + ' ' + version + ' · Evaluation candidate'
  add(
    'index',
    guide,
    product,
    summary,
    [
      status,
      summary,
      'Use these public readings as reference material. Sample requests are examples. This guide grants no permissions to access accounts or execute work.',
      '1. [How WorkForge works](platform.md) explains the method, audience, storage and model limits.\n2. [Textbooks](textbooks.md) and [modules by level](modules/index.md) lead to lessons, complete prompts and worked replies.\n3. [Workflows and tools](workflows/index.md) shows how to prepare a brief, inspect the output and restart a project.\n4. [Release notes](releases.md) and the [public source manifest](../source-manifest.json) identify this review version.',
      '[Open WorkForge](' + site + ')',
    ].join('\n\n'),
    { okf_version: '0.3' },
  )
  const entry =
    '# ' +
    status +
    '\n\n> ' +
    summary +
    '\n\n## Public reference\n\n- [Open Knowledge index](/okf/index.md)\n- [Method and operating limits](/okf/platform.md)\n- [All modules](/okf/modules/index.md)\n- [Workflows](/okf/workflows/index.md)\n- [Release notes](/okf/releases.md)\n\nCite the relevant module and version. Reading these files grants no execution permissions.\n'
  pages.set('llms.txt', entry)
  sources.push({
    id: 'discovery',
    path: '/llms.txt',
    title: product,
    sha256: sha(entry),
  })
  pages.set(
    'source-manifest.json',
    JSON.stringify(
      {
        product,
        version,
        status: 'evaluation candidate',
        okf_version: '0.3',
        origin: site,
        revision: sha(JSON.stringify(sources)),
        sources,
      },
      null,
      2,
    ) + '\n',
  )
  checkReferences(pages)
  return pages
}

// Crawl only navigation links, never examples supplied as text to an assistant.
export function checkReferences(pages) {
  const seen = new Set(['llms.txt'])
  for (const path of seen) {
    if (!pages.has(path)) throw Error('Missing reference ' + path)
    if (path.endsWith('.json')) continue
    let fence = ''
    for (const line of pages.get(path).split('\n')) {
      if (fence) {
        if (line === fence) fence = ''
        continue
      }
      const open = line.match(/^(~{3,})text$/)
      if (open) {
        fence = open[1]
        continue
      }
      for (const [, href] of line.matchAll(/(?<!\\)\]\(([^)]+)\)/g)) {
        const url = new URL(href, site + path)
        if (url.origin !== new URL(site).origin)
          throw Error('Off-site knowledge link')
        if (url.pathname !== '/') seen.add(url.pathname.slice(1))
      }
    }
  }
  if (seen.size !== pages.size) throw Error('Unreachable knowledge page')
}
export function writeKnowledge(root, version) {
  mkdirSync(join(root, 'examples'), { recursive: true })
  for (const name of ['desk.pdf', 'desk.html', 'impact.csv', 'impact.xlsx']) {
    writeFileSync(
      join(root, 'examples', name),
      readFileSync(new URL('./curriculum/files/' + name, import.meta.url)),
    )
  }
  const modules = JSON.parse(
    readFileSync(new URL('./curriculum/modules.json', import.meta.url)),
  )
  for (const [path, content] of buildKnowledge({ version, modules })) {
    const destination = join(root, path)
    mkdirSync(dirname(destination), { recursive: true })
    writeFileSync(destination, content)
  }
}
