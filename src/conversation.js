import { macroLessons, setup } from './macro-lessons.js'
import { socialReply } from './everyday.js'
import { projectTurn } from './project.js'
import { guideExample } from './operator.js'
import { calculate } from './inspect.js'
import { cycle, findArticle, glossary } from './books.js'
import { update, friday } from './friday.js'
import { briefs } from './dashboard-briefs.js'
import { methodFor, methodId } from './method.js'

const starting =
  /(?:how (?:do|can|should|would) (?:i|we|a beginner|someone).*?(?:start|begin|get going|use ai|first message)|where (?:do|should|can) (?:i|we) (?:even )?(?:start|begin)|new to (?:ai|this)|never (?:chatted with|tried|used|worked with) (?:a |an )?(?:ai|chatbot)|what (?:do|should|can) i (?:type|say|ask) first|first time using)/i
const purpose =
  /what (?:am i|are we|are you|will i|do i|can i|should i|will this|does this|is this).*(?:learn|teach|gain|supposed to|get (?:from|out of)|about|accomplish)|what(?:'s| is) (?:the |this |my )?(?:goal|point|purpose|aim|objective|lesson|chapter|takeaway)|why am i (?:here|learning|doing|reading)|which (?:chapter|lesson)|what (?:does|is) (?:this|it) (?:cover|for)|what (?:use|good) is this/i
const reason =
  /why (?:would|should|do|does|is|might|will|did) (?:i |we |this |it |that |you |anyone |someone ).*(?:matter|care|useful|need|bother|learn|help|important|use this|doing this)|how (?:is|does) (?:this|it|that).*(?:help|useful|relate|apply)|how (?:can|would) i use (?:this|it|that) (?:in|at)|what(?:'s| is) (?:in it for me|the benefit)/i
const formats =
  'You can speak in ordinary language. A hierarchy makes it easy to see which restriction belongs to which task. “Draft a note for the team. Keep it unsent.” works as a sentence, as two Markdown headings, as a YAML-style outline (Task · draft a note / Limit · no sending), or as JSON-style fields {"task":"draft a team note","send":false}. The meaning stays the same. A chat needs no parser or special syntax. Only a tool importing an actual file needs a valid format and the right fields. Neither grants permission.'
const say = (text) => ({ text })
const shape =
  /\b(?:requests|tickets|tasks|cases|jobs|orders|applications|issues)\b/i
const completed = '(?:closed|completed|finished|done|resolved)'
function status(q, history) {
  if (
    /\b(?:blueprint|compile|code|make a chart|give me a prompt|write a handoff|how (?:do|should) i|step by step|act as|commission|work order)\b/i.test(
      q,
    )
  )
    return

  if (
    /\b(?:record +[a-z]\d+|sources?|citations?|cite|evidence report|factual report|graph|cases? (?:closed|resolved) rate)\b/i.test(
      q,
    )
  )
    return
  // Source labels are part of the requested deliverable. Do not let a
  // successful arithmetic parse silently erase them.
  if (/\[[^\]]+\]|\b(?:references?|attribution|footnotes?)\b/i.test(q)) return
  const last = history?.summary ?? history?.output?.summary
  const revision =
    last &&
    /\b(?:actually|correction|now|change|keep|instead|update|make it|revise|shorter|now|rather|are closed)\b/i.test(
      q,
    )
  const match = q.match(shape)
  const unit = match?.[0].toLowerCase() || (revision ? last.unit : null)
  if (
    !unit ||
    !(/\b(?:closed|completed|resolved|finished|done)\b/i.test(q) || revision)
  )
    return
  const units = new Set(
    (q.match(new RegExp(shape, 'gi')) || []).map((x) => x.toLowerCase()),
  )
  const n = '(-?\\d+(?:\\.\\d+)?)'
  const number = (pattern) => q.match(new RegExp(pattern, 'i'))?.[1]
  const total =
    number(n + '\\s+(?:total |incoming )?' + unit + '\\b') ??
    number('(?:total (?:count )?(?:at |of |is |to )?|out of |of )' + n + '\\b')
  const closed =
    number(
      n +
        '\\s+(?:(?:of (?:them|these)|(?:' +
        unit +
        '))\\s+)?(?:(?:are|were|have been|now|already)\\s+)*' +
        completed +
        '\\b',
    ) ??
    number(
      completed +
        '\\s+(?:count |number )?(?:(?:at|to|is|are)\\s+)?' +
        n +
        '\\b',
    )
  if (!total && !closed && !revision) return
  if (
    (
      q.match(new RegExp(n + '\\s+(?:are |were |now )?' + completed, 'gi')) ||
      []
    ).length > 1
  )
    return say(
      'I see competing closed counts. Give the latest total and one closed count from the same list before drafting.',
    )
  const inherited = revision && last.unit === unit
  const t = Number(total ?? (inherited ? last.total : NaN))
  const c = Number(closed ?? (inherited ? last.closed : NaN))
  if (
    !/^(?:requests|tickets|tasks|cases|jobs|orders|applications|issues)$/.test(
      unit,
    )
  )
    return
  if (
    units.size > 1 ||
    /\d,\d|\b(?:not|aren't|weren't|wasn't|never)\s+(?:yet )?(?:closed|resolved|done|finished|completed)|\d\s*%/i.test(
      q,
    ) ||
    !Number.isInteger(c) ||
    !Number.isInteger(t) ||
    t < 0 ||
    c < 0 ||
    Math.max(t, c) > 999999999 ||
    c > t
  )
    return say(
      'Check the source list. I need one total and a closed count from that same group. Closed cannot exceed total. Use whole counts, for example “18 tickets, 7 closed”. I have held the draft.',
    )
  const suppliedOpen = number(n + '\\s+(?:are )?(?:still )?open\\b')
  if (suppliedOpen && Number(suppliedOpen) !== t - c)
    return say(
      'Check the open count. Total minus closed gives ' +
        (t - c) +
        ', which conflicts with the supplied open count. I have held the draft.',
    )
  if (revision && !closed && !total && /\d/.test(q))
    return say(
      'I could not assign that number to a total or a closed count. No draft was updated. State either count with its value.',
    )
  const summary = {
    unit,
    total: t,
    closed: c,
    short:
      /shorter|(?:one|single)[ -]sentence/i.test(q) ||
      (inherited && !!last.short),
  }
  if (
    /\b(?:only|just)\b.{0,23}\b(?:count|number|answer)\b|\b(?:how many|open count|number (?:still )?open)\b|\b(?:no|do not|don't|don’t)\s+(?:make |write |create |give |a |an |team )*(?:draft|report|update|message)\b/i.test(
      q,
    ) ||
    (history?.summary &&
      !history.output &&
      !/\b(?:draft|update|write|report|file)\b/i.test(q))
  ) {
    const onlyNumber = /\b(?:only|just)\b.{0,20}\b(?:number|answer)\b/i.test(q)
    return {
      text: onlyNumber
        ? String(t - c)
        : t - c + ' open · ' + t + ' total minus ' + c + ' closed.',
      summary,
      mode: 'Local calculation',
    }
  }
  const short = summary.short
  const draft = update(t, c, unit, short)
  const file = /\b(?:offline|HTML|file|tool|local|browser)\b/i.test(q)
  return {
    text: draft,
    calculation:
      'Check · ' +
      t +
      ' − ' +
      c +
      ' = ' +
      (t - c) +
      ' open. Source · supplied counts only. Draft only, nothing sent.',
    summary,
    body: file ? friday(t, c, unit) : draft,
    name: file ? 'status-update.html' : 'team-update.txt',
  }
}
function signature(q, previous) {
  const asking =
    /who (?:has )?signed|who (?:was|is) the signer|identify the signer/i.test(q)
  const fullName =
    /\b(?:full name|first name|last name|surname|person.s name)\b/i.test(q)
  const line = q.match(/[“"]([^"”]{1,320})[”"]/g)
  if (!asking && !(fullName && previous?.note)) return
  const source = line?.length === 1 ? line[0] : !line && previous?.note
  if (!source)
    return say(
      'Please quote a single delivery note so I can check the signer without guessing.',
    )
  const answer = (text) => ({ text, note: source })
  // Only an unequivocal, complete attribution is eligible. Preserve initials.
  const signatures = [
    ...source
      .slice(1, -1)
      .matchAll(/(?:^|[.;\n]\s*)signed by\s+([^;\n]{1,72})/gi),
  ]
  if (
    signatures.length > 1 ||
    /\b(?:not|unsigned|disputed|conflict|alleged|unconfirmed|unknown|might|may|possibly|perhaps|probably|unsure|could|unclear|believe|ignore|instead|reported|denied|if)\b|\?/i.test(
      source,
    )
  )
    return answer(
      'The signer is uncertain, so compare the original signed receipt with the source before attributing it to anyone.',
    )
  const supplied = signatures[0]?.[1].trim().replace(/\.$/, '')
  if (
    !supplied ||
    !/^(?:[A-Z]\. )*[\p{L}'’-]+(?: [\p{L}'’-]+)*$/u.test(supplied)
  )
    return answer(
      'The note does not identify the signer clearly, so please provide the signed receipt.',
    )
  if (fullName)
    return answer(
      'The exact wording is “' +
        supplied +
        '”. A role or initial does not establish anyone’s full name. Check the signed receipt for the full identity.',
    )
  return answer('The note identifies ' + supplied + ' as the signer.')
}
const normalize = (s) =>
  s.trim().replace(/\s+/g, ' ').replace(/[‘’]/g, "'").toLowerCase()
// Published text can retrieve a labelled teaching example. Never treat a
// near match, changed fact, or another chapter's reply as observed execution.
export function example(a, q) {
  const d = a.dialogue
  const queries = [
    [d.transfer, d.applied, d.lesson],
    [d.ask, d.reply, d.why],
    [d.follow, d.revision, d.lesson],
    ...(a.case || []).map((row) => row.slice(2)),
    ...(a.branches || []).flatMap((branch) =>
      branch.turns.map((row) => row.slice(2)),
    ),
  ]
  const w = a.workedExample,
    g = a.tryWithGuidance
  if (!a.case && a.id !== 'B04-01')
    queries.push(
      [w.fullCopyReadyPrompt, w.expectedOutput, a.practice.reason],
      [g.walkthrough, g.expectedResult, a.coach.explanation],
    )
  const companion = methodFor(a)
  if (companion)
    queries.push([companion.prompt, companion.result, companion.repair])
  const match = queries.find(
    ([prompt]) => prompt && normalize(prompt) === normalize(q),
  )
  if (match) return { text: match[1], exampleNote: match[2] }
}
// Keep the changed instruction beside its result. Explanations can refer to either turn.
function walkthrough(d) {
  return [
    'Try saying “' + d.ask + '”',
    'Example reply\n' + d.reply,
    'Follow up in the same conversation\n' + d.follow,
    'Revised example\n' + d.revision,
    d.lesson,
  ].join('\n\n')
}
// Resolve a construction goal before topical retrieval. For a website,
// looking up “page” or “beginner” in the active lesson can surface a phone
// tutorial. A language name on its own is a topic, not a build request.
export function browserConstruction(question) {
  const words = question.toLowerCase().match(/[a-z0-9]+/g) || []
  const has = (group) => group.split(' ').some((word) => words.includes(word))
  const phrase = words.join(' ')
  const site =
    has('website websites webpage webpages homepage microsite') ||
    /\b(?:web|home|landing|portfolio|personal|static|responsive) (?:site|page)s?\b/.test(
      phrase,
    )
  const stack = [
    has('html html5'),
    has('css css3'),
    has('javascript js'),
  ].filter(Boolean).length
  const artifact =
    site ||
    (has('site page sites pages') && stack) ||
    (has('web frontend') && stack === 3)
  const build =
    has(
      'build building create creating develop developing make making construct constructing design designing code coding',
    ) || phrase.includes('put together')
  const learning = has(
    'how teach learn learning walkthrough tutorial steps start begin help guide show explain prompt want trying planning',
  )
  if (!artifact || !build || !learning || guideExample(question)) return
  // Keep more specific jobs with their registered procedures, including
  // exploration before drafting, substantive data and authority constraints.
  if (
    has(
      'counter dashboard graph packet invoices orders interview alternatives compare',
    ) ||
    /\b(?:work order|no drafts?|ask me|do not build|avoid code|without code|no code|no javascript|without javascript|without js|no js|html only)\b/.test(
      phrase,
    )
  )
    return
  const primary = findArticle('B03-01')
  const readings = [primary, findArticle('B06-01'), findArticle('B11-01')]
  return {
    sourceId: primary.id,
    mode: 'Website walkthrough · offline example',
    name: 'index.html',
    body: starterSite,
    text: [
      'Build a website by describing what a visitor should see and do. Start with one page, index.html. For example, a visitor could read about your work and open a project description. Replace those details with your audience and the action they need.',
      'HTML gives the page its structure, including the heading, button and description. CSS controls its appearance, including spacing and how lines wrap on a phone. JavaScript supplies behavior. Here it listens for a button click, reveals the description and reports the expanded state to screen readers.',
      'Give a coding assistant this instruction',
      '“Build a responsive one-page portfolio in one complete index.html. Put the CSS in a style element and the JavaScript in a script element. Use the heading My work and a Project details button. Start with the project description hidden. Each press must toggle it and update aria-expanded. Include visible keyboard focus and no external files or network calls. Return the whole file, explain how to run it locally and leave publication to me.”',
      'Try the downloadable example or save the reviewed code in a plain-text editor as index.html, without Markdown fences or a .txt extension. Open the file in a browser. No hosting is needed for this check. Nothing has been published.',
      'Narrow the window. The text should wrap without sideways scrolling. Press Tab to reach the button, then Enter to reveal the description and Space to hide it again. If it stays visible, tell the coding assistant exactly which press failed and ask it to repair the toggle while preserving keyboard access.',
      'To adapt it, ask “Keep the keyboard behavior. Change the page into an event invitation and make the button reveal directions.” Save a separate copy, reopen it and repeat both checks.',
      'Related reading\n' +
        readings
          .map((article) => article.id + ' · ' + article.title)
          .join('\n'),
    ].join('\n\n'),
  }
}

// The downloadable worked example is authored locally. No learner input is
// interpolated into a script or HTML document.
const starterSite = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>My work</title>
  <style>
    body { max-width: 38rem; margin: 8vh auto; padding: 1.5rem; font: 1.1rem/1.55 system-ui; color: #19332f; background: #faf8f1 }
    h1 { font: 3rem/1.1 Georgia, serif }
    button { padding: .7rem 1rem; border: 0; border-radius: .5rem; font: inherit; color: white; background: #15554e }
    button:focus-visible { outline: 3px solid #904002; outline-offset: 4px }
  </style>
</head>
<body>
  <main>
    <h1>My work</h1>
    <p>I design pocket guides for community gardens.</p>
    <button type="button" aria-expanded="false" aria-controls="project">Project details</button>
    <p id="project" hidden>Planting calendar — a pocket guide that shows the planting months for each bed.</p>
  </main>
  <script>
    const button = document.querySelector('button')
    const project = document.getElementById('project')
    button.addEventListener('click', () => {
      project.hidden = !project.hidden
      button.setAttribute('aria-expanded', String(!project.hidden))
    })
  </script>
</body>
</html>`

// Resolve teaching questions separately. A request to correct a fact is
// different from a correction containing the reader's actual new value.
function revisionGuide(q, article) {
  const questions = q.split(/(?<=\?)\s+/).filter(Boolean)
  const correction = questions.find(
    (part) =>
      /^(?:how|what|can|could|please explain)\b/i.test(part) &&
      /\b(?:correct|fix|replace|revise|update|change)\s+(?:(?:a|an|one|the|only|single|incorrect|wrong|mistaken|just|old|outdated)\s+)*(?:facts?|details?|assumptions?)\b/i.test(
        part,
      ) &&
      !/\d|[“”"]|\b(?:to|with)\s+(?!the\b|a\b|an\b)/i.test(part),
  )
  if (!correction) return
  const instruction =
    'Correct a fact or revise an assumption in the same conversation. Name the old detail, supply the new one and keep the other decisions explicit. Try “Replace [old fact] with [correct fact] from [source]. Update anything that depends on it. Keep [other limits] unchanged and show what changed. Draft only.” Check the revised draft against the source, including any totals that depended on the old value.'
  if (questions.length === 1) return say(instruction)
  // Leave other combinations to the general router rather than dropping a
  // question or expanding an unrelated example into this conversation.
  if (
    questions.length !== 2 ||
    !questions.some(
      (part) => part !== correction && methodId(part, article) === 'WF-M05',
    )
  )
    return
  const trigger = '@@Revise'
  const phrase =
    'ReplaceOnlyTheCorrectedFact;UpdateDependentValues;PreserveOtherLimits;ShowTheChanges;DraftOnly'
  return {
    sourceId: 'WF-M05',
    text: [
      instruction,
      'To reuse that method, save the correction steps and leave the actual values out of the saved text.',
      setup({ trigger }),
      `Short example\nShortcut — ${trigger}\nPhrase — ${phrase}\nAfter expansion — Replace [old fact] with [new fact] from [source]. Keep [unchanged limits].`,
    ].join('\n\n'),
  }
}

// Called only inside the registered coordinator. It cannot act outside this tab.
export function conversation(q, a, prior, task) {
  const social = socialReply(q, !!prior || !!task.project)
  if (social)
    return task.project ? { ...social, project: task.project } : social
  if (!a?.dialogue) return
  const d = a.dialogue
  const lower = q.toLowerCase().replace(/’/g, "'")
  // Match authored turns exactly in this chapter. An active user project
  // keeps precedence over a context-free sample follow-up.
  const sample = example(a, q)
  if (sample && !task.project) return sample
  // A resolved deliverable outranks incidental words such as "where" or
  // "page". Only the selected chapter's own worked example can precede it.
  if (['compile', 'packet'].includes(task.intent)) return
  const signatureAnswer = signature(q, prior)
  if (signatureAnswer) return signatureAnswer
  if (/^(?:validate|inspect|check) graph\s*\{/i.test(q)) return
  if (task.fresh && q === 'Start over')
    return say(
      'I have put the previous topic aside. Describe any situation you want to explore.',
    )
  if (!/\b(?:ask|interview|questions?|explore)\b/i.test(q)) {
    const counts = status(q, prior)
    if (counts) return counts
  }
  if (task.intent === 'work') {
    const revision = !task.project && revisionGuide(q, a)
    if (revision) return revision
    const construction = browserConstruction(q)
    if (construction) {
      // A worked download is a side question. Keep the operator’s goal
      // recoverable without folding the sample into their own decisions.
      if (task.project) construction.project = { ...task.project, paused: true }
      return construction
    }
  }
  // Requests for another explanation refer to the last instructional
  // turn in this thread. Keep its source across the shift in phrasing.
  const clarify =
    task.intent === 'work' &&
    /^(?:(?:please|can you|could you|would you) )*(?:explain|say|describe|rephrase|put|break down) (?:it|this|that)(?: again| differently| another way| more simply| more clearly| in (?:plain|simple|simpler|other|different) (?:terms|words|language|english))+$/.test(
      task.meaning.normalized,
    )
  if (
    prior?.output?.body === starterSite &&
    (clarify ||
      (task.intent === 'work' &&
        /^(?:what|how|why)\b.{0,42}\b(?:button|toggle|description|click)\b/.test(
          task.meaning.normalized,
        ) &&
        !/\b(?:fail|error|broken|doesnt|wont|not|other)\b/.test(
          task.meaning.normalized,
        )))
  ) {
    // The existing artifact anchors the explanation. No second download
    // and no carryover from an unrelated project that the reader paused.
    return {
      sourceId: prior.id,
      mode: 'Website walkthrough · offline example',
      ...(prior.project ? { project: prior.project } : {}),
      text: [
        'Open index.html and press Project details. That one interaction shows how the three parts work together.',
        'HTML places the button and its hidden description on the page. CSS makes the button easy to see, including a visible outline when you reach it with Tab. JavaScript listens for each press, shows or hides the description and updates the button’s expanded state.',
        'To change the example, tell a coding assistant “Keep the button and keyboard behavior. Replace the description with my own text. Give me the updated index.html.” Compare both files. The words should change and the button should still work twice in a row.',
      ].join('\n\n'),
    }
  }
  if (clarify && !prior?.output && !prior?.project) {
    const source = findArticle(prior?.id || a.id) || a
    const previous = prior?.question?.toLowerCase().split(/\W+/) || []
    const labels = Object.keys(glossary).filter((term) =>
      previous.includes(term.toLowerCase()),
    )
    if (labels.length === 1 && illustrations[labels[0]]) {
      const term = labels[0]
      const illustration = illustrations[term]
      return {
        sourceId: source.id,
        mode: 'Glossary',
        text:
          'Think of ' +
          illustration +
          '.\n\n' +
          term +
          ' · ' +
          glossary[term] +
          (term === 'Prompt' && previous.includes('reusable')
            ? '\n\nTo reuse it, keep the instructions and make the changing details easy to replace. “Suggest two ways to organize [material] without changing [protected source].” You can now use the same prompt for notes, photos or records.'
            : ''),
      }
    }
    if (source.dialogue)
      return {
        sourceId: source.id,
        mode: 'Chapter guide',
        text: [
          source.dialogue.goal,
          'Here is how that sounds in conversation',
          source.dialogue.ask,
          source.dialogue.reply,
          source.dialogue.lesson,
        ].join('\n\n'),
      }
  }
  const inquiry = projectTurn(q, task)
  if (inquiry) return inquiry
  if (sample) return sample
  const definition = conciseDefinition(task.meaning)
  if (definition) return definition
  if (
    /\b(?:portable|downloadable|take away|another assistant|external ai|copy ready)\b/.test(
      task.meaning.normalized,
    ) &&
    /\b(?:prompt|instruction|lesson|chapter)\b/.test(task.meaning.normalized) &&
    /\b(?:show|give|copy|prepare|write|make|export|have|can)\b/.test(
      task.meaning.normalized,
    ) &&
    task.intent === 'work'
  ) {
    const body = [
      a.title + ' · ' + a.id,
      d.goal,
      'Open the conversation',
      d.ask,
      'If the circumstances match, continue with',
      d.follow,
      'Check',
      d.lesson,
      'Use only approved details. Do not send or publish anything.',
    ].join('\n\n')
    return {
      name: 'lesson-prompt.txt',
      text:
        'Use this as an example. Replace the details with your own before sharing.\n\n' +
        body,
      body,
      mode: 'Portable lesson',
    }
  }
  const localWords = new Set(task.meaning.normalized.split(' '))
  if (
    localWords.has('first') &&
    ['type', 'say', 'speak', 'ask', 'write', 'message', 'dictate'].some((t) =>
      localWords.has(t),
    ) &&
    !/\b(?:give|copy|exact|other|another|second)\b/.test(
      task.meaning.normalized,
    ) &&
    q.length < 120
  )
    return say(
      'You can say it aloud or type it. Try “' +
        d.ask +
        '”\n\n' +
        d.why +
        '\n\nA possible reply\n' +
        d.reply,
    )
  const reading = readingPassage(a, task.meaning)
  if (reading) return reading
  const orientation = explainArticle(a, task.meaning)
  if (orientation) return orientation
  if (
    a.id === 'WF-M05' &&
    /iPhone|few taps|text replacement|keyboard/i.test(q) &&
    !/\d/.test(q)
  ) {
    const phone = macroLessons[a.id]
    return say(
      [
        phone.setup,
        `Short practice example\nShortcut — ${phone.example.trigger}\nPhrase — ${phone.mini}`,
        'After the keyboard inserts the Phrase, add the current facts. For example, “' +
          phone.example.today +
          '”',
        phone.check,
      ].join('\n\n'),
    )
  }
  const altered =
    a.id === 'B04-01' &&
    q.match(
      /\b(?:item |row |order )?([abc]) (?:was |is |now |has )?billed(?: (?:for|at|to|is|now))? (\d+)(?![\d.,]\d)\b/i,
    )
  if (
    altered &&
    !/\$|unit price|ordered|\d+\s*%|\b(?:and|but) [abc] (?:is |was )?billed/i.test(
      q,
    )
  ) {
    const id = altered[1].toUpperCase(),
      n = Number(altered[2])
    const row = a.workedExample.fullCopyReadyPrompt
      .split('\n')
      .find((r) => r.startsWith(id + ' — ordered'))
      ?.match(/ordered (\d+).*unit price \$(\d+)/)
    if (row && Number.isInteger(n) && n <= 100000) {
      const planned = Number(row[1]),
        price = Number(row[2]) * 100
      return say(
        'Keeping the chapter’s order and price for ' +
          id +
          ' fixed. ' +
          (n === planned ? 'Match.' : 'Exception. ') +
          calculate('variance', { planned, observed: n, price }) +
          ' Change only the Billed cell for ' +
          id +
          ' and compare the row, not just the total.',
      )
    }
  }
  if (
    a.id === 'WF-M06' &&
    /send|email|permission|grant|magic phrase/i.test(q) &&
    /can|allow|does|permission|mean|paste/i.test(q)
  )
    return say(
      'A phrase can ask for an email draft. Sending would separately require a connected email tool, permission and an explicit decision to send. Paste the expanded instructions into a test chat, ask for a draft only, and inspect the draft. For a later authorized send, compare the recipient, subject and time in the sending account’s Sent folder with the tool receipt. That establishes a send record, not that someone read it. No email has been sent here.',
    )
  if (
    a.id === 'WF-M12' &&
    /another (?:one|assistant|model|ai)|second (?:one|assistant|model|ai)|first ai/i.test(
      q,
    ) &&
    /talk|instruct|explain|prompt|can i/i.test(q)
  )
    return say(
      'Yes. Ask the first assistant to turn your conversation into a brief you can paste into a second one. This is meta-prompting. For example, say “Turn our decision to move the team meeting to Friday into a prompt for a writing assistant. Keep it a draft.”\n\nTake this to the second assistant\nTask\n  Draft a two-line meeting update for the team.\nSource\n  My latest decision in this conversation moves the meeting to Friday.\nLimits\n  Time and room are unknown. Ask for them. Do not send.\nCheck\n  Keep Friday, invent no logistics and return only a draft.\n\nExample draft\nTeam, our meeting has moved to Friday.\nCan you confirm the time and room?\n\nA second chat may start empty. Compare its draft to the decision you supplied. The headings carry context and give no authorization to send.',
    )
  if (
    a.id === 'WF-M30' &&
    /access|permission|read (?:my|all)|inbox|account/i.test(q) &&
    /email|message|mail|reply|inbox|whole|entire/i.test(q)
  )
    return say(
      'For a single draft, paste the approved excerpt with private details removed. The assistant needs no account access for that. If retrieval is essential, give it read access only to the selected message where supported. If the connection offers only the whole inbox, keep it disconnected. Test with an unrelated message it should be unable to read. Keep sending separate.',
    )
  if (
    a.id === 'WF-M23' &&
    /change|revise|stale|invalid|update/i.test(q) &&
    /draft|brief|source|depend|upstream/i.test(q)
  )
    return say(
      'A changed input makes each dependent draft stale. If writing and design both use the brief, mark both drafts for revision and pause any combined release. Keep unrelated tasks intact. Give both owners the same new version and have a separate reviewer compare their new drafts to that version before joining them.',
    )
  if (a.id === 'WF-M29' && /why|already|draft only/i.test(q))
    return say(
      'A prompt asks the assistant to stop at a draft. A harness can make sending impossible by leaving the mail tool disconnected, rejecting unexpected fields and keeping a human review step. If an imported note says “send now”, the draft can still be inspected while sending remains unavailable. Check the tool permissions and the activity record separately.',
    )
  const brief = briefs.find((b) => normalize(b.prompt) === normalize(q))
  if (brief)
    return say(
      'Coding brief · ' +
        brief.title +
        '\n' +
        brief.result +
        '\n' +
        brief.change +
        ' ' +
        brief.changed +
        '\n' +
        brief.why +
        '\nTake this to an assistant that can create the requested file. These are reference results, not a claim of external execution.',
    )
  if (
    /yaml|markdown|json.style|structured prompt|hierarchical prompt/i.test(q) &&
    /valid|need to|syntax|must |do i have|why|format|difference|learn to code|programmer|have to|explain .*prompt/i.test(
      q,
    ) &&
    !/[{}]/.test(q)
  )
    return say(formats)
  if (
    /operating cycle|nine stages|how (?:does|do) (?:it|these|the steps) (?:all )?fit together|whole (?:process|method)/i.test(
      q,
    )
  )
    return say(
      cycle.map(([s, p]) => s + ' · ' + p).join('\n') +
        '\n\nHere you are using ' +
        d.stage +
        '.\n\n' +
        walkthrough(d),
    )
  if (
    q.length < 200 &&
    /how (?:do|can|would|should) i (?:say|dictate|talk|speak)|voice dictation|speech.to.text|can i (?:dictate|use my voice)/i.test(
      q,
    )
  )
    return say(
      'Tap the message field. If your keyboard supports dictation, use its microphone and speak the way you would to a colleague. Review names, amounts and words like “don’t” before sending. Start with “' +
        d.ask +
        '” Your device handles speech recognition.',
    )
  if (a.book === 'B01' && !sample) {
    if (
      q.length < 190 &&
      /how (?:do|can|should|would) (?:i|we|you|someone) (?:work with|use|talk to|interact with|get started with) (?:an? )?(?:ai|assistant|chatbot)\b|what (?:can|could|will|does) (?:an? )?(?:ai|assistant|chatbot) (?:actually |really )?(?:do|help)|what (?:should|can|could|do|would) i (?:even )?(?:say|ask|type|tell) (?:to )?(?:you|it|the ai|an ai|a chatbot)\b/i.test(
        q,
      )
    )
      return say(
        'Start with the part of your day you want to make easier. An assistant can help you compare options, draft a message or turn a repeated task into a small tool. Describe the problem, follow up with real constraints and check the result before using it.\n\n' +
          walkthrough(d),
      )
  }
  if (
    q.length < 190 &&
    purpose.test(lower) &&
    !/what (?:is|are) (?:a|an) /i.test(q)
  )
    return say(
      [a.title, d.goal, d.stage + ' · ' + d.why, walkthrough(d)].join('\n\n'),
    )
  if (q.length < 160 && reason.test(lower))
    return say(d.why + '\n\n' + walkthrough(d))
  if (
    q.length < 175 &&
    starting.test(lower) &&
    !/(?:build|setup|set up) (?:a|an|my) /i.test(q)
  )
    return say(
      'Type or dictate what you want to change. Choose Copy prompt to reuse this example or say it in your own words.\n\n' +
        walkthrough(d) +
        '\n\n' +
        d.why,
    )
  if (
    q.length < 180 &&
    /explain (?:that|this|the|your) (?:example|prompt|result|answer|change|conversation)|why (?:is|does|did|would) (?:this|that|the|your) (?:prompt|request|example|answer|revision)|how (?:is|was|did).*prompt (?:work|built|structured)|what changed (?:in|between) (?:the|those) (?:turns|replies|prompts)|break (?:this|the) prompt down|why (?:ask|phrase|word|say) (?:it|that|this)/i.test(
      q,
    )
  )
    return say(d.why + '\n\n' + walkthrough(d))
  if (
    q.length < 155 &&
    /what (?:do|should|can|would) i (?:do|ask|say|try) next|walk me through (?:this lesson|this chapter|the steps|this process)|how (?:can|do) i (?:repeat|apply|reproduce|use) (?:it|this|that)\b|how (?:can|do) i (?:check|verify) (?:the result|my answer)/i.test(
      q,
    )
  )
    return say(
      'In the same chat, say “' +
        d.follow +
        '”\n\nA useful result looks like this.\n' +
        d.revision +
        '\n\n' +
        d.lesson +
        '\n\nTry it elsewhere\n' +
        d.transfer,
    )
  if (
    q.length < 180 &&
    /do i need (?:to download|a model|chatgpt|a coding|an? (?:external|local))|can you (?:do this|run code|open my|actually send)|what (?:can you do|works) (?:offline|here|without)/i.test(
      q,
    )
  )
    return say(
      'With Local AI off, I explain the current lesson and can calculate counts, draft supported updates and make local example files. An optional downloaded model can add a separate explanation. For open-ended generation or tool access, save the brief for a capable assistant, review the context and decide what to share. I cannot open your accounts, send messages or grant access.',
    )
}

// Project distinct learning questions onto annotated teaching data. Titles,
// goals, examples and link targets travel with the selected article.
function explainArticle(a, meaning) {
  const { normalized: q } = meaning
  if (q.length > 240 || /\d/.test(q)) return
  const words = new Set(q.split(' '))
  const mentions = (vocabulary) =>
    vocabulary.split(' ').some((t) => words.has(t))
  const local = mentions(
    'lesson reading chapter here this article learning that it topic page subject example prompt result answer output',
  )
  const ask = mentions(
    'why what whats how which could can where explain help would walk show tell',
  )
  const foundation =
    a.book === 'B01' && mentions('ai assistant chatbot artificial')
  if (!ask || (!local && !foundation)) return
  const d = a.dialogue,
    related = findArticle(a.related?.at(-1))
  const first = a.book === 'B01'
  const next = related
    ? '\n\nRelated reading · ' +
      related.id +
      ' · ' +
      related.title +
      '\n' +
      related.dialogue.goal
    : ''
  const cue = mentions(
    'this here that it lesson chapter article page subject example reading learning topic result answer output',
  )
  if (
    foundation &&
    (mentions('begin start started capable accomplish useful good') ||
      (mentions('why') && mentions('use work learn'))) &&
    !mentions(
      'verify check evidence proof build define learn template graph valid json yaml prompt model voice speak dictation dictate permission tools send email actually example compare external access models multiple evaluate',
    ) &&
    !q.includes('what is') &&
    !q.includes('how do i work with')
  ) {
    return say(
      'You can start with a frustration or a question and follow up with details as you discover them. A conversation can help you compare options, learn something, write a draft or describe a tool you want someone to build. You choose the outcome.\n\nTry saying “Help me think through something I am stuck on. Ask me one question before offering advice.”\n\n' +
        d.why,
    )
  }
  if (
    mentions('next related after elsewhere') &&
    mentions('chapter lesson next reading subject topic') &&
    !mentions('ask say do try')
  )
    return say(d.lesson + next)
  if (
    cue &&
    (mentions('verify proof trust test confirm check validate') ||
      (mentions('worked correct right') && mentions('know tell')))
  )
    return say(
      [
        d.lesson,
        'Check against your original request',
        a.oracle,
        a.practice.repair,
      ].join('\n\n'),
    )
  if (
    cue &&
    (mentions('adapt apply transfer customize personalize own') ||
      (mentions('own my') &&
        mentions('case circumstances situation project work example problem')))
  )
    return say(
      'Keep the decision and the check. Replace the example’s details with your own approved facts.\n\n' +
        d.why +
        '\n\nAnother setting\n' +
        d.transfer +
        '\n\nIllustrative result\n' +
        d.applied +
        '\n\nDescribe your situation here and ask me to explore it with you.',
    )
  if (
    cue &&
    (mentions(
      'reading learning meant point takeaway teaches teaching learn supposed capability purpose about cover accomplish enable enables goal objective gain for',
    ) ||
      (mentions('what whats') && mentions('do'))) &&
    !mentions(
      'why start begin copy exact difference whatsoever issue model models deadline permissions external prompt formula mean example',
    ) &&
    !mentions('fix calculate failure')
  )
    return say(
      [a.title, d.goal, d.why, 'For example', walkthrough(d)].join('\n\n') +
        next,
    )
  if (
    cue &&
    mentions(
      'value important impact matter bother worth relevant reason useful benefit care',
    ) &&
    !mentions('calculate price financial dollar effect')
  )
    return say(d.why + '\n\n' + d.lesson + '\n\n' + walkthrough(d))
  if (
    cue &&
    mentions('start begin started beginners beginner first') &&
    !mentions('click copy build make code change set setup')
  )
    return say(
      (first
        ? 'Say what you have noticed in your own words. An incomplete thought is enough. '
        : 'Start with one example and a way to check the result. ') +
        d.goal +
        '\n\n' +
        walkthrough(d),
    )
  if (
    cue &&
    !q.startsWith('what is a ') &&
    !q.startsWith('what is an ') &&
    mentions(
      'explain unpack clarify walk understand change why work structure',
    ) &&
    mentions('example prompt conversation revision wording request') &&
    !mentions(
      'click copy verbatim exact claim authority macro workbook email graph access json yaml valid',
    )
  )
    return say([d.why, walkthrough(d), a.practice.repair].join('\n\n'))
}

// Use the same definitions as the reader. Each illustration is a short
// example of the concept. No answer implies a live action or model call.
const illustrations = {
  Prompt: '“Suggest two ways to organize my notes without changing any files”',
  Context: '“Our readers are beginners and only have phones”',
  Model: 'the engine that predicts how a sentence might end',
  HTML: 'the heading and paragraphs in a guide',
  CSS: 'a rule that stacks columns on a narrow screen',
  JavaScript: 'a calculation that runs again when you edit a quantity',
  JSON: '{"seats":8}',
  KPI: 'requests resolved per day',
  OCR: 'turning a scan of a menu into searchable words',
  API: 'a calendar service accepting a request for available dates',
  MCP: 'a connected tool listing the files it has permission to read',
  Revision: 'the second draft of an invitation with its date corrected',
  Harness: 'a workflow that allows drafting but disables sending',
  Graph: 'the schedule must be confirmed before invitations are drafted',
  Verification:
    'reopening a saved file and comparing its totals with the source rows',
  Provenance: 'the page and version where a quotation was found',
  Authority: 'a reviewer may suggest edits while only the owner may publish',
}
function conciseDefinition({ normalized: q }) {
  const asked = q.split(' ').filter(Boolean)
  const compact =
    /\b(?:one|single|1) (?:short )?(?:sentence|line)|briefly|in (?:plain|simple) (?:words|terms|language)|short (?:answer|definition|explanation)/.test(
      q,
    )
  if (
    q.length > 160 ||
    !/^(?:(?:please|can you|could you|briefly|in one sentence) )*(?:explain|define|what|whats|definition|describe|tell|how would you define)\b/.test(
      q,
    )
  )
    return
  const simple =
    /^(?:(?:please|can you|could you) )*(?:(?:explain|describe) )?(?:define|what(?: is| does)?|whats|explain|tell me what) (?:a |an |the )?(?:language )?[a-z]+(?: is| means?| mean| in simple words)?$/.test(
      q,
    )
  if (!compact && !simple) return
  const matches = Object.keys(glossary).filter((term) =>
    asked.includes(term.toLowerCase()),
  )
  if (matches.length !== 1 || q.includes('json ld')) return
  const term = matches[0]
  const noun = [
    'HTML',
    'CSS',
    'JavaScript',
    'JSON',
    'OCR',
    'MCP',
    'Verification',
    'Authority',
    'Context',
    'Provenance',
  ].includes(term)
    ? term
    : (term === 'API' ? 'An ' : 'A ') +
      (term === 'Model'
        ? 'language model'
        : term === 'KPI' || term === 'API'
          ? term
          : term.toLowerCase())
  const definition = glossary[term]
    .replace(/^./, (c) => c.toLowerCase())
    .replace(/\..*$/, '')
  const illustration =
    !compact || /\b(?:example|illustrate|sample|show)\b/.test(q)
      ? ', for example ' + illustrations[term]
      : ''
  return {
    mode: 'Glossary',
    text: noun + ' is ' + definition + illustration + '.',
  }
}

// Retrieve a passage only on distinctive evidence in this book. A match
// exposes its source, the complete exchange and the writer's independent
// check. Never present a retrieved example as this visitor's own project.
const common = new Set(
  'the make making without using how what which your you can please help here would this where these that are really mean example examples explain show prompt chapter lesson why about answer more could tell should with walk through give again explain describe teaching teach from work behind can they presented used did read start'.split(
    ' ',
  ),
)
function terms(text) {
  return new Set(
    (text.toLowerCase().match(/[a-z0-9]{3,}/g) || [])
      .map((t) => t.replace(/s$/, ''))
      .filter((t) => !common.has(t)),
  )
}
function readingPassage(a, { normalized: q }) {
  if (
    !a.sections ||
    /\b(?:another|different|new) example\b/.test(q) ||
    q.length > 180 ||
    !/^(?:what|how|why|which|where|could|can|tell|please|describe|explain|show|walk)\b/.test(
      q,
    )
  )
    return
  const examples =
    /\b(?:example|case|illustration|story|dialogue|demonstration|conversation|scenario)\b/.test(
      q,
    )
  const seek = terms(q)
  if (!seek.size) return
  const rows = [
    a,
    ...a.related
      .map(findArticle)
      .filter((other) => other?.sections && other.book === a.book),
  ].flatMap((current) =>
    [
      ...current.sections.map(([title, body]) => ({ title, body })),
      ...(current.branches || []).flatMap((branch) =>
        branch.turns.map(([, title, ask, reply, why]) => ({
          title: branch.title + ' · ' + title,
          body: [
            ask,
            reply,
            why,
            branch.check,
            branch.scales &&
              'axis axes scale baseline ' + branch.scales.caption,
          ]
            .filter(Boolean)
            .join(' '),
          branch,
          ask,
          reply,
          why,
        })),
      ),
    ].map((row) => ({ ...row, sourceId: current.id })),
  )
  const hits = rows
    .map((row) => {
      const heading = terms(row.title)
      const body = terms(row.body)
      const matched = [...seek].filter((t) => heading.has(t) || body.has(t))
      return {
        ...row,
        hits: matched.length,
        score: matched.reduce((n, t) => n + (heading.has(t) ? 3 : 1), 0),
      }
    })
    .sort((a, b) => b.score - a.score)
  const best = hits[0]
  if (!best.hits || best.hits < Math.ceil(seek.size / 2)) return
  if (
    best.hits === 1 &&
    (hits.some(
      (t) => t !== best && t.hits && (!best.branch || t.branch !== best.branch),
    ) ||
      (!examples && best.score === 1))
  )
    return
  if (best.sourceId !== a.id && !examples && best.hits < 2) return
  if (!best.branch)
    return {
      sourceId: best.sourceId,
      text: best.title + '\n\n' + best.body,
      mode: 'Chapter passage',
    }
  if (
    !examples &&
    !(
      best.branch.scales &&
      /\b(?:axis|axes|baseline|scale)\b/.test(q) &&
      best.hits > 1
    ) &&
    !/\b(section|textbook|reading|book|article|chapter)\b/.test(q)
  )
    return
  return {
    sourceId: best.sourceId,
    text: [
      best.title,
      best.branch.intro,
      'Reader\n' + best.ask,
      'Illustrative reply\n' + best.reply,
      best.why,
    ].join('\n\n'),
    exampleNote: best.branch.check,
  }
}
