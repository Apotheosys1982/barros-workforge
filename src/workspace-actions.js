// UI and coordinator consume the same finite set of local file operations.
// A role instruction is a draft for another conversation, never a tool grant.
export const outputs = [
  [
    'context',
    'Project instructions',
    'Keep your goal and limits together when you change assistants.',
    'WF-M20',
    'Prepare project instructions from my current work.',
  ],
  [
    'review',
    'Review request',
    'Give separate reviewers the same evidence. Compare their objections before choosing.',
    'WF-M34',
    'Prepare an independent review request for my current work.',
  ],
  [
    'work-order',
    'Work order',
    'Tell a specialist what to deliver, where to stop and what proof to return.',
    'WF-M12',
    'Prepare a work order from my current work.',
  ],
  [
    'check',
    'Verification plan',
    'Decide what to observe before you trust a result. Include a case that should fail.',
    'WF-M33',
    'Prepare a verification plan for my current work.',
  ],
  [
    'skill',
    'Reusable skill',
    'Turn a method into instructions you can reuse with different inputs.',
    'WF-M39',
    'Make a reusable skill from my current work.',
  ],
  [
    'resume',
    'Resume note',
    'Carry the current decision and open questions into a fresh conversation.',
    'WF-M03',
    'Prepare a resume note for my current work.',
  ],
]
export function requestedFile(q) {
  const prompt = q.trim().toLowerCase()
  const exact = outputs.find((r) => r[4].toLowerCase() === prompt)
  if (exact) return exact
  // Restrict implicit file selection to a creation request with a known output.
  // Additional constraints belong to discussion, not silent command arguments.
  const parts = prompt
    .replace(/[.,!?]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
  const verbs = new Set([
    'prepare',
    'show',
    'make',
    'build',
    'write',
    'draft',
    'produce',
    'create',
    'generate',
    'export',
    'give',
    'save',
    'compile',
    'turn',
  ])
  if (!parts.some((x) => verbs.has(x))) return
  const modifiers = new Set(
    'now okay ok alright then revised updated latest i could would can you please me us into for a an the this work from project my our that current of based on conversation discussion notes here so far using as existing it to these take'.split(
      ' ',
    ),
  )
  const names = new Map([
    ['independent review', 'review'],
    ['independent review request', 'review'],
    ['reusable instructions', 'skill'],
    ['context package', 'context'],
    ['handoff note', 'resume'],
    ['check plan', 'check'],
  ])
  for (const item of outputs) names.set(item[1].toLowerCase(), item[0])
  for (const [phrase, id] of names) {
    const chunks = (' ' + parts.join(' ') + ' ').split(' ' + phrase + ' ')
    if (chunks.length !== 2) continue
    if (
      !chunks
        .join(' ')
        .split(/\s+/)
        .every((x) => !x || verbs.has(x) || modifiers.has(x))
    )
      continue
    return outputs.find((o) => o[0] === id)
  }
}
