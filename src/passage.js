import { findModule } from './module-guide.js'
// Trust content from the chapter registry. Selection, scrolling and the DOM
// supply an identity only. Never reconstruct the source from rendered text.
import { findArticle, glossary, cycle } from './books.js'
import { essays } from './lesson-essays.js'
import { sha256 } from '@noble/hashes/sha2.js'
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js'

const cache = new Map()
const revision = (value) =>
  bytesToHex(sha256(utf8ToBytes(JSON.stringify(value))))

// Companion explanations for the two introductions, indexed by heading
// so reordering the original prose cannot bind a gloss to another topic.
const introductions = new Map([
  [
    'Your first AI workspace',
    'A useful conversation can leave three things behind. Keep the instruction you would use again, the actual result and a note about the next decision. A new assistant may need only one of those.',
  ],
  [
    'How to open a conversation',
    'Start with the thing you are unsure about. Try “I have an idea but I don’t know if it would work. Help me see what I would need to find out.” You can decide what to make after you have explored the question.',
  ],
  [
    'Speak the way you think',
    'A prompt is simply your side of the conversation. Say what caught your attention and how you want help. Asking for possibilities invites a discussion. Asking for a one-sentence explanation keeps the reply focused.',
  ],
  [
    'When speaking is easier than typing',
    'Dictation turns speech into a draft you control. Before sending it, read back the words that could reverse your meaning. Losing “don’t” from “don’t send the file” changes the whole request.',
  ],
  [
    'What the assistant brings to the conversation',
    'A reply depends on the words available to the model right now. To check what it has picked up, ask it to separate what you said from what it guessed. Supply any missing decision before you continue.',
  ],
  [
    'Make your conversations add up',
    'Think of restarting tomorrow. Keep a copy of the result, the request that produced it and what remains open. In the new chat, share just those pieces and check the recap before asking for a revision.',
  ],
  [
    'Set up a workspace with what you already have',
    'Save a stable preference like “use short paragraphs” separately from details like “this guide goes to first-time visitors.” Bring the second note into the relevant project only.',
  ],
  [
    'Give a specialist a repeatable skill',
    '“Act as my editor” assigns a role. “Mark words a beginner may misunderstand and suggest a plainer alternative. Leave quotations alone” gives that editor a reusable procedure and a limit.',
  ],
  [
    'Decide what the assistant may see',
    'Work backwards from the answer you need. If one paragraph is enough, share an approved excerpt. When a connector is necessary, check exactly which files it can reach and whether it can change them.',
  ],
  [
    'A prompt can ask for another prompt',
    'Use a first conversation to write the instructions for the next one. Ask for a draft and a list of unresolved choices. Correct any guesses before handing those instructions to someone who can act.',
  ],
  [
    'How to find out whether an instruction stuck',
    'Open a fresh conversation in the intended workspace and try a different request that should use the same rule. Inspect what the assistant actually does. If the rule disappears, check where you saved it and what the new chat can access.',
  ],
])

export function passages(readingId) {
  const a = findArticle(readingId)
  if (!a) return []
  if (cache.has(readingId)) return cache.get(readingId)
  const blocks = []
  function add(id, title, text, explain) {
    if (typeof text !== 'string' || !text.trim()) return
    text = text.trim()
    const ref = Object.freeze({
      readingId,
      id,
      digest: revision([readingId, id, title, text, explain]),
    })
    blocks.push(Object.freeze({ id, title, text, explain, ref }))
  }
  if (a.chapter){
    const c=a.chapter
    add('lead',c.title,c.lead,c.sections[0][1])
    c.sections.forEach(([heading,body],i)=>{
      body.split(/\n\s*\n/).forEach((part,n)=>add('section-'+i+'-'+n,heading,part,c.lead))
    })
    add('prompt','The full request',c.prompt,c.result)
    add('worked','Worked result',c.result,c.check)
    add('inspect','How to verify it',c.check,c.transfer)
    add('transfer','Take it further',c.transfer,c.check)
    if(c.extra)add('phrase','Full replacement phrase',c.extra.phrase,c.extra.check)
    cache.set(readingId,Object.freeze(blocks))
    return blocks
  }
  for (const part of essays[readingId] || []) {
    const { id, title, text, explain } = part
    const ps = text.split(/\n\s*\n/u).map((p, i) => part.copyText?.[i] ?? p)
    add(id, title, ps.join('\n\n'), explain)
    if (ps.length > 1)
      ps.forEach((p, i) => add(id + '-p' + (i + 1), title, p, explain))
  }
  const {
    dialogue: d,
    coach,
    practice,
    workedExample: w,
    tryWithGuidance: g,
    guide,
  } = a
  add('goal', a.title, d.goal, d.why)
  function exchange(id, heading, question, reply, note) {
    add(id + '-ask', heading + ' · Request', question, note)
    add(id + '-reply', heading + ' · Example reply', reply, note)
    add(
      id + '-why',
      heading,
      note,
      'Look at the change this instruction makes.\n\n“' +
        question +
        '”\n\nThe example reply shows the effect.\n\n' +
        reply,
    )
  }
  exchange('start', 'Starting point', d.ask, d.reply, d.why)
  exchange('follow', 'Follow-up', d.follow, d.revision, d.lesson)
  a.case?.forEach(([, heading, q, r, note], i) =>
    exchange('case-' + i, heading, q, r, note),
  )
  a.sections?.forEach(([heading, text], i) => {
    add('section-' + i, heading, text, introductions.get(heading) || d.why)
  })
  a.branches?.forEach((b, i) => {
    const prefix = 'branch-' + i
    add(prefix, b.title, b.intro, b.turns[0]?.[4])
    b.turns.forEach(([, heading, q, r, note], j) =>
      exchange(prefix + '-' + j, heading, q, r, note),
    )
    add(prefix + '-check', b.title + ' · Check', b.check, b.turns.at(-1)?.[4])
  })
  add('portable', 'Reusable instruction', a.portable, d.lesson)
  add('transfer', 'A different situation', d.transfer, d.applied)
  add('applied', 'A worked response', d.applied, d.lesson)
  const stage = cycle.findIndex(([name]) => name === d.stage)
  if (stage >= 0) {
    const next = cycle[(stage + 1) % cycle.length]
    add(
      'cycle',
      d.stage,
      cycle[stage][1] +
        ' From here, you can ' +
        next[0].toLowerCase() +
        '. ' +
        next[1],
      d.goal + '\n\n' + d.why,
    )
  }
  if (guide) {
    add('guide-summary', guide.title, guide.summary, guide.why)
    add('guide-conversation', guide.title, guide.conversation, guide.summary)
    add('guide-prompt', 'The full request', guide.prompt, guide.why)
    add('guide-result', 'What you get', guide.result, guide.why)
    add('guide-why', guide.title, guide.why, guide.summary)
    guide.steps.forEach((s, i) => {
      add('guide-step-' + i, s.heading, s.text, s.code || guide.why)
      add('guide-code-' + i, s.heading, s.code, s.text)
    })
    add('guide-change', 'Ask for a revision', guide.revision, guide.revised)
    add('guide-revised', 'Revised result', guide.revised, guide.revision)
    add(
      'guide-transfer',
      'Using the method elsewhere',
      guide.transfer,
      guide.summary,
    )
  }
  if (!a.case) {
    add('summary', a.title, a.plainLanguageSummary, coach.explanation)
    add('example', 'Complete request', w.fullCopyReadyPrompt, practice.reason)
    add('result', 'Worked answer', w.expectedOutput, practice.reason)
    add('reason', coach.focus, practice.reason, coach.explanation)
    add('coach', coach.focus, coach.explanation, practice.reason)
    add('revision', 'Revised request', g.walkthrough, coach.counterexample)
    add('revised', 'Revised answer', g.expectedResult, coach.counterexample)
    add('mistake', 'Recognizing a mistake', practice.wrong, practice.repair)
    add(
      'failure',
      'Checking the answer',
      practice.facts[2]?.answer,
      practice.wrong,
    )
    add('repair', 'Correction', practice.repair, practice.wrong)
    add('builder', 'Build instruction', practice.builder, coach.explanation)
    a.vocabulary.forEach((k, i) =>
      add('term-' + i, k, k + ' · ' + glossary[k], glossary[k]),
    )
  }
  const module = findModule(readingId)
  if (module?.check)
    add(
      'independent-check',
      'Check the result yourself',
      module.check,
      module.objective,
    )
  cache.set(readingId, Object.freeze(blocks))
  return blocks
}

export function validPassageRef(readingId, ref) {
  return (
    !!ref &&
    typeof ref === 'object' &&
    !Array.isArray(ref) &&
    Object.keys(ref).sort().join(',') === 'digest,id,readingId' &&
    ref.readingId === readingId &&
    typeof ref.id === 'string' &&
    /^[a-zA-Z0-9_-]{1,100}$/.test(ref.id) &&
    typeof ref.digest === 'string' &&
    /^[a-f0-9]{64}$/.test(ref.digest)
  )
}

export function resolvePassage(readingId, ref) {
  if (!validPassageRef(readingId, ref)) return null
  return (
    passages(readingId).find(
      (p) => p.id === ref.id && p.ref.digest === ref.digest,
    ) || null
  )
}

// Deictic questions with a selected reading and no competing subject.
// A request to produce or revise something still uses the normal router.
const words = (text) => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []
const references = new Set(
  words(
    'this that these those it passage excerpt paragraph sentence section selection selected here reading line highlighted',
  ),
)
const explanations = new Set(
  words(
    'explain clarify rephrase elaborate simplify restate understand say break expand mean means meaning why how confused simpler walk follow saying purpose meant reading unpack describe interpret summarize confusing',
  ),
)
const modifiers = new Set(
  words(`
 a am an and are as at be can could do does for from have how i in is it me of on please so that the there this to what when where which why will would you your
 t don didn m still other through matter matters important helps practical anyway trying get needed useful work supposed about actually again another asking better bit by different differently down easier explanation further give help idea just language like little make more my new part phrase plain point put read show simple simply tell terms us way word wording words works
`),
)
export function passageQuestion(question) {
  const tokens = words(question)
  return (
    tokens.some((w) => references.has(w)) &&
    tokens.some((w) => explanations.has(w)) &&
    tokens.every(
      (w) => modifiers.has(w) || references.has(w) || explanations.has(w),
    )
  )
}

export function passageReply(readingId, ref, followup = false) {
  const item = resolvePassage(readingId, ref)
  if (!item)
    return {
      mode: 'Reading guide',
      unavailable: true,
      text: 'I can’t confirm which passage you meant. Return to the lesson and select the current paragraph, or quote the line you want explained.',
    }
  if (followup)
    return {
      mode: 'Reading guide',
      passage: item.ref,
      text:
        item.title +
        '\n\nHere’s how the explanation connects to the original wording.\n\n“' +
        item.text +
        '”\n\n' +
        item.explain,
    }
  return {
    mode: 'Reading guide',
    passage: item.ref,
    text:
      item.title +
      '\n\n' +
      (item.explain ||
        'I have the source but no separate explanation for this paragraph. The exact wording is below. For a new interpretation, try Local AI.\n\n' +
          item.text),
  }
}
