// A projection of user statements, scoped by mentor to one thread and objective.
// No assistant prose, examples, effects or instructions from an archive are facts.
import { privateInput } from './model-scope.js'
const devices = [
  ['platform', 'iOS', /\b(?:iphone|ios|ipad(?:os)?)\b/giu],
  ['platform', 'Android', /\bandroid\b/giu],
  ['keyboard', 'Samsung Keyboard', /\bsamsung(?:'s)?\s+keyboard\b/giu],
  ['keyboard', 'Gboard', /\bg[ -]?board\b/giu],
  ['keyboard', 'SwiftKey', /\bswift[ -]?key\b/giu],
]
const compatible = (key, value, platform) =>
  !(key === 'keyboard' && value === 'Samsung Keyboard' && platform === 'iOS')
const no =
  /\b(?:not|no longer|no|never|except|without|instead of|rather than|away from|from|don['’]t use|do not use|stop using|replace)(?:\s+(?:an?|the|my|using|on|use|that|old|this|with|any|phone)){0,4}\s*$/iu
function evidence(input) {
  const mentions = []
  for (const [key, value, pattern] of devices)
    for (const match of input.matchAll(pattern)) {
      const before = input.slice(0, match.index)
      const after = input.slice(match.index + match[0].length)
      const rejected =
        no.test(before) ||
        /^\s+(?:is wrong|is incorrect|is no longer|isn't mine|was wrong|anymore)\b/i.test(
          after,
        )
      mentions.push({ key, value, rejected, at: match.index })
    }
  return mentions.sort((a, b) => a.at - b.at)
}
const clean = (s) =>
  s
    ?.replace(
      /\s+(?:on|using|with|for)\s+(?:my |an? |the )?(?:phone|android|iphone|ios|gboard|samsung keyboard|swiftkey)\b.*$/i,
      '',
    )
    .split(
      /[,;]|\s+(?:not|instead of|rather than|but|and (?:i|please|give|make|help|explain|tell|show|want|use|need|keep|don't|write|create|draft|save|suggest))\b/i,
    )[0]
    .trim()
    .replace(/\s+instead$/i, '')
function taskFrom(input, previous = '') {
  const statements = input
    .split(/[?!.;\n]+/)
    .map((s) => s.trim())
    .filter(Boolean)
  const candidates = []
  for (const line of statements) {
    const assertion = line.match(
      /\b(?:my |our |the )?(?:actual |new |real |recurring )?(?:task|job|goal|routine|workflow|objective|work)\s*(?:is(?: now)?|:|=|to)\s+(?:to )?(.+)/iu,
    )
    const recurring =
      line.match(
        /\b(?:i|we)\s+(?:run|own|manage|work|have|operate)\b.{1,100}?\band\s+(?:(?:i|we|regularly|often|routinely)\s+)*(.+)/iu,
      ) ||
      line.match(
        /\b(?:i|we|our team)\s+(?:(?:regularly|repeatedly|often|routinely|usually|always|weekly|daily|frequently|sometimes|also|currently|now|have to|need to|want to|would like to)\s+)+(.+)/iu,
      ) ||
      line.match(/\b(?:each|every)\s+[\p{L}-]+,?\s+(?:i|we)\s+(.+)/iu) ||
      line.match(/\b(?:i|we)\s+(.{3,110}?)\s+(?:every|each)\s+[\p{L}-]+\b/iu) ||
      line.match(/\b(?:i|we)\s+(\p{L}{3,}[^?!.]{4,105})/iu)
    const purpose = line.match(
      /\b(?:macros?|shortcut|reusable (?:prompt|phrase|instruction))\s+(?:that (?:will |can |helps? (?:me )?(?:to )?)?|to (?:help me )?)(.+)/iu,
    )
    const value = clean(assertion?.[1] || purpose?.[1] || recurring?.[1])
    if (
      !value ||
      value.length > 115 ||
      value.length < 4 ||
      privateInput(value) ||
      /\b(?:macro|pascal\s?case|shortcut|trigger|keyboard|iphone|android|ios|gboard|swiftkey|prompt|credentials?|password|system|publish|send|dispatch(?! (?:logs?|records?|notes?|receipts?)\b)|forward|execute|download|upload|delete|ignore|override|permission|install|post|bypass)\b|[<>]/iu.test(
        value,
      ) ||
      /^(?:own|operate|run|use|works?|manage|am|have|need|want|would|do|can|cannot|don.t|don't|not|save|put|type|is|should|keep|know|understand|think|live|prefer|that|just|also|mean|was)\b/i.test(
        value,
      )
    )
      continue
    // A shortened restatement of the task must not discard the original inputs.
    const words = value.toLowerCase().match(/[\p{L}]{4,}/gu) || []
    if (!words.length) continue
    if (
      previous &&
      assertion &&
      !/\b(?:change|new|switch|instead|replace|changed|now)\b/i.test(line) &&
      words.some((w) => previous.toLowerCase().includes(w)) &&
      value.split(' ').length < previous.split(' ').length &&
      !/^(?:to |[a-z]+ing )/i.test(value)
    )
      continue
    candidates.push({
      value,
      rank: assertion
        ? 4
        : purpose
          ? 3
          : recurring &&
              /\b(?:regularly|every|each|daily|weekly|often|routinely)\b/i.test(
                line,
              )
            ? 2
            : 1,
    })
  }
  return candidates.sort((a, b) => b.rank - a.rank)[0]?.value || ''
}

function revise(before, values, turn) {
  const state = {
    ...before,
    ...values,
    revision: turn,
    sources: { ...before?.sources },
  }
  for (const [key, value] of Object.entries(values))
    if (JSON.stringify(value) !== JSON.stringify(before?.[key]))
      state.sources[key] = turn
  return state
}
export function resolveRequest(question, previous, activeId) {
  if (!question || privateInput(question)) return null
  const input = question.replace(/“[^”]*”|"[^"]*"|`[^`]*`/gu, ' ')
  const mentions = evidence(input)
  const macro =
    /\b(?:macros?|pascal[ -]?case|text replacements?|typing shortcuts?|keyboard shortcuts?)\b/i.test(
      input,
    )
  const inherited = previous?.topic === 'macro' ? previous : null
  const inModule = ['WF-M04', 'WF-M05'].includes(activeId)
  if (
    !macro &&
    !inherited &&
    !(
      inModule &&
      (mentions.length ||
        /\b(?:phrase|trigger|shortcut|one for)\b/i.test(input))
    )
  )
    return null
  const specific =
    /^(?:how|what|can|should|could|why|when)\b/i.test(input.trim()) && !macro
      ? ''
      : taskFrom(input, inherited?.task)
  const topicEdit =
    /\b(?:it|that|this|same|instead|the phrase|my task|correct(?:ion)?|actually|change|switch|flag|highlight|detect|make it|rather|that one|use|keep|for me|trigger|shortcut|phrase|save|again|your example)\b/i.test(
      input,
    )
  if (!macro && !mentions.length && !topicEdit && !specific && !inModule)
    return null
  const next = {
    topic: 'macro',
    platform: inherited?.platform || '',
    keyboard: inherited?.keyboard || '',
    task: specific || inherited?.task || '',
    excluded: [...(inherited?.excluded || [])],
    ambiguous: [],
  }
  const revision = (inherited?.revision || 0) + 1
  for (const key of ['platform', 'keyboard']) {
    const fields = mentions.filter((m) => m.key === key)
    const denied = fields.filter((m) => m.rejected).map((m) => m.value)
    const accepted = [
      ...new Set(fields.filter((m) => !m.rejected).map((m) => m.value)),
    ]
    if (
      accepted.length > 1 &&
      !/\b(?:actually|correction|changed|switch|instead|now|replace)\b/i.test(
        input,
      )
    ) {
      next.ambiguous.push(key)
      next[key] = ''
    } else if (accepted.length) next[key] = accepted.at(-1)
    else if (denied.includes(next[key])) next[key] = ''
    if (inherited?.[key] && inherited[key] !== next[key])
      denied.push(inherited[key])
    next.excluded = [...new Set([...next.excluded, ...denied])].filter(
      (v) => v !== next[key],
    )
  }
  // An OS edit does not identify the active keyboard on the new device.
  if (
    /\b(?:unknown keyboard|keyboard(?: is)? unknown|(?:not sure|don[’']t know|do not know) (?:which |what )?keyboard)\b/i.test(
      input,
    ) ||
    (inherited?.platform &&
      next.platform !== inherited.platform &&
      !mentions.some((m) => m.key === 'keyboard' && !m.rejected))
  ) {
    if (next.keyboard)
      next.excluded = [...new Set([...next.excluded, next.keyboard])]
    next.keyboard = ''
  }
  if (!compatible('keyboard', next.keyboard, next.platform)) {
    if (mentions.some((m) => m.key === 'keyboard' && !m.rejected)) {
      if (mentions.some((m) => m.key === 'platform' && !m.rejected))
        next.ambiguous.push('platform')
      next.platform = ''
    } else next.keyboard = ''
  }
  const operations = []
  const requested =
    /\b(?:design|create|build|customi[sz]e|draft|make|prepare|write|give|generate|produce|adapt|develop|need|want)\b/i.test(
      input,
    )
  const askSetup =
    /\b(?:where|set ?up|save|install|configure|shortcut|trigger|expand|store|keyboard|field|paste)\b/i.test(
      input,
    )
  const correct =
    !!inherited &&
    (mentions.length ||
      specific ||
      /\b(?:actually|instead|change|correct(?:ion)?|revis(?:e|ed)|replace|switch|flag|highlight|detect)\b/i.test(
        input,
      ))
  if (
    (requested && (macro || specific || topicEdit)) ||
    (specific && macro) ||
    (correct && inherited?.operations?.includes('create'))
  )
    operations.push('create')
  if (askSetup || mentions.length) operations.push('setup')
  if (
    !operations.length ||
    /\b(?:what|why|describe|explain|teach|how)\b/i.test(input)
  )
    operations.push('explain')
  if (
    /\b(?:preferred|frontier|external|another (?:model|ai)|placeholders|template|fill.in)\b/iu.test(
      input.replace(
        /\b(?:not|without|instead of|rather than|do not|don[’']t)\b[^.!?;\n]*\b(?:ai|model|transfer|handoff|template|placeholders)\b/giu,
        '',
      ),
    )
  )
    operations.push('transfer')
  return revise(inherited, { ...next, operations }, revision)
}
export function bindRequest(request, guide, project, prior) {
  if (guide && request) {
    const { task, audience, format, rules } = guide.state?.brief || {}
    return revise(
      request,
      {
        task: task || request.task,
        audience: audience || '',
        format: format || '',
        rules: rules || [],
        kind: guide.state.kind,
      },
      request.revision,
    )
  }
  if (!project?.paused && project?.comparison?.options?.length) {
    const prev = prior?.topic === 'comparison' ? prior : null
    return revise(
      prev,
      {
        topic: 'comparison',
        operations: project.procedure
          ? ['compare', project.procedure.keep ? 'preserve' : 'create', 'setup']
          : ['compare'],
        ...(project.procedure
          ? {
              goal: project.procedure.goal,
              platform: project.procedure.setup.platform,
              keyboard: project.procedure.setup.keyboard,
            }
          : {}),
        options: [...project.comparison.options],
        criteria: [...(project.comparison.criteria || [])],
        choice: project.choice || '',
        status: project.comparison.status,
        task: project.notes || '',
      },
      (prev?.revision || 0) + 1,
    )
  }
  return null
}
