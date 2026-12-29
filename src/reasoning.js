// Decisions drawn from the selected article. Always distinguish facts reported
// by a question from observations made by an operator outside this guide.
const durations =
  /\b(\d+(?:\.\d+)?)\s*(hours?|hrs?|minutes?|mins?|seconds?|secs?|ms)\b/gi
const scale = (unit) =>
  unit === 'ms'
    ? 0.001
    : unit.startsWith('h')
      ? 3600
      : unit.startsWith('m')
        ? 60
        : 1
const display = (n) => String(Math.round(n * 100) / 100)
function elapsed(input, prior) {
  const compare =
    'Record the observed change separately from cause. Easier inputs alone can lower an average. Repeat with the same files, difficulty, device, cache state, staff assistance and sample size. Record both software revisions and keep contrary runs. If the gain disappears under matched conditions, withdraw the causal claim.'
  if (/(?:^|[^\w.])[-−]\s*\d|\d,\d/.test(input))
    return (
      'Use nonnegative elapsed times and label each duration without thousands separators. ' +
      compare
    )
  let pairs = [...input.matchAll(durations)]
  if (
    pairs.length === 1 &&
    /(?:instead|change|correct|now|actually)/i.test(input)
  ) {
    const earlier = [...prior.matchAll(durations)]
    if (
      earlier.length === 2 &&
      scale(earlier[0][2].toLowerCase()) === scale(earlier[1][2].toLowerCase())
    ) {
      pairs = /\b(old|first|original|baseline)\b/i.test(input)
        ? [pairs[0], earlier[1]]
        : [earlier[0], pairs[0]]
    }
  }
  if (pairs.length === 1) {
    const values = [...input.matchAll(/\b(\d+(?:\.\d+)?)\b/g)]
    if (
      values.length === 2 &&
      /\b(to|new|old|formerly|original|before|after|instead|now|later|vs|versus|down|up|improved|dropped)\b/i.test(
        input,
      )
    )
      pairs = values.map(([v]) => [null, v, pairs[0][2]])
  }
  if (!pairs.length) {
    const m = input.match(
      /\b(?:from\s+)?(\d+(?:\.\d+)?)\s*(?:to|→|versus|vs\.?)\s*(\d+(?:\.\d+)?)\s*(hours?|hrs?|minutes?|mins?|seconds?|secs?|ms)\b/i,
    )
    if (m)
      pairs = [
        [null, m[1], m[3]],
        [null, m[2], m[3]],
      ]
  }
  if (pairs.length !== 2)
    return (
      (pairs.length
        ? 'Specify one baseline and one comparison duration in the same unit. '
        : 'No. A lower average alone does not establish why it changed. ') +
      compare
    )
  if (
    /\b(new|now|after|current)\b.*\b(old|previous|before|original|baseline)\b/i.test(
      input,
    ) &&
    !/(?:instead|change|correct|actually)/i.test(input)
  )
    pairs.reverse()
  const unit = scale(pairs[0][2].toLowerCase())
  const base = Number(pairs[0][1]),
    current = (Number(pairs[1][1]) * scale(pairs[1][2].toLowerCase())) / unit
  if (
    !Number.isFinite(current) ||
    !Number.isFinite(base) ||
    current > 1e9 ||
    base > 1e9
  )
    return 'Check the elapsed times and units before comparing. ' + compare
  const gap = Math.abs(base - current)
  const name = {
    0.001: 'millisecond',
    1: 'second',
    60: 'minute',
    3600: 'hour',
  }[unit]
  return (
    'Using ' +
    display(base) +
    ' as the baseline and ' +
    display(current) +
    ' as the later duration in ' +
    name +
    's, the observed time ' +
    (gap === 0
      ? 'was unchanged'
      : (base > current ? 'fell' : 'rose') +
        ' by ' +
        display(gap) +
        ' ' +
        name +
        (gap === 1 ? '' : 's')) +
    '. ' +
    (base === 0
      ? 'A percentage relative to zero is undefined. '
      : 'The relative change is ' +
        display(gap) +
        ' ÷ ' +
        display(base) +
        ' × 100 ≈ ' +
        display((gap / base) * 100) +
        '%. ') +
    compare
  )
}

function premise(q) {
  const explicit = q.match(
    /(?:says?|reads?|states?|said|original\s*[:=])\s*[“"]?([^.!?\n”"]{2,250})/i,
  )
  const quoted = q.match(/[“"]([^\n”"]{2,250})[”"]/)
  const original = (explicit || quoted)?.[1]?.trim()
  const rule =
    'Keep the original subject, quantity, date, uncertainty and condition. Quote both versions side by side and identify the changed words. “May open if staffed” becomes a false certainty if summarized as “opened”. Require a separate dated record before reporting an event as completed.'
  if (
    !original ||
    !/(?:\b(?:might|may|would|could|pending|unless|provided|if|possible|possibly|proposed|planned|expects?|depends?)\b)/i.test(
      original,
    )
  )
    return rule
  return (
    'Corrected summary · The source says “' +
    original +
    '”. This is conditional or uncertain. It does not establish that the event happened. ' +
    (/ship|deliver/i.test(original)
      ? 'For a shipment, check the actual dispatch record before claiming it shipped. '
      : '') +
    rule
  )
}

function council(q, id) {
  const finance = /\b(?:financ\w*|budget|cost|price)\b/i.test(q)
  const privacy =
    /privacy|consent|confidential|personal (?:data|information)/i.test(q)
  const access =
    /accessib|keyboard|usability|screen reader|without a mouse/i.test(q)
  const jobs = []
  if (finance)
    jobs.push(
      'Finance · Multiply expected volume by unit cost, add fixed costs and compare with the approved budget. Cite the quote and volume source. Hold if the total exceeds budget or the quote is missing.',
    )
  if (privacy)
    jobs.push(
      'Privacy · For each field, name its purpose and the authority to collect it. Try removing it. Hold any unnecessary or unauthorized collection.',
    )
  if (access)
    jobs.push(
      'Accessibility · Open the page and complete the intended task by keyboard. Record the focus order and result. Hold if a control cannot be reached or operated.',
    )
  if (!jobs.length)
    jobs.push(
      'Demand · Compare recorded requests with available capacity. Mark missing dates as unknown.',
    )
  if (jobs.length === 1)
    jobs.push(
      'Operations · Use the duty roster to check coverage at the busiest hour. Withhold support if an uncovered shift remains.',
    )
  return (
    (id === 'WF-M09'
      ? 'Different roles expose blind spots by testing different assumptions. One AI playing several roles is still one simulation with zero independent reviews. '
      : 'Give each reviewer a question, admissible source, observable test and reason to withhold support. ') +
    'Keep the original findings and any disagreement separate before combining them.\n' +
    jobs.join('\n')
  )
}

function deliberation(id, q, previous) {
  switch (id) {
    case 'B09-01': {
      if (
        !/consensus|majority|votes?|agree|matching|recommend|advis|review|dissent|launch|restore|missing test|overrule/i.test(
          q,
        )
      )
        return null
      const missing = /restore|recovery|backup/i.test(q)
        ? 'Recover the saved file in a clean session, compare its values to the original and preserve the result with the tested revision.'
        : /phone|mobile|device/i.test(q)
          ? 'Repeat the actual task on the required device and record its version and observed result.'
          : 'Pick the claim that would change the recommendation and check it against the original record or a fresh observation.'
      return (
        'A majority cannot establish correctness. Several reviewers may share one mistaken premise or the same incomplete evidence. Keep the recommendations and the strongest objection together. Hold release while any required check is missing. Ask a separate reviewer to reproduce it. ' +
        missing +
        ' Reconsider only when that evidence resolves the objection.'
      )
    }
    case 'WF-M08':
      if (
        /\b(?:might|may|could|unless|possibility|conditional|if|wording|summary|summar\w+|premise|paraphras\w+|claim|quote|overstat\w+)\b/i.test(
          q,
        )
      )
        return premise(q)
      break
    case 'WF-M09':
    case 'WF-M31':
      if (
        /role|cost|financ|privacy|perspective|council|reviewer|think like|analytical|job title|accessib|viewpoint|different hats/i.test(
          q,
        )
      )
        return council(q, id)
      break
    case 'WF-M10':
      if (
        /demo|trial|speed|savings|extrapolat|time|halved|efficien|improvement|productivity/i.test(
          q,
        )
      )
        return 'A single successful demonstration cannot establish a general improvement. Ask for a matched baseline, the same inputs and conditions, multiple runs and total staff time including corrections. Include difficult and missing cases. Try a case where the review takes longer than the original work. If the conclusion reverses, report the limited observation and withdraw the broader claim.'
      break
    case 'WF-M32':
      if (
        /joint|specialist|group|object|averag|conflict|trade.off|technica|works|prototype|usab|reception|find|disagree/i.test(
          q,
        )
      )
        return (
          'Preserve both findings. A technically working feature can still be unusable. Distinguish mandatory limits from preferences and keep the unresolved objection visible. Try a small reversible revision before expanding. ' +
          (/save|button/i.test(q)
            ? 'Label and reposition Save in a copy. Observe a staff member finding Save without hints, saving a changed value and reopening it.'
            : 'Have an intended user complete the disputed task without hints. Compare the observed outcome with each group’s conditions.') +
          ' Keep wider use on hold if either requirement still fails.'
        )
      break
    case 'WF-M33':
      if (/offline|web font|remote font|network/i.test(q))
        return 'Open a clean browser profile with an empty cache and block the network. Inspect attempted requests and complete a real task. Check the typeface and layout as well as the result. A cached font can hide a remote dependency. Request a local or system alternative and repeat under the same conditions.'
      if (/speed|test|technical|panel|timing|perform|fast|latency/i.test(q))
        return 'Startup timing measures only speed. Give separate reviewers the same build. Time a cold start, operate the controls by keyboard, compare a calculation with known input and recover a changed record after reopening. Report performance, accessibility, correctness and recovery separately. A fast wrong answer still fails the requirement.'
      break
    case 'WF-M34':
      if (
        /blind|expos|saw|preferred|already (?:knew|read)|shown|sighted/i.test(q)
      )
        return 'No. Prior exposure can anchor a reviewer to the preferred conclusion. Disclose what they saw and when. Keep that reply as an informed review. Give a different reviewer the same evidence and fixed criteria without prior opinions. Save their first response before discussion.'
      if (
        /opinion|discuss|individual|judgment|separate|anchoring|independen|collect/i.test(
          q,
        )
      )
        return 'Early opinions can anchor the group and shift its criteria. Freeze the evidence and decision rules, collect each original response separately, then discuss the disagreements. Preserve both initial judgments and later revisions with the evidence that prompted each change.'
      break
    case 'WF-M35':
      if (
        /caus|average|baseline|reduction|improv|faster|slower|elapsed|minute|second|hour|\d+\s*(?:min|sec|hr|ms)\b/i.test(
          q,
        )
      )
        return elapsed(q, previous)
      break
    case 'WF-M37':
      if (
        /verdict|recommendation|brief|reproduc|repair|fix|investigat|implement|scope|work order/i.test(
          q,
        )
      )
        return (
          'Translate the decision into permitted work, owner, source revision, expected output, exclusions and a stop rule. Keep execution and acceptance separate.\n\nCopy for a read-only investigation\nAct as the investigating engineer. ' +
          (/export/i.test(q)
            ? 'Reproduce the export defect in a disposable copy. '
            : 'Reproduce the reported issue in a disposable copy. ') +
          'Recover the approved revision and original input. Stop if either is missing. Return the exact steps, expected and observed outputs, failure evidence and unresolved questions to a separate reviewer. Do not repair, commit, publish or deploy. Any expansion requires a separate decision.'
        )
      break
    case 'WF-M39':
      if (
        /reus|templ|shortcut|approval|old|last|prior|repeat|stale|chang|keep/i.test(
          q,
        )
      )
        return 'Keep the template version, role duties, decision criteria, evidence requirements, dissent and return format. Remove any old approval or conclusion. Replace the current decision, source revision, case facts and open questions every time. Save a clean revision and try two different cases in fresh chats. A missing source should produce a hold even if the previous case was approved.'
      break
    case 'WF-M40':
      if (
        /neither|nobody|no one|none|never|without (?:opening|running)|didn.t|did not|haven.t/i.test(
          q,
        ) &&
        /download|observ|test|opened|ran|execut/i.test(q)
      )
        return 'Zero observed tests are established by replies alone. Separate assistants can offer opinions without using the file. Have a separate reviewer download the exact artifact, open it, exercise the promised behavior and return the version, steps, expected and observed results.'
      if (
        /one model|same model|single|one (?:assistant|ai)|simulat|voices?|perspectives?|opinions?|independent|role.play/i.test(
          q,
        )
      )
        return 'A single model simulating several roles supplies zero independent reviews. Different perspectives can reveal blind spots while sharing the same engine and assumptions. Separate reviewers need direct access to the original evidence and must form their own judgments before seeing peer replies. Record an observed test only when someone actually performs it.'
  }
  return null
}

function governance(id, q) {
  switch (id) {
    case 'WF-M13':
      if (
        /work order|build|repeat|reproduc|handoff|laptop|works only|package|archive|contractor|dependencies/i.test(
          q,
        )
      )
        return 'Specify the intended behavior, allowed scope, exact commit, archive and hashes, dependency lock, runtime versions, setup and run commands. Include one valid input with its expected output and one malformed input that must stop safely. Ask another person to rebuild without the original cache, preserve failures, reopen the delivered artifact and restore the previous version if the comparison fails. Opening an archive alone proves none of that.'
      break
    case 'WF-M16':
      if (
        /http|\b200\b|url|loads?|opens?|download|reopen|receipt|status|claim|completion/i.test(
          q,
        )
      )
        return (
          (/http|\b200\b|url|loads?|download|reopen/i.test(q)
            ? 'No. A page response establishes only that request. Run the actual export, download the file and reopen it in a clean session. Compare recovered rows with the expected data. '
            : '') +
          'A useful receipt names the responsible tester, task, exact build and input, action, expected result, observed result, failures and a retrievable artifact. Keep untested behavior separate. For example, a saved report that reopens empty is a failed recovery even when its download completed.'
        )
      break
    case 'WF-M17':
      if (
        /zero|\b0\b|blank|missing|empty|regression|remember|recur|reappear/i.test(
          q,
        )
      )
        return 'A regression test preserves a small example of the earlier failure and nearby controls. Record expectations first. For a nonnegative item count, 0 must remain zero, a blank must produce a missing-value error, 1 must remain one and −1 must be rejected. Reproduce the fault on the old revision. Run the same cases after repair and after saving and reopening. Check for an absent value explicitly so a valid zero survives.'
      break
    case 'WF-M18':
      if (
        /shar|import|package|substitut|stale|consumer|dependenc|reuse|application|library/i.test(
          q,
        )
      )
        return 'Trace the loaded owner revision and digest in both consumers through to the visible result. Check cached builds and stale results before assuming the same code ran. In isolated copies, supply a fresh input, change the shared return value and then disconnect it. A consumer that still returns the old answer may ignore that result or use a duplicate implementation. Restore the original and repeat. Withhold the shared-behavior claim until both change and recover as expected.'
      break
    case 'WF-M36':
      if (
        /save|reopen|reload|clos|screen ?shot|demonstrat|demo|deliver|persist|surviv/i.test(
          q,
        )
      )
        return 'A still image shows one moment. Recover the actual delivered revision and original requirement. Enter a distinctive new value, record the expected result and activate the real control. If it promises persistence, save, close the page completely, reopen the application and compare the recovered value with the new one. Capture the actual result, including any mismatch. A preview alone cannot establish recovery.'
      break
    case 'WF-M38':
      if (
        /second|another|different|elsewhere|recurr|still fail|again|other|close|same (?:bug|issue|failure)/i.test(
          q,
        )
      )
        return 'Keep the issue open when another case fails. Preserve both inputs, revisions and observed outcomes. Trace the shared mechanism before patching a single example. Test the original case, the second case and nearby variations on the repair. A separate reviewer should reproduce these results before a new closure decision. Keep the original record intact.'
  }
  return null
}
function infrastructure(id, q) {
  switch (id) {
    case 'B11-01':
      if (
        /private|restricted|public|staff|visibility|access|repository/i.test(q)
      )
        return 'No. Repository visibility and access to the hosted site are separate controls. A private source repository can produce a publicly readable page. Inspect the deployment access policy and confirm with an authorized signed-out test using synthetic content. Keep staff material off the site unless an approved restricted destination enforces access to both pages and files.'
      if (/hosting|server|laptop|local|pay|cloud/i.test(q))
        return 'You can run a self-contained dashboard from disk without paying for hosting. If it imports modules or fetches data, use a local HTTP server on your own computer. Hosting gives other people an address. Decide who may see the page before choosing a public or restricted destination.'
      break
    case 'B11-02':
      if (
        /gateway|access|sign(?:ed)? in|logged in|login|authoriz|permission|edit|save|revision|stale/i.test(
          q,
        )
      ) {
        const revisions = [
          ...q.matchAll(
            /\b(?:revision|version|rev|r|has|at|now|on|is)\s*[:#]?\s*(\d+)\b/gi,
          ),
        ].map((m) => m[1])
        const old = /revision|stale|outdat|older|version/i.test(q)
        return (
          (old
            ? 'Hold a stale write. ' +
              (revisions.length === 2 && revisions[0] !== revisions[1]
                ? 'The supplied revisions ' +
                  revisions.join(' and ') +
                  ' differ. '
                : '') +
              'Fetch the current service record, compare changes and have the editor review the difference before retrying. Keep the existing record unchanged during review. '
            : '') +
          'Signing in establishes identity only. A gateway must still check role, permitted operation, exact record scope and current revision. Deny a reader’s write even on the right version. An editor’s permission cannot bypass a version conflict.'
        )
      }
      break
    case 'B11-03':
      if (
        /model|inference|gpu|offline|online|cloud|memory|space|storage|download|weights|llm/i.test(
          q,
        )
      )
        return (
          (/cloud|online|fallback|switch|fails?|crash/i.test(q)
            ? 'There is no automatic fallback to an online model. '
            : '') +
          'Lessons, worked examples and supported assistant procedures work with the model off. Optional local generation requires explicit consent. Disk space is only for storage. Check free working memory, browser and engine support and the selected device profile separately. If startup fails, keep using the built-in guide. A download alone does not prove the model can run.'
        )
  }
  return null
}

const day = /\b(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/gi
function schedule(q, previous) {
  const days = q.match(day) || []
  if (
    !days.length &&
    /\b(?:hour|time)\b/i.test(q) &&
    /\b(?:now|still|update|revise|change|pending)\b/i.test(q)
  )
    days.push(...(previous.match(day) || []))
  if (
    !days.length ||
    !/(?:time|hour|starter|induction|meeting|orientation|session|appointment|reschedul|moved|draft)/i.test(
      q,
    )
  )
    return null
  const changed = q.match(
    /\b(?:moved to|changed to|now on|rescheduled (?:for|to)|instead use|to)\s+(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i,
  )
  if (!changed && new Set(days.map((s) => s.toLowerCase())).size > 1)
    return 'Two possible days are mentioned. Confirm which one governs before using either in the draft. Keep the time pending if it has not been set.'
  const pick = changed?.[1] || days[0]
  const when = pick[0].toUpperCase() + pick.slice(1).toLowerCase()
  const event =
    (q + ' ' + previous)
      .match(
        /\b(induction|orientation|meeting|session|appointment|pickup|interview|training|briefing)\b/i,
      )?.[1]
      ?.toLowerCase() || 'session'
  const times =
    q.match(
      /\b(?:(?:1[0-2]|0?[1-9])(?::[0-5]\d)?\s*(?:am|pm)|(?:[01]?\d|2[0-3]):[0-5]\d|noon|midnight)\b/gi,
    ) || []
  const uncertain =
    times.length !== 1 ||
    /pending|not (?:yet )?(?:set|confirmed|decided)|unconfirmed|unknown|no (?:time|hour)|tentative|\bmay\b|\bmight\b/i.test(
      q,
    )
  const time = uncertain
    ? '. The start time is still awaiting confirmation.'
    : ' at ' + times[0] + '.'
  return (
    'Unsent draft · ' +
    when +
    ' ' +
    event +
    '\n\nHello,\nYour ' +
    event +
    ' is scheduled for ' +
    when +
    time +
    '\n\n' +
    (uncertain
      ? 'Keep the hour open until the organizer confirms it.'
      : 'Check the day and time against the latest notice before sharing.') +
    ' No message was sent.'
  )
}
function training(id, q, previous) {
  if (id === 'B12-01') return schedule(q, previous)
  if (
    id === 'B12-02' &&
    /\blog\b|record|observ|display|screen|count|attend|proof|evidence|actually|attribut/i.test(
      q,
    )
  ) {
    const value = q.match(
      /\b(?:shows?|reads?|displays?|reports?|says|displayed)\s+(?:a count of )?(\d+(?:,\d{3})*)(?![\d.])/i,
    )
    const observation = value
      ? 'The screen shows ' + value[1] + '. '
      : 'An observed display is evidence of what appeared. '
    return (
      (/screen|display|count|shows?|attribut/i.test(q)
        ? observation +
          'That alone cannot identify the author or prove that a source was checked. '
        : '') +
      'Log the original request, exact response, source revision, operator, time, observed action and supporting record separately. ' +
      (/attend|signed|list/i.test(q)
        ? 'Recover the signed list and recount its eligible entries independently. '
        : 'Compare the actual output with an independent copy of the source. ') +
      'State the remaining unknowns. A matching total does not establish that an assistant performed the work.'
    )
  }
  return null
}

export function reasoning(q, a, previous = '') {
  if (!q || !a?.id || typeof q !== 'string' || q.length > 2000) return null
  if (
    /^(?:show me another example|give me the exact|show the exact|what should i see|copy (?:the )?prompt|what (?:do|should) i (?:paste|copy)|show me how to do that|demonstrate|go back|sources?|provenance)\b/i.test(
      q.trim(),
    )
  )
    return null
  const prior = typeof previous === 'string' ? previous : ''
  switch (a.book) {
    case 'B09':
      return deliberation(a.id, q, prior)
    case 'B10':
      return governance(a.id, q)
    case 'B11':
      return infrastructure(a.id, q)
    case 'B12':
      return training(a.id, q, prior)
    default:
      return null
  }
}
