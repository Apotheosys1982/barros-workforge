import { articles, cycle, findArticle } from './books.js'
import { esc as e } from './board.js'

export function turns(a) {
  const d = a.dialogue
  return [
    [d.stage, 'Start with the situation', d.ask, d.reply, d.why],
    [
      a.case ? 'Conceive' : 'Iterate',
      a.case
        ? 'Give the assistant something real to work with'
        : 'Steer the next reply',
      d.follow,
      d.revision,
      d.lesson,
    ],
    ...(a.case || []),
  ]
}
const writtenTurn = ([stage, heading, ask, reply, note]) =>
  [
    stage + ' · ' + heading,
    'You\n' + ask,
    'Example reply\n' + reply,
    note,
  ].join('\n\n')

export function transcript(a) {
  return [
    a.title,
    a.dialogue.goal,
    'Fictional conversations · authored examples · no external action.',
    ...turns(a).map(writtenTurn),
    ...(a.sections || []).map(([heading, text]) => heading + '\n' + text),
    ...(a.branches || []).flatMap((b) => [
      b.title,
      b.intro,
      ...b.turns.map(writtenTurn),
      b.check,
    ]),
    'Use it elsewhere\n' + a.dialogue.transfer,
    a.dialogue.applied,
    ...(a.portable ? ['Portable prompt\n' + a.portable] : []),
  ].join('\n\n')
}
export function transferBrief(a) {
  const d = a.dialogue
  if (a.portable) return a.portable
  return [
    'Help me apply this method to my own situation. ' + d.goal,
    'First ask me what I want to achieve and which constraints matter. Use only information I choose to provide. Do not assume access to files or perform any outside action.',
    'Here is a fictional example for context. Keep it separate from my facts.',
    d.ask,
    d.reply,
    'Follow-up',
    d.follow,
    d.revision,
    'Explain your reasoning about the result using this principle.',
    d.lesson,
    'After I answer, give me a concrete draft, how to check it and what I can change.',
  ].join('\n\n')
}
const tools = (id, q, caption) =>
  `<div class="talk-actions"><button data-example="${e(q)}">Try in chat</button><button data-copy="${id}">${caption}</button></div>`
// The conversation and the optional examples have separate continuation paths.
// The reader can take any turn into chat. Only an explicit Send submits it.
function exchange(row, anchor, promptId, caption, title, worked = false) {
  const [, , q, r, note] = row
  return `<section class="turn" id="${anchor}">
    ${title}
    <div class="talk-label">You</div><pre class="spoken" id="${promptId}">${e(q)}</pre>
    <div class="talk-label">Example reply</div><div class="response" ${worked ? 'id="worked"' : ''}>${e(r)}</div>
    <p>${e(note)}</p>
    ${tools(promptId, q, caption)}
  </section>`
}
// Both drawings use the same values and only change the axis origin.
function compareLengths({ values, baselines, caption }) {
  const maximum = Math.max(...values)
  return `<figure class="scale-comparison">
    ${baselines
      .map(
        (base) => `<div>
      <strong>Scale from ${base} to ${maximum}</strong>
      <svg viewBox="0 0 268 87" aria-hidden="true">
      ${values.map((value, i) => `<rect x="0" y="${i * 42 + 4}" width="${(216 * (value - base)) / (maximum - base)}" height="28" rx="2" fill="var(--solid)"></rect><text x="264" y="${i * 42 + 24}" text-anchor="end" fill="currentColor">${value}</text>`).join('')}
      </svg>
      <span>Visible lengths of ${values.map((v) => v - base).join(' and ')} units</span>
    </div>`,
      )
      .join('')}
    <figcaption>${e(caption)}</figcaption>
    </figure>`
}

function illustrations(a) {
  return a.branches
    .map(
      (b, i) => `<section id="branch-${i}" class="branch">
      <h2>${e(b.title)}</h2>
      <p>${e(b.intro)}</p>
      ${b.turns
        .map((row, j) =>
          exchange(
            row,
            'branch-' + i + '-' + j,
            'example-' + i + '-' + j,
            j ? 'Copy follow-up' : 'Copy prompt',
            '<h3>' + e(row[1]) + '</h3>',
          ),
        )
        .join('')}
      ${b.scales ? compareLengths(b.scales) : ''}
      ${b.download === 'friday' ? '<button type="button" data-read="friday">Download the example · Status update HTML</button>' : ''}
      <p class="check-note"><strong>How to check it</strong> ${e(b.check)}</p>
    </section>`,
    )
    .join('')
}
function fundamentals(a) {
  const first = !!a.case
  const [open, ...rest] = turns(a)
  const d = a.dialogue
  const chapter = a.sections
    .map(
      ([heading, text], i) =>
        `<section id="learn-${i}"><h2>${e(heading)}</h2><p>${e(text)}</p></section>`,
    )
    .join('')
  const index = `<nav aria-label="In this chapter" class="chapter-index">
      <button data-to="learn-0">${e(a.sections[0][0])}</button>
      <button data-to="directions">${first ? 'Other starting points' : 'Add a reviewer'}</button>
      <button data-to="transfer">Portable prompt</button><button data-to="cycle-map">How it fits</button>
      ${!first ? '<button data-to="field-example">From text to a tool</button>' : ''}
    </nav>`
  return `<p class="lead-skill">${e(d.goal)}</p>
    <div class="conversation-case">
      ${exchange(
        open,
        'step-0',
        first ? 'exact' : 'turn-0',
        'Copy prompt',
        '',
        first,
      )}
      ${first ? '' : '<button data-read="roles">Save editor and reviewer instructions · Text</button>'}
      ${
        first
          ? '<p>The same opening could lead you to understand a difficult subject, test a business idea or build a tool. In this example you want to teach someone else. Notice how you change the assistant’s advice as you learn what matters.</p>'
          : '<p>Open the saved text file. Give the first instruction to your writing assistant and the second to a separate reviewer. You can paste each into a fresh conversation, then supply the relevant task. Both instructions are shown in this chapter. Downloading the file creates no accounts and changes no settings.</p>'
      }
      <p class="case-note">These are written examples. Try in chat opens an editable message. With Local AI off, WorkForge explains examples and runs supported tasks. Use the portable prompt for an open conversation in the assistant you choose.</p>
      ${index}
      ${rest
        .map((row, j) =>
          exchange(
            row,
            'step-' + (j + 1),
            first && !j ? 'revised' : 'turn-' + (j + 1),
            j ? 'Copy follow-up' : 'Copy revision',
            '<h2>' + e(row[1]) + '</h2>',
          ),
        )
        .join('')}
    </div>
    ${first ? '<button data-read="restart">Save the example handoff · Text</button><button data-read="draft-rule">Save the revised message and writing rule · Text</button><p>Open the files side by side. The message is what you made. The rule is how you want to work next time. The handoff is where to resume. <a href="#WF-M01">Turn that rule into two reusable assistant roles →</a></p>' : ''}
    ${chapter}
    <nav id="directions" class="directions" aria-label="Explore other conversations">
      <h2>Other directions you could take</h2>
      ${a.branches.map((b, i) => '<button data-to="branch-' + i + '">' + e(b.title) + ' →</button>').join('')}
    </nav>
    ${illustrations(a)}
    <section id="transfer">
      <h2>Try your own idea</h2>
      <p>${first ? 'Start with one detail that matters to you. If you’d like the assistant to lead with questions, take this prompt to a new conversation.' : 'Adapt the editor’s job to your own projects. Keep the checks that matter to you and change the audience or format. Here is the complete reusable instruction.'}</p>
      <pre id="portable-request">${e(a.portable)}</pre>
      <div class="talk-actions"><button data-copy="portable-request">Copy prompt</button><button data-read="portable">Save brief for another AI</button></div>
      <p>Open the text file and paste its contents into your chosen chat. Add a situation in your own words. Share only what you intend that service to receive. You can decline a suggestion or change the objective entirely.</p>
      <h3>${first ? 'When you already know what to ask' : 'Ask for a draft in a different setting'}</h3>
      <pre id="transfer-request">${e(d.transfer)}</pre>
      <div class="reply">${e(d.applied)}</div>
      ${tools('transfer-request', d.transfer, 'Copy new example')}
      <p>${first ? 'The opening question helped uncover a missing detail. Here you already know what trips you up and can compare approaches immediately. Try the smaller change before committing to a bigger plan.' : 'Check both the gap of six and the commitment. Asking about availability leaves you free to decide whether to book. Further down, see how this same request could become a local tool.'}</p>
      <button data-read="conversation">Download the annotated conversations · Text</button>
    </section>
    <section class="journey" id="cycle-map">
      <h2>How ideas turn into work</h2>
      <p>${first ? 'A single question might be enough. When a project grows, you can call in a specialist, ask a different person to check the work and save what you learned. The phone guide grew from a conversation into a reusable writing rule. You can use the rule yourself, give it to an editor or ask a reviewer to challenge the draft. The links below explain these choices.' : 'A prompt can grow with the task. You may want advice, a document or instructions another agent can carry out. You decide what to keep and who may act. Return to the conversation whenever new information changes the job.'}</p>
      ${cycleLinks(d.stage)}
      <p>For a recurring job, <a href="#environment">set up a personal AI workspace</a>. Keep a dated copy of the goal, key decisions and open questions. A <a href="#WF-M29">harness</a> defines how a tool may act and how it recovers. A <a href="#WF-M23">graph</a> shows which work depends on earlier results.</p>
    </section>`
}
function cycleLinks(stage) {
  return (
    '<ol>' +
    cycle
      .map(
        ([s, p, id]) =>
          '<li' +
          (s === stage ? ' class="here"' : '') +
          '><a href="#' +
          id +
          '">' +
          e(s) +
          '</a><span>' +
          e(p) +
          '</span></li>',
      )
      .join('') +
    '</ol>'
  )
}
export function story(a) {
  if (a.branches) return fundamentals(a)
  const d = a.dialogue
  const exchanges = turns(a)
    .map(([, heading, q, r, note], i) => {
      const id = 'turn-' + i
      return `<section class="turn" id="step-${i}">
        ${i ? '<h2>' + e(heading) + '</h2>' : '<p>' + e(note) + '</p>'}
        <div class="talk-label">You</div><pre class="spoken" id="${id}">${e(q)}</pre>
        ${tools(id, q, i ? 'Copy revision' : 'Copy prompt')}
        <div class="talk-label">Example reply</div><div class="response">${e(r)}</div>
        ${i ? '<p>' + e(note) + '</p>' : ''}
      </section>`
    })
    .join('')
  const mainStage = cycle.find((x) => x[0] === d.stage)
  const following = cycle[(cycle.indexOf(mainStage) + 1) % cycle.length]
  return `<p class="lead-skill">${e(d.goal)}</p>
 <div class="chapter-index"><button data-to="cycle-map">How it fits</button><button data-to="field-example">More examples</button><button data-to="transfer">Adapt it</button>${a.id === 'B04-01' ? '<button type="button" data-to="choose-brief">Dashboard and spreadsheet prompts</button>' : ''}</div>
 <div class="conversation-case">${exchanges}</div>
 <p class="case-note">These are complete fictional exchanges. Try in chat lets you edit the message before sending it to WorkForge. With Local AI off, the guide explains examples and runs supported calculations. For an open-ended conversation, take the brief to an assistant of your choice.</p>
 <div class="talk-actions"><button data-read="conversation">Save conversation · Text</button><button data-read="portable">Save brief for another AI</button></div>
 <h2 id="transfer">Make it your own</h2>
 <p>Keep the instruction that made the reply useful. Replace the people, information and decision with your own example. Start a fresh chat when you switch projects.</p>
 <pre id="transfer-request">${e(d.transfer)}</pre>${tools('transfer-request', d.transfer, 'Copy new example')}
 <h3>A worked response</h3><div class="response">${e(d.applied)}</div>
 <section class="journey" id="cycle-map"><h2>How this fits into your work</h2>
 <p>${e(mainStage[1] + ' From here, you can ' + following[0].toLowerCase() + '. ' + following[1])}</p>
 ${cycleLinks(d.stage)}
 <a class="related" href="#B01-01">See how a conversation can take different directions →</a>
 </section>`
}
export function onwards(a) {
  const next = articles[articles.indexOf(a) + 1] || articles[0]
  return `<nav class="onwards" aria-label="Continue reading"><small>Continue reading</small><a href="#${next.id}">${e(next.title)} →</a><p>${e(next.dialogue.goal)}</p></nav>`
}
export function grounding() {
  return `<h2>Ask about the evidence behind a claim</h2><p>Ask an assistant to separate the printed text from what it inferred. This stops a delivery date from becoming an invented identity in your summary.</p>
 <pre id="signature">Using only this note, tell me who signed in one sentence. “Carton received Tuesday.” If the signer is missing, ask for evidence.</pre>
 ${tools('signature', 'Using only this note, tell me who signed in one sentence. “Carton received Tuesday.” If the signer is missing, ask for evidence.', 'Copy request')}
 <p>The note does not identify the signer, so please provide the signed receipt.</p><p>Now provide the new evidence in the same conversation.</p>
 <pre id="signed">The note says “Carton received Tuesday. Signed by the warehouse lead.” Who signed?</pre>
 ${tools('signed', 'The note says “Carton received Tuesday. Signed by the warehouse lead.” Who signed?', 'Copy follow-up')}
 <p>The note identifies the warehouse lead as the signer. It still gives no personal name. A changed answer is justified here because the source changed.</p>`
}

// Prompt suggestions are editable. Only the ordinary composer sends a message.
export function continueReading(id, t) {
  const a = findArticle(id)
  if (!a?.dialogue) return ''
  const paths = [
    ['step-', turns(a)],
    ...(a.branches || []).map((b, i) => ['branch-' + i + '-', b.turns]),
  ]
  const [prefix, rows] =
    paths.find(([, items]) => items.some((r) => r[2] === t.question)) ||
    paths[0]
  const i = rows.findIndex((r) => r[2] === t.question)
  const next = i < 0 ? null : rows[i + 1]
  const back =
    t.question === a.dialogue.transfer
      ? 'transfer'
      : i < 0
        ? 'step-0'
        : prefix + i
  return `<div class="return-lesson">${next ? '<button data-example="' + e(next[2]) + '">Try the follow-up · ' + e(next[1]) + '</button>' : ''}<button data-back="${back}">Return to the lesson</button></div>`
}
