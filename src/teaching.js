// Authored explanations only. Resolve the lesson before asking the executive for evidence.
const concepts = [
  [
    'WF-M01',
    /\b(?:what(?:'s| is| does)|define|explain|meaning of|describe) (?:an? |the |ai )?prompt\b(?! (?:should|do|would|can|to))|prompt mean\b/i,
    'A prompt is a message that tells an AI what you want it to do. Synthetic example · “Draft a two-line note for the supervisor. We ordered 10 and received 8. State the gap and ask for review. Do not send.” Check for two missing units.',
  ],
  [
    'B03-01',
    /\b(?:html|css|java\s?script|js)\b/i,
    'HTML gives the page its structure, such as a button. CSS controls its appearance, such as a green background. JavaScript gives it behavior. A click on Add one changes Packed from 2 to 3. If only the color changes, the calculation is still missing.',
  ],
  [
    'B06-02',
    /json[ -]?ld|linked data|social (?:card|preview)|open graph/i,
    'JSON-LD describes metadata for machines. A WebApplication can be named Desk Notes. Plain JSON carries values. JSON Schema specifies allowed fields and types. A validator checks a record against the schema. JSON-LD does not validate the numbers or create a social preview. Check the Open Graph and X image URLs separately.',
  ],
  [
    'B03-02',
    /\bjson\b|schema|validator/i,
    'JSON stores data such as {"count":2}. JSON Schema describes its required shape. A validator must run to reject an invalid type such as {"count":"two"}. A file that parses can still contain the wrong count. Restore a valid backup and compare the actual value.',
  ],
  [
    'B04-01',
    /\bgross\b|net (?:is |of )?(?:zero|0)|cancel (?:each|out)|offsetting|absolute (?:amount|difference)/i,
    'Net adds signed differences. In the cancellation test, A adds $50 because (12 − 10) × $25 = $50. B subtracts $50 because (0 − 5) × $10 = −$50. Net is $0. Gross exposure adds the absolute values, $50 + $50 = $100. Both rows need review.',
  ],
  [
    'B04-02',
    /denominator|win rate|divide by|open deals|closed deals/i,
    'The denominator is the group you divide by. One win and one loss give 1 ÷ 2 = 50% of closed deals. Including one open deal gives 1 ÷ 3 = 33.33% of all deals. With no closed deals the closed rate is Unknown, not zero.',
  ],
  [
    'B04-04',
    /pending (?:cash|income|receipt)|cash (?:and|vs)|forecast/i,
    'Pending money has not arrived. Count $80 received minus $90 spent for −$10 cash. Add the pending $35 once for a +$25 forecast. When it arrives, move it to received and remove it from pending.',
  ],
  [
    'B04-03',
    /at the boundary|inclusive threshold|strict threshold/i,
    'Over 30 means greater than 30. Exactly 30 does not qualify until you include equality. Changing the rule changes the flagged rows, not the mean.',
  ],
]
export function instruction(q, a, prior) {
  if (!a) return
  const at = a.id,
    w = a.workedExample,
    g = a.tryWithGuidance
  const here = (text) => ({ id: at, text })
  if (
    /what (?:is|are) (?:a |an )?(?:planet|weather|capital)|weather forecast|lottery|football score/i.test(
      q,
    )
  )
    return here('I cannot verify that from the instructional library.')
  if (
    /exact (?:prompt|request|instruction)|(?:what|which).{0,24}(?:paste|type|copy)|(?:show|give|copy|repeat|see).{0,24}(?:prompt|request|instruction)|prompt verbatim/i.test(
      q,
    ) &&
    !/what is a prompt|define a prompt/i.test(q)
  )
    return here(
      /revis|second|follow.up/i.test(q) ? g.walkthrough : w.fullCopyReadyPrompt,
    )
  if (
    /expected (?:output|result|return)|what.{0,30}(?:expect|should (?:i see|i get|it return|the result|the answer|my output|appear|come)|look like)|correct (?:answer|output)/i.test(
      q,
    ) &&
    !/click|type|do first|do next/i.test(q)
  )
    return here(
      'Synthetic example · ' +
        (/revis|second|after|new version/i.test(q)
          ? g.expectedResult
          : w.expectedOutput) +
        '\nCheck · ' +
        a.oracle,
    )
  if (
    /(?:save|open|run|download|create|local|offline|without|no coding|\.txt).{0,45}(?:file|html|coding|agent|assistant|offline|locally|download)|(?:file|html).{0,35}(?:save|open|local|offline|download|\.txt)/i.test(
      q,
    )
  )
    return here(
      'Without a coding assistant, open Build and choose ' +
        (w.artifact !== 'text'
          ? 'Original HTML'
          : a.book === 'B06'
            ? 'the original reference files'
            : 'Download example under Observe') +
        '. Find the file in Downloads. Open a supplied .html file with a browser. For reviewed code use a plain-text editor, remove Markdown fences and save as demo.html, not demo.html.txt. Never run unknown code. Reopen offline and check the example. A supplied file is reference study only.',
    )
  if (
    /(?:do i|click|choose|press|action|step|start|begin|where).{0,20}first|first (?:step|action|click|button)|how (?:can|do|should) i (?:get )?(?:start|begin)|which button|where.{0,12}click/i.test(
      q,
    ) &&
    !/first.time|first draft|first version|first name/i.test(q)
  )
    return here(
      'First, open Observe and choose Copy prompt. Read the supplied facts before pasting into an approved assistant. Without one, compare the authored example below the button.',
    )
  if (
    /what.{0,14}next|next step|after (?:that|this|copy|paste)|how.{0,14}revis/i.test(
      q,
    )
  )
    return here(
      'Keep the first result. Choose Load revision, then Copy my draft. Ask for a second output and check this change · ' +
        g.expectedResult,
    )
  if (/recover|restore|undo|troubleshoot|doesn.t work|went wrong/i.test(q))
    return here(
      'Choose Restore example to reset the prompt. ' +
        w.exportRecoveryOrJustification +
        ' Check the result against the original · ' +
        w.expectedOutput,
    )
  for (const [id, re, text] of concepts) if (re.test(q)) {
    const limits = /fixture|assess|proficien|complete flag/i.test(q)
      ? ' Fixture checks cover the supplied data and configuration only. Human proficiency remains unassessed. Verify the changed case independently.' : ''
    return {id,text:text+limits}
  }
  if (
    /how.{0,25}(verify|test|check|teach)|prove (it|this)|know.{0,14}(right|correct)|verification mean/i.test(
      q,
    )
  )
    return here(
      'Predict a result without using the assistant’s answer. ' +
        a.oracle +
        ' Ask someone to repeat the test with a changed input and explain any difference. A correct sample alone cannot prove proficiency.',
    )
  if (
    /show (?:me )?(?:an? |another )?example|worked example|give (?:me )?an example/i.test(
      q,
    )
  )
    return here(
      'Synthetic example · ' +
        w.fullCopyReadyPrompt +
        '\nReference · ' +
        w.expectedOutput,
    )
  if (
    /why (?:does (?:it|this)|is (?:it|this)|that|so)|explain (?:this|that)|what does (?:this|that) mean|in simpler words/i.test(
      q,
    )
  )
    return here(a.plainLanguageSummary + ' ' + a.oracle)
}
