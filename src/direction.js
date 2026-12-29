// A learner reports observations. Completeness never certifies their origin or skill.
const fields = [
  ['request', 'Your original AI instruction'],
  ['first', 'First result or filename and observed behavior'],
  ['revision', 'Your follow-up instruction'],
  ['second', 'Revised result or filename and observed behavior'],
  ['prediction', 'Your expected result on a new test input'],
  ['observation', 'Observed result and how you verified it'],
  ['reason', 'Explain the difference, including any failure or help received'],
]
export function evidence(data) {
  const missing = fields
    .filter(([k]) => !data[k]?.trim())
    .map(([, label]) => label)
  const claimed = data.mode === 'reported'
  if (!claimed)
    return 'Reference study only. No learner-directed AI run recorded.'
  if (missing.length) return 'Missing evidence · ' + missing.join(' · ')
  if (data.request.trim() === data.revision.trim())
    return 'Identify a distinct follow-up instruction.'
  return 'Self-reported comparison only. Independent observation and transfer pending.'
}
export function worksheet() {
  return `<section class="direction"><h3>Compare your two outputs</h3><p>Use only fictional material. WorkForge never opens your code or contacts another service. Save your notes before leaving. Manual edits to a sample do not count as directing an assistant.</p>
 <label>What did you do?<select data-proof="mode"><option value="reference">Studied an authored example</option><option value="reported">Directed an AI tool myself</option></select></label>
 ${fields.map(([k, label]) => '<label>' + label + '<textarea rows="2" maxlength="6000" data-proof="' + k + '"></textarea></label>').join('')}
 <p role="status" id="proof-status"></p></section>`
}
export function bindEvidence(root, previous = {}) {
  const inputs = [...root.querySelectorAll('[data-proof]')]
  const read = () =>
    Object.fromEntries(inputs.map((el) => [el.dataset.proof, el.value]))
  function update() {
    for (const el of inputs.slice(1))
      el.closest('label').hidden = inputs[0].value !== 'reported'
    root.querySelector('#proof-status').textContent = evidence(read())
  }
  for (const el of inputs) {
    el.value = previous[el.dataset.proof] ?? el.value
    el.oninput = update
  }
  update()
  return read
}
