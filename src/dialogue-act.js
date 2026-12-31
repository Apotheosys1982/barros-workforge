// Neutral speech analysis. A request is never permission to execute.
// Domain procedures decide relevance and validate the facts separately.
// Versioned candidate evidence, not domain state. Offsets refer to the
// original UTF-16 input, including leading whitespace. Consumers choose
// supported events within the current scope. No clause grants a capability.
const schema = 'dialogue-act/2'
const emphasis =
  /\b(?:fuck(?:ing|ed)?|bullshit|shit(?:ty)?|damn|goddamn|crap|piss(?:ing|ed)?)\b/i
const negative =
  /\b(?:useless|worthless|moron|stupid|terrible|dumb|dumbass|pathetic|idiot\w*|annoying|clueless|trash|garbage|awful|ridiculous|bullshit|nonsense|rubbish|unhelpful|sucks?|bad|incompetent|wrong|hate|frustrat\w*|missed the point|not (?:listening|helpful|what i (?:asked|meant|wanted))|doesn't help|makes? no sense)\b/i
const task =
  /\b(?:how|why|what|which|when|where|who|can (?:you|i|we)|please|show|compare|help me|need|want|give|check|track|draft|make|book|write|explain|schedule|change|tell|plan|keep|actually|correct|remove|update|stop|don't|do not)\b/i
const noise =
  /^(?:[^\p{L}\p{N}]+|(\w)\1{3,}|(?:[bcdfghjklmnpqrstvwxz]{5,}\s*)+|(?:blah|lol|lmao|asdf|qwerty|haha|huh|idk|whatever|wtf|hmm|um|erm|uh)(?:\s+.*)?)$/iu
const banter =
  /^(?:hi|hello|hey|howdy|yo|morning|good (?:morning|evening|afternoon)|thank(?:s| you)(?: so much)?|cheers|cool|nice|awesome|ok(?:ay)?|great|goodbye|bye|how are you(?: doing)?|what's up)(?: there| friend| everyone| man| bro)?$/i
const stop =
  /\b(?:do not|don't|dont|never|without|stop|cancel (?:that|this|the request)|hold off|no (?:action|implementation|execution|booking|changes?)|just explain|only (?:explain|tell|show)|wait\b|withdraw (?:my )?(?:approval|permission|authorization))\b/i

const negativePermission =
  /\b(?:do not|don['’]?t|(?:are|is|was|were|has|would|have|should|did)n['’]?t|did not|didn't|didnt|have not|haven't|has not|not|never|no longer|no|without|withhold|withdraw|rescind|revoke|retract|cancel|deny|refuse|cannot|can't|won't)\b[^.;!?]{0,44}\b(?:authori[sz](?:e|ed|ing|ation)|approv(?:e|ed|ing|al)|consent(?:ed|ing)?|permission|clearance|allow(?:ed|ing)?|green light|go[- ]ahead)\b|\b(?:approval|permission|consent|authori[sz]ation)\b[^.;!?]{0,24}\b(?:withdrawn|revoked|denied|refused|withheld|rescinded|not (?:given|granted))\b|\byou (?:may not|must not|cannot|can't|shouldn't|should not|aren't to|are not to)\b/i
const reversal =
  /^(?:never ?mind|forget it|scratch that|no|actually)[,.!?;:]*$/i
const revised =
  /^(?:(?:please|just|actually|now|instead|then|could you|can you)\s+)*(?:undo|restore|reinstate|add|put|bring|include|reconsider|drop|remove|replace|change|use|switch|keep|compare|instead)\b/i
const otherWork =
  /\b(?:compare|draft|show|write|prepare|generate|create|explain|remove|drop|replace|change|revise|restore|put|keep|add|use|give|tell|help|schedule|book|send|check|track|find|need|want|try|plan|cost|price|charge|offer|sell|teach|which|when|where|why (?:does|did|is)|what time|how (?:much|many|do|to)|my|our)\b/i
// A question form alone is weak evidence of a request. Preserve domain
// questions or embedded requests even if the speaker expresses frustration.
function rhetorical(s) {
  return (
    /^(?:why|how|what|are|is|do|did|have|can|could|would|who|don’t|don't)\b/.test(
      s,
    ) &&
    /\b(?:you|your|you're|this answer|this response)\b/.test(s) &&
    !otherWork.test(s) &&
    ((negative.test(s) &&
      /\b(?:you(?:'re| are| be| being)?|your (?:answer|response|explanation|reply)|this (?:answer|response)|such|that)\b/.test(
        s,
      ) &&
      !/\b(?:for|about|with|from|on|to|of)\s+(?:the|a|an|that|these|those)\b/.test(
        s,
      )) ||
      /\b(?:even|ever|really|actually)\s+(?:listen|understand|think|read|know|pay attention)(?: at all| to me| anymore)?$/.test(
        s,
      ))
  )
}

function aside(clause) {
  const s = clause
    .replace(/[’]/g, "'")
    .replace(/^[\s,!?;.:]+|[.,!?:;\s]+$/g, '')
    .toLowerCase()
    .replace(
      /^(?:(?:seriously|wow|honestly|come on|listen|okay|well|hey|bro|dude|man)[,!: ]+)+/,
      '',
    )
  if (!s) return 'noise'
  if (banter.test(s)) return 'banter'
  // An ability challenge without an object is conversational feedback.
  // A supplied object keeps the question eligible for domain resolution.
  if (
    /^(?:why (?:can't|can’t|don't|won't)|(?:do|did|can|could|will|would|are)) you (?:really |even |actually |seriously |still |ever )*(?:know (?:how to )?|able to )?(?:listen(?:ing)?|think(?:ing)?|read(?:ing)?|understand(?:ing)?|pay(?:ing)? attention|process(?:ing)?|comprehend(?:ing)?)(?: to me| at all| anymore| or what| anything)?$/.test(
      s,
    )
  )
    return 'feedback'
  if (rhetorical(s)) return 'hostility'
  if (negativePermission.test(s) || task.test(s) || revised.test(s)) return
  if (
    /^(?:shut up|fuck (?:off|you)|go away|asshole|idiot|moron|jerk|loser|clown|fool|imbecile|prick|bastard|bitch|piece of shit)$/.test(
      s,
    )
  )
    return 'hostility'
  if (negative.test(s)) {
    if (
      /^(?:(?:hey|hey there|man|bro|just|wow|honestly) )*(?:you(?:'re| are)?|u|ur|such a)\b/.test(
        s,
      )
    )
      return 'hostility'
    if (
      (/^(?:this|that|it|your|the (?:answer|reply|explanation|response)|these|those|another|i (?:hate|am frustrated)|i'm frustrated)\b/.test(
        s,
      ) &&
        !/\b(?:my|our|project|goal|customers?|clients?)\b/.test(s)) ||
      s.split(/\s+/).length <= 3
    )
      return 'feedback'
  }
  if (noise.test(s)) return 'noise'
}

export function interpretTurn(input) {
  const source = String(input ?? '')
  const raw = source.trim()
  const spans = []
  let cursor = source.length - source.trimStart().length
  // Leave structured samples and verbatim payloads for their owner.
  const structured =
    /\x60{3}|^\s*[{[]|(?:^|\n)\s*[\w -]{1,30}:\s+\S|(?:^|\n)\s*(?:-|\d+[.)])\s/m.test(
      raw,
    )
  const kept = [],
    removed = []
  const chunks = raw.split(
    /(?<=[.!?;])\s+|\n+|(?:,\s*|\s+[-–—]\s+)(?=(?:but |now |please |just )*(?:how|what|when|can|could|give|tell|help|show|compare|try|what's|i need|i want|do not|don't|book|actually|explain|add|remove|drop|restore|bring|put|reinstate|undo|revise|keep|change|replace|use|why|where|which|would|will|i (?:run|own|have|manage|work|never))\b)/i,
  )
  for (const [i, clause] of chunks.entries()) {
    const start = source.indexOf(clause, cursor)
    const end = start + clause.length
    cursor = end
    const restart =
      !structured &&
      reversal.test(clause.trim()) &&
      revised.test(chunks[i + 1] || '')
    const kind = restart ? 'restart' : aside(clause)
    const active = !kind || (structured && chunks.length > 1)
    spans.push({ start, end, kind: active ? 'content' : kind, active })
    if (!active) removed.push(kind)
    else kept.push(clause)
  }
  const text = removed.length
    ? kept
        .join(' ')
        .replace(/^(?:but|anyway)\s+/i, '')
        .trim()
    : raw
  const lower = text.replace(/[’]/g, "'").toLowerCase()
  const denied = negativePermission.test(lower)
  const withdrawal = denied || stop.test(lower)
  const act = !text
    ? removed.find((x) => x !== 'banter') || 'banter'
    : withdrawal
      ? 'withdrawal'
      : /^(?:please )?(?:actually|instead|rather|correction|no[ ,]|i meant|change|correct|revise|replace|remove|forget|drop|switch|scratch|undo|restore|reinstate|bring|put|add)\b/.test(
            lower,
          )
        ? 'correction'
        : /^(?:what about|how about|and|also|then|what if|the other|remind me|same|again|this time)\b/.test(
              lower,
            )
          ? 'followup'
          : /^(?:yes|proceed|confirmed?|i (?:approve|authorize)|go ahead)\b/.test(
                lower,
              )
            ? 'authorization'
            : /^(?:who|where|when|why|how|what|which|is|do|does|can|could|would|will)\b|\?$/.test(
                  lower,
                )
              ? 'question'
              : task.test(text)
                ? 'request'
                : 'statement'
  return {
    schema,
    spans,
    denied,
    text,
    act,
    tone: emphasis.test(raw) ? 'emphatic' : removed[0] || 'neutral',
    withdrawal,
    evidence: kept,
  }
}
