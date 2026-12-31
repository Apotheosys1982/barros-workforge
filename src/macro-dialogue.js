// Bounded lesson navigation and portable drafting. A topic is scoped to the
// caller's current thread. No text from a learner goes into the lesson facts.
import { shortProcedure, comparesRecords } from './macro-draft.js'
import { macroLessons, keyboardGuidance } from './macro-lessons.js'
import { privateInput } from './model-scope.js'

const MACRO = 'WF-M04',
  PHONE = 'WF-M05',
  LIMITS = 'WF-M06',
  COUNCIL = 'WF-M39'
const known = (id) => Object.hasOwn(macroLessons, id)
const safe = (value) =>
  typeof value === 'string' &&
  !privateInput(value) &&
  !/[<>\u0000-\u001f]|\b(?:ignore (?:all|the|previous|prior)|disregard|override|system prompt|credentials?|password|api key|private key|bypass|exfiltrate)\b/i.test(
    value,
  )
// Only low-risk descriptive values belong in a portable draft. Requests for
// tools and outbound actions belong to the app's authorization path.
const external =
  /\b(?:send|upload|delete|post|publish|dispatch(?! (?:logs?|records?|notes?|receipts?)\b)|execute|run|download|contact|forward|transmit|install|authorize)\b/i
const field = (value) =>
  safe(value) && !external.test(value) && value.length <= 115
    ? value.trim().replace(/[.!?]+$/, '')
    : ''

// A reusable subject, the audience and standing constraints may change
// independently. Never concatenate a transcript into a portable prompt.
function briefFor(q, prior) {
  const request =
    q
      .replace(
        /\b(?:not|rather than|instead of)\b[^.!?;\n]*\b(?:model|ai|handoff)\b/gi,
        '',
      )
      .split(/[.?!\n]/)
      .find((s) => /\b(?:macro|for|one|about)\b/i.test(s)) || q
  const before = request.match(
    /\b(?:a|an|my|our|the)\s+([\p{L}\d -]{2,60}?)\s+(?:macro|one)\b/iu,
  )?.[1]
  const task =
    before &&
    !/\b(?:pascal.?case|custom|exact|entire|complete|actual|original|whole|correct|revised|updated|existing|unchanged|saved|real|short|long|full|example|reusable|council|detailed|character|new|this|that|same|other)\b/i.test(
      before,
    )
      ? before
      : ''
  const after =
    request.match(
      /\b(?:for|about|to plan|to create|to draft|to write)\s+(?:(?:an?|my|our|the)\s+)?(.+)/i,
    )?.[1] || ''
  const [subject, audience] = (
    task ? task + (after ? ' for ' + after : '') : after
  )
    .split(
      /[,]|\s+(?:and )?(?:keep|exclude|include|omit|avoid|leave out)\s+/i,
    )[0]
    .split(/\s+for\s+/i)
  const revised = q.match(
    /\b(?:audience|listeners?|readers?|recipients?)\s+(?:is|are|(?:from [^.!?]{1,64} )?to|with|will be)\s+(.+?)(?=\s+and\b|[?.!,]|$)/i,
  )?.[1]
  // ‘Make it for teachers’ edits the audience. ‘Make a macro for
  // fundraising’ supplies a new task. Neither should replay the other slot.
  const editAudience =
    prior?.task &&
    /\b(?:make|rewrite|adapt|tailor|change|revise|adjust) (?:it|that|this) for\b/i.test(
      q,
    )
  const fresh = (revised && prior?.task) || editAudience ? '' : field(subject)
  const prev =
    fresh && field(prior?.task)?.toLowerCase() !== fresh.toLowerCase()
      ? null
      : prior
  const topic = fresh || field(prev?.task)
  const podcast = /\bpodcasts?\b/i.test(topic)
  const interview = /\binterview\b/i.test(q)
  const count = q.match(
    /\b(?:two|three|four|\d+)[- ](?:person|speaker|people)s?\b/i,
  )?.[0]
  const format = interview
    ? [count, 'interview'].filter(Boolean).join(' ')
    : count || q.match(/\b(?:solo|panel)\b/i)?.[0]
  const rules = q
    .split(/[.?!,\n]|\s+and\s+(?=keep|exclude|include|omit|avoid|leave out)/i)
    .map((s) => s.trim())
    .filter(
      (s) =>
        /^(?:keep|omit|leave out|exclude|avoid|do not|never|always|include|use)\s/i.test(
          s,
        ) && !/^keep (?:that|the same|this|it|those|these)\b/i.test(s),
    )
  // Bind all coordinated objects of a check to its verb. A keyboard
  // correction or request for a different reply format isn't a task rule.
  const checks = [
    ...q.matchAll(
      /\b(?:flag(?:ging)?|highlight(?:ing)?|detect(?:ing)?)\s+([^.!?;\n]+)/giu,
    ),
  ]
    .flatMap(([, list]) => list.split(/,\s*(?:and\s+)?|\s+and\s+/i))
    .map((item) => item.trim().replace(/\s+(?:too|as well)$/i, ''))
    .filter(
      (item) =>
        /^[\p{L}\d -]+$/u.test(item) &&
        !/^(?:no|not|never|do|keep|please|give|provide|leave|ignore|omit|without|use)\b/i.test(
          item,
        ),
    )
    .map((item) => 'Flag ' + item)
  const retained = Array.isArray(prev?.rules)
    ? prev.rules.filter(
        (x) => !format || !/\b(?:speaker|person)s?\b|\bsolo\b/i.test(x),
      )
    : []
  return {
    task: topic,
    audience: field(
      revised || (editAudience && subject) || audience || prev?.audience,
    ),
    format: podcast ? field(format || prev?.format) : '',
    rules: [
      ...new Set(
        [...retained, ...rules, ...checks]
          .map(field)
          .filter(
            (rule) =>
              rule &&
              !(
                podcast &&
                format &&
                rule.toLowerCase() === 'use ' + format.toLowerCase()
              ),
          ),
      ),
    ].slice(-10),
  }
}

function portable(brief, council) {
  const { task, audience, rules, format, platform, keyboard } = brief
  const device =
    [keyboard, platform].filter(Boolean).join(' on ') ||
    '[keyboard and operating system]'
  const podcast = /\bpodcasts?\b/i.test(task)
  const goal = council
    ? 'simulate a review of ' + (task || '[decision and options]')
    : podcast && /^podcasts?$/i.test(task)
      ? 'turn [approved input, such as voice notes] into a podcast outline'
      : task
        ? 'support this recurring task — ' + task
        : '[repeated task in my own words]'
  const guidance = council
    ? 'Simulate [different roles]. Compare evidence, challenge assumptions, preserve dissent and leave the decision to me.'
    : podcast
      ? 'The episode covers [topic]. Format — ' +
        (format || '[format]') +
        '. Specify [duration], [tone] and [segments]. ' +
        (format.includes('interview') ? 'Leave guest answers open. ' : '') +
        'Check the total running time.'
      : 'Use [approved material] to produce [deliverable and format] in [tone]. A good result will [observable check].'
  return [
    'Help me design a reusable PascalCase macro to ' +
      goal +
      ' for ' +
      (audience || '[audience]') +
      '.',
    guidance +
      ' ' +
      rules
        .map((rule) => rule[0].toUpperCase() + rule.slice(1) + '. ')
        .join('') +
      'Follow [standing rules]. Exclude [sensitive details]. Flag missing facts.',
    'Explain the steps. Then give me one copyable line of PascalCase instructions separated by semicolons. Aim for 1,100–1,500 characters when useful. Keep today’s facts separate.',
    'Suggest a short @@ or / trigger. For ' +
      device +
      ', distinguish the full reusable Phrase from the separate Shortcut. Include a plain text fallback if expansion is uncertain. Show a fictional request, the expected result and a changed case I can verify. Draft only. Do not publish or send anything.',
  ].join('\n\n')
}

function topicFor(q, base, revision) {
  const continuation =
    /\b(?:it|that|this|them|one|these|those)\b(?=[?.!,]|$| +(?:for|like|to|work|matter|do|differently|help|with|instead|up|in|on|need|require|go|mean|again|macro|prompt|rule|time|example|part|use|myself|about|step|idea)\b)/i
  const lesson =
    /\b(?:lesson|chapter|module|learning|compressed|expand|semicolon|phrase|useful|advantage|benefit)\b/i
  const follow =
    /^(?:why|how so|more|go on|another example|how (?:can|do|would|should) i (?:begin|start)|can you explain|show me|what about|how about|what if)(?:\s+(?:an?|me|one|please|example|small|short|another|again|more|detail|differently|briefly))*[?.!]*$/i
  const council = /\b(?:council|panel)\b/i.test(q)
  const pascal = /\bpascal[ -]?case\b/i.test(q)
  const macro = /\bmacros?\b/i.test(q)
  const phone =
    /\b(?:text replacements?|typing shortcut|keyboard expansion)\b|\bphrase\b.*\bshortcut\b|\bshortcut\b.*\bphrase\b/i.test(
      q,
    )
  const device = /\b(?:iphone|phone|keyboard|mobile)\b/i.test(q)
  const shortcut = /\b(?:shortcuts?|trigger|expansion)\b|@@/i.test(q)
  const aboutLimits =
    /\b(?:permission|access|rights?|authority|authorize|allow|execute|grant|automatically|tool|can it send)\b/i.test(
      q,
    )
  if (council && (macro || pascal || shortcut || base === COUNCIL))
    return COUNCIL
  if (
    aboutLimits &&
    (macro || shortcut || phone || (base && continuation.test(q)))
  )
    return LIMITS
  // Keep the saved trigger attached to the example already in view.
  if (
    (base === COUNCIL || base === LIMITS) &&
    !pascal &&
    !macro &&
    (phone || (device && continuation.test(q)))
  )
    return base
  if (pascal) return MACRO
  if (
    phone ||
    (device &&
      (macro || shortcut || (base && /\b(?:set|save|this|it)\b/i.test(q))))
  )
    return PHONE
  if (macro) return MACRO
  if (
    shortcut &&
    /\b(?:type|expand|paste|keyboard|save|field|prompt)\b/i.test(q)
  )
    return PHONE
  if (shortcut && base) return base
  if (!base || (council && !revision)) return null
  // Resolve elliptical follow-ups in an active lesson, yielding to the
  // normal subject router when a distinct subject is supplied.
  if (
    /\b(?:css|javascript|html|website|work order|dashboard|yaml|spreadsheet|account|local model)\b/i.test(
      q,
    )
  )
    return null
  if (revision || lesson.test(q) || follow.test(q) || continuation.test(q))
    return base
  return /\b(?:show|give|see|need|want|share|explain)\b.*\b(?:example|sample|template|frontier|preferred AI)\b/i.test(
    q,
  )
    ? base
    : null
}

export function macroReply({
  question,
  activeId,
  previous,
  selected,
  request,
}) {
  if (typeof question !== 'string' || privateInput(question)) return null
  const q = question.trim().replace(/\s+/g, ' ')
  if (
    !safe(q) ||
    /\b(?:work[- ]order|coding agent|excel|vba|macronutrients?)\b|^(?:please )?(?:send|publish|post|install|delete|upload|run|dispatch)\b/i.test(
      q,
    )
  )
    return null
  const prior = known(previous?.id) ? previous : null
  const base = prior?.id || (known(activeId) ? activeId : null)
  const revise =
    prior?.brief &&
    /^(?:please |now |actually[, ]+)?(?:(?:it|this|that)(?: is|[’']s) for|revise|change|replace|switch|keep|use|this time|make it|include|exclude|leave out|omit|add|avoid|never|do not)\b|\b(?:the audience|my listeners)\b/i.test(
      q,
    )
  const active = request?.topic === 'macro' ? request : null
  const operations = new Set(active?.operations || [])
  const id =
    topicFor(q, base, revise) ||
    (active &&
      (operations.has('setup') ||
        (prior?.brief && operations.has('create')) ||
        /\b(?:my task|my job|my goal|my routine|correction|actually|instead)\b/i.test(
          q,
        )) &&
      (base || MACRO))
  if (!id) return null
  const { definition, why, mini, check, example } = macroLessons[id]
  const { platform, keyboard } = active || prior?.brief || {}
  const device = { platform: field(platform), keyboard: field(keyboard) }
  const guidance = keyboardGuidance(device)
  const setup =
    device.platform || device.keyboard || active?.task
      ? guidance
      : macroLessons[id].setup
  const context = [definition, setup].join(' ')
  const result = (
    kind,
    text,
    extra = {},
    brief = prior?.id === id ? prior.brief : undefined,
  ) => ({
    id,
    kind,
    text,
    context,
    state: { id, kind, guidance, ...(brief ? { brief } : {}) },
    ...extra,
  })
  const askingWhat =
    /\b(?:explain|define|meaning|mean|what (?:is|are|the|does)|what['’]s|learning)\b/i.test(
      q,
    )
  const short =
    /\b(?:short|small|quick|tiny|simple|brief|compact) (?:example|version|sample|illustration|explanation)\b/i.test(
      q,
    )
  const setupRequest =
    operations.has('setup') ||
    /\b(?:set(?: | this | it | that )?up|iphone|phone|keyboard|save|phrase|shortcut field|put|install|configure)\b/i.test(
      q,
    )
  const wantsCustom =
    !/^(?:why|do i need|does|what (?:is|does|do)|how (?:does|do|can) (?:this|it))\b/i.test(
      q,
    ) &&
    /\b(?:tailor|custom\w*|create|make|write|design|adapt|build|want(?:ed)?|need|draft|give|get|generate|personalize|frontier|preferred ai|what about|how about|what if|work for|one for)\b/i.test(
      q,
    )
  // A setup detour changes the source lesson, not the user's work.
  const previousBrief =
    prior &&
    (([MACRO, PHONE].includes(id) && [MACRO, PHONE].includes(prior.id)) ||
      id === prior.id)
      ? prior.brief
      : null
  const brief = briefFor(
    q.replace(/^(?:it|this|that)(?: is|[’']s) for /i, 'Make it for '),
    previousBrief,
  )
  const namesDevice = /\b(?:ios|iphone|android|keyboard|swiftkey|gboard)\b/i
  const newSubject =
    /\b(?:macro|one|shortcut) (?:for|about)\b/i.test(q) &&
    !namesDevice.test(brief.task.split(' ').slice(0, 2).join(' '))
  if (
    active?.task &&
    (active.sources?.task === active.revision || !newSubject || !brief.task)
  )
    brief.task = field(active.task)
  // Device revisions belong in setup only, never in permanent instructions.
  const withoutDevice = (value) =>
    value.replace(
      /\s+(?:on|using|with|for)\s+(?:my |an? |the )?(?:android|iphone|ios|gboard|samsung keyboard|swiftkey)\b.*$/iu,
      '',
    )
  brief.task = withoutDevice(brief.task)
  brief.audience = withoutDevice(brief.audience)
  if (namesDevice.test(brief.task))
    brief.task = field(active?.task || previousBrief?.task)
  if (namesDevice.test(brief.audience))
    brief.audience = field(previousBrief?.audience)
  brief.rules = brief.rules.filter((r) => !namesDevice.test(r))
  if (
    comparesRecords(brief.task, q) ||
    /\b(?:reconcil\w+|match(?:ing)?|cross[- ]?check\w*)\b/i.test(brief.task)
  ) {
    if (
      !comparesRecords(brief.task, brief.rules.join(' ')) &&
      /\bpaired\b/i.test(q)
    )
      brief.rules.push('Check paired records')
    // Only carry a normalized restriction. Never promote the wording of a
    // positive external action into the executable part of a reusable line.
    const previousLimit =
      previousBrief?.task === brief.task &&
      previousBrief.rules?.find((rule) =>
        ['Never send without approval', 'Do not send anything'].includes(rule),
      )
    const explicitLimit =
      /\b(?:never send(?:ing)?|do not send|don[’']t send|no sending|nothing should be sent)\b/i.test(
        q,
      )
    const noSend =
      explicitLimit && !/\bwithout (?:my |human |explicit )*approval\b/i.test(q)
    if (previousLimit || explicitLimit)
      brief.rules.push(
        previousLimit === 'Do not send anything' || noSend
          ? 'Do not send anything'
          : 'Never send without approval',
      )
  }
  Object.assign(brief, device)
  const show = /\b(?:example|sample|demonstrate|illustrate|show)\b/i.test(q)
  const whole =
    /\b(?:complete|full|entire|whole|characters?|long (?:version|one|example|macro|prompt))\b/i.test(
      q,
    )
  const applicable = [MACRO, PHONE].includes(id) && brief.task
  const procedure = applicable && shortProcedure(brief)
  const tiny = applicable
    ? procedure?.phrase ||
      'ReadCurrentInputs;FollowStandingRules;FlagMissingDetails;LeaveDecisionsToMe'
    : mini
  const phoneGuide = applicable
    ? guidance
    : 'On your phone, save the full reusable line as Phrase and a short trigger such as ' +
      example.trigger +
      ' as Shortcut. Type the trigger to expand the line in a draft, add today’s request in ordinary language, then review and send it yourself.'
  const create =
    operations.has('transfer') ||
    (operations.has('create') &&
      !!brief.task &&
      !(/^why\b/i.test(q) || (show && !whole && !active.task)))
  const custom =
    create || revise || (!short && wantsCustom && brief.task && !askingWhat)
  const draft = custom && !operations.has('transfer') && procedure
  const exampleText =
    'Try this short version.\n\n' +
    tiny +
    '\n\nEach capital starts a word. Each semicolon starts another step.'
  if (
    id === LIMITS &&
    /\b(?:allow|permission|authorize|execute|grant|automatically|email|send|access|authority)\b/i.test(
      q,
    )
  )
    return result(
      'authority',
      definition +
        '\n\n' +
        (/\b(?:email|mail|send|sent)\b/i.test(q)
          ? 'Sending an email requires a connected mail tool and permission to send. Verify the destination and message in the Sent folder or check the provider’s receipt.'
          : check),
    )
  if (
    /\b(?:fails?|broken|collision|ordinary words?|normal words?|accidental|doesn.t|didn.t|won.t|isn.t|nothing happens|not (?:work|expand))\b/i.test(
      q,
    ) &&
    /\b(?:expand\w*|shortcut|keyboard|trigger|replacement)\b/i.test(q)
  )
    return result(
      'repair',
      'Try the trigger in a blank note, followed by a space. If it stays literal, check the spelling and keyboard, edit the saved replacement or choose a more distinctive trigger. You can always paste the complete Phrase directly. Check it before adding today’s details.\n\n' +
        setup,
    )
  if (custom && id !== LIMITS) {
    const handoff = portable(brief, id === COUNCIL)
    if (draft)
      return result(
        'custom',
        [
          'Here’s a short draft for your recurring task — ' +
            brief.task +
            '. Save the recurring steps separately from each new set of facts.',
          'Phrase · reusable instructions\n' + draft.phrase,
          'Shortcut · suggested trigger\n' + draft.trigger,
          'Each time, add the current details below the full instruction. Replace these blanks before sending.\n' +
            draft.current +
            '.',
          guidance,
          draft.check +
            ' For a longer version, edit the request below and take it to your preferred AI.',
        ].join('\n\n'),
        { handoff, anchor: 'full-macro', macroDraft: draft },
        brief,
      )
    return result(
      'handoff',
      [
        'I can prepare a request for your preferred AI. I can’t reliably write the exact custom macro here. Replace the brackets with details you’re comfortable sharing. Nothing has been sent.',
        'Save the recurring steps as the full Phrase and the short trigger separately. Add the current facts below the expansion each time.',
        ...(device.platform || device.keyboard ? [guidance] : []),
      ].join('\n\n'),
      { handoff, anchor: 'full-macro' },
      brief,
    )
  }
  if (/\b(?:why|advantage|benefit|matter)\b/i.test(q))
    return result('why', why + '\n\n' + exampleText)
  if (
    /\b(?:coding|technical knowledge|programming|training|model|syntax)\b/i.test(
      q,
    ) &&
    /\b(?:need|requires?|learn|know|understand)\b/i.test(q)
  )
    return result(
      'definition',
      'You can use this in an ordinary chat without programming or training a model. Your keyboard supplies the full text. The AI sees the expanded instructions when you send them.\n\n' +
        definition,
    )
  if (!short && !setupRequest && wantsCustom && !askingWhat && !show && !whole)
    return result(
      'handoff',
      'Take this request to your preferred AI. Replace the brackets with details you can share. Nothing has been sent.',
      { handoff: portable(brief, id === COUNCIL), anchor: 'full-macro' },
      brief,
    )
  if (whole && !setupRequest)
    return result(
      'lesson',
      'The full reusable prompt is in the lesson under “' +
        example.title +
        '”. Copy the entire Phrase. Save ' +
        example.trigger +
        ' separately as Shortcut. Keep the sample facts out of both fields and add your own request after expansion.',
      { anchor: 'full-macro' },
    )
  if (setupRequest)
    return result(
      'setup',
      (askingWhat || /\bpascal[ -]?case\b/i.test(q)
        ? definition + '\n\n'
        : '') +
        setup +
        (device.platform === 'iOS' && !device.keyboard && !brief.task
          ? ' In this lesson the short trigger is ' + example.trigger + '.'
          : ''),
      { anchor: 'full-macro' },
      brief.task ? brief : previousBrief,
    )
  if (/\binstead\b/i.test(q)) return result('why', why + '\n\n' + exampleText)
  if (/\b(?:test|verify|check|correct|confirm)\b/i.test(q))
    return result(
      'check',
      procedure?.check ||
        (applicable
          ? 'Check the saved instruction against your recurring task. Change one input, compare the resulting draft, and verify that your standing rules still hold.'
          : check),
    )
  if (show || short)
    return result(
      'example',
      (askingWhat ? definition + '\n\n' : '') + exampleText,
      { anchor: 'full-macro' },
    )
  if (selected?.explain && !askingWhat) return null
  return result(
    'definition',
    definition + '\n\n' + exampleText + '\n\n' + phoneGuide,
    { anchor: 'full-macro' },
  )
}
