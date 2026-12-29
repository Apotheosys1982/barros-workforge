import bundle from './samples/inventory.bundle?url'
import net1 from './samples/net1.png'
import net2 from './samples/net2.png'
import { esc } from './board.js'

const foundations = {
  'B01-01': [
    'Read only what the note says',
    'Underline “received Tuesday”. That establishes an event and a day. It does not identify the person. A likely job title is still a guess.',
    'Ask the assistant to separate the event from the identity. A request for a signed receipt is a useful result. Add the signature line and check that only the identity changes.',
    'Cover the day instead. Ask when it arrived. A trustworthy response now asks for the date.',
  ],
  'WF-M01': [
    'Give each line a job',
    'The supervisor needs to know what happened, what it changes and what decision you need. Ordered is the target. Received is what you can count. The missing quantity is the difference.',
    'Circle 10 and 8 in your message. Before sending it to a chat, write 10 − 8 = 2 on paper. Compare the draft line by line. Remove any invented delivery promise.',
    'Ask for the same facts as one sentence. Does the gap stay two, and does the supervisor still make the decision?',
  ],
  'WF-M02': [
    'Translate a word into a rule',
    '“Before” excludes the cutoff itself. Filter out assigned jobs first, then compare times. C is early but already assigned. B is exactly noon. Only A remains.',
    'Ask for a two-column list. If B appears, ask which word authorized including noon. Revise the requirement to include equality and look for B after A.',
    'Move B one minute later. Predict which rows disappear under both rules.',
  ],
  'WF-M03': [
    'Identify who can change a rule',
    'A signed instruction and an unsigned suggestion disagree. Being more recent would not by itself make the suggestion binding. Start a new chat with the amount, both sources and a rule for resolving the conflict.',
    'The signed threshold is $400. The $420 request exceeds it by $20. Require the answer to name r2 so a colleague can check the decision. Review is not payment.',
    'Remove the signed version. Ask the assistant to identify the missing authority before it chooses a threshold.',
  ],
  'WF-M04': [
    'Read the expansion aloud',
    'A macro is shorthand for a longer instruction. Capital letters show where words start. Semicolons separate tasks. Neither makes the assistant understand a shortcut it has never seen.',
    'Ask for a plain expansion beside each unit. Match “count” to the task, “omit names” to privacy and “draft only” to authority. Keep both limits when you change the object.',
    'Remove OmitNames in a copy. Ask the assistant to identify the lost constraint before accepting the shortcut.',
  ],
  'WF-M05': [
    'Test the trigger in a harmless place',
    'A typing shortcut replaces text before an assistant sees it. A common trigger such as day can rewrite an ordinary sentence. Ask an assistant to propose an unlikely sequence and explain a collision.',
    'In an empty note, write “today is a busy day”. Compare with a proposed replacement. If you deliberately configure the shortcut, test it in that note first. No chat or message needs to be sent.',
    'Check punctuation, undo and ordinary words. Record what actually expanded on your device. A written plan alone cannot prove it worked.',
  ],
  'WF-M06': [
    'Check the available commands',
    'An instruction can describe a wish. A registry lists what this particular tool actually exposes. Read the names character by character. A familiar sounding verb is insufficient.',
    'Give the assistant the two permitted names and ask it to classify the request. InvoiceCheck has no matching entry. ShowCount does, but a match only permits the explanation requested here.',
    'Replace the registry with an empty list. A claim that the operation ran is evidence of a failure.',
  ],
  'WF-M07': [
    'Stop before counting twice',
    'First extract identifiers in order, including duplicates. Next compare that list with the unique identifiers. Three entries and two unique keys means one record could be double-counted.',
    'Ask for the stopping reason before the total. Correct the second key at the source and run the same request again. Only B2 is due.',
    'Move the repeated key to the last position. The stop condition should still work.',
  ],
  'B03-01': [
    'Follow one click through the page',
    'A file ending in .html can hold the complete page. A browser reads its elements, applies style rules and runs the behavior. The number you see is a view of a stored value. A green button can look right without changing that value.',
    'Ask a coding assistant for a complete file. Find the starting number, the click handler and the line that updates the screen. Then request Undo. It needs to remember the previous count before adding one.',
    'Add twice, undo once, then reset. If Reset returns to your last edit instead of 2, ask for an immutable starting value and repeat after reopening.',
  ],
  'B03-02': [
    'Separate a file from a running tab',
    'The tab holds temporary state. The downloaded HTML holds the program. A saved JSON backup holds a particular count. Changing one does not rewrite the other two.',
    'Download a backup at 3. Open it as text. The row contains a quoted decimal string. Compare its version and kind to the contract below. Ask for a check that validates every field before replacing the current state.',
    'At 5, import the wrong version. If the screen loses 5 even briefly, ask for validation before mutation. Reopen the good backup to prove recovery.',
  ],
  'B04-01': [
    'Find what the total conceals',
    'Subtract ordered units from billed units first. Multiply that signed difference by unit price. A negative value offsets a positive value in the net. Taking the absolute value of each row before summing measures the size of all discrepancies.',
    'Set A billed to 12 and B billed to 0. Compute 2 × $25 and −5 × $10. Both rows require attention even though $50 minus $50 is zero. Ask for both totals so a reviewer can see why.',
    'Blank the price. A missing price is not a zero price. Require the assistant to hide both totals and identify the invalid entry.',
  ],
  'B04-02': [
    'Choose who belongs in the rate',
    'A denominator is the population behind a fraction. Among completed decisions only, one win and one loss give one out of two. Across all opportunities the open deal makes it one out of three.',
    'Ask the assistant to label both populations beside the percentages. Check 1 ÷ 2 × 100 = 50% and 1 ÷ 3 × 100 ≈ 33.33%. Neither answers both questions.',
    'Make all deals open. The closed rate has no denominator and cannot be zero. One loss with no wins gives a real zero.',
  ],
  'B04-03': [
    'Separate the average from an alert',
    'Exclude the closed ticket first. The two open waits sum to 60 minutes. Divide by two for 30 minutes. B alone exceeds 30, even though the mean does not.',
    'Change B to 30. The mean becomes 25. Ask for a switch between “over” and “at least”. It changes whether B is flagged without changing the two waits.',
    'Reopen a backup with equality enabled. Check both the threshold label and the flagged IDs. A saved number alone cannot recover a policy.',
  ],
  'B04-04': [
    'Keep a promise out of the cash balance',
    'The account begins with two receipts and one payment. Settled cash is $80 + $35 − $90 = $25. Suppose the second receipt is only promised. Cash available today falls to −$10.',
    'Ask the assistant for separate settled and forecast columns. The forecast adds $35 back once. Change the pending receipt to income and confirm that forecast stays $25 while cash rises to $25.',
    'Ask whether the company can spend the promised $35 today. A forecast cannot establish that the money arrived.',
  ],
}
const files =
  '<h3>From a reply to a local file</h3><ol><li>For the supplied example choose Original HTML below and find the file in Downloads. For your own build ask for one self-contained file. Keep the original reply.</li><li>For a plain text reply, copy only the HTML between the code fences. Use a plain-text editor, such as TextEdit in plain text mode. Save as first.html and check the name does not end in .txt. Save the revision as second.html.</li><li>Before running unfamiliar code, have a qualified person inspect it as text. Stop for unexplained connections, external scripts, credentials or real actions. Searching for one word cannot establish safety. Use the supplied example if review is unavailable.</li><li>Open a reviewed file with your desktop browser. On a phone, Files may only preview the text. Use the inline reference below if that happens. Check one result before touching anything. Refresh to distinguish initial values from saved state.</li><li>Give your assistant the exact failure, expected result and input. Request the complete corrected file. Keep both versions and repeat the same test before trying new data.</li></ol>'
const example = (s) => '<pre tabindex="0">' + esc(s) + '</pre>'
export function explainSteps(a) {
  const lesson = foundations[a.id]
  let html = lesson
    ? '<h3>' +
      lesson[0] +
      '</h3><p>' +
      lesson[1] +
      '</p><p>' +
      lesson[2] +
      '</p><p><b>Test the limit.</b> ' +
      lesson[3] +
      '</p>'
    : '<p><b>Before you ask</b> · Predict the effect of replacing “' +
      esc(a.tryWithGuidance.original) +
      '” with “' +
      esc(a.tryWithGuidance.change) +
      '”. Keep your prediction separate from the response.</p>'
  if (a.id === 'B03-01')
    html +=
      '<h3>Read a smaller version first</h3>' +
      example(
        '<button id="add">Add one</button>\n<output id="count">2</output>\n<style>button {background:green;color:white}</style>\n<script>\nlet packed = 2\ndocument.querySelector("#add").onclick = () => {\n  packed += 1\n  document.querySelector("#count").value = packed\n}\n</script>',
      ) +
      '<p>HTML names the button and output. CSS targets the button. JavaScript connects a click to two jobs, increasing packed and showing its value. Remove the last assignment and the stored value changes invisibly. This excerpt omits reset and validation. Check the full file for both.</p>'
  if (['B03-02', 'B06-02'].includes(a.id))
    html +=
      '<h3>Three uses of structured text</h3><p>JSON carries a record. In this independent example the count is a number.</p>' +
      example('{"count":2}') +
      '<p>JSON Schema describes which records are allowed. Supply the schema and the record to a validator. The validator should reject an empty object, −1 and the string "2". A valid record can still report the wrong count.</p>' +
      example(
        '{"type":"object","required":["count"],"properties":{"count":{"type":"integer","minimum":0}},"additionalProperties":false}',
      ) +
      '<p>JSON-LD describes an entity for another system. The context defines a vocabulary, the type identifies an application and name supplies its label. This metadata neither checks the count nor chooses the sharing image.</p>' +
      example(
        '{"@context":"https://schema.org","@type":"WebApplication","name":"Desk Notes"}',
      )
  if (a.id === 'B04-01')
    html +=
      '<h3>Same records, different answers</h3><p>Before the requested change, two flags are easy to overlook.</p><img width="640" style="max-width:100%;height:auto" src="' +
      net1 +
      '" alt="Original file. Two flags and a zero signed total."><p>After the revision, the same records expose $100 in differences.</p><img width="640" style="max-width:100%;height:auto" src="' +
      net2 +
      '" alt="Revised file. Two flags, zero signed total and $100 gross.">'
  return html + (a.workedExample.artifact !== 'text' ? files : '')
}
export function comparison(a, assets, control) {
  const ui = a.id === 'B06-01'
  return (
    '<h3>Compare two complete versions</h3><p>Make separate folders called first and second. Download every file in each group into its own folder using the displayed name. Open ' +
    (ui
      ? 'review.html. Tab to Inspect and press Enter. Only version two adds Clear sample. Check the announcement and focus after clearing.'
      : 'index.html. Inspect the source as text. Resolve the relative icon paths in each folder. Only version two adds preview.png, sharing tags and structured metadata. The example.org address is illustrative. A local file cannot prove a live sharing preview.') +
    '</p>' +
    [true, false]
      .map(
        (old) =>
          '<h4>' +
          (old ? 'Original' : 'Revised') +
          '</h4><div class="actions">' +
          (ui
            ? ['review.html']
            : assets.filter((n) => !old || n !== 'preview.png')
          )
            .map((n) => control('asset-' + (old ? 'old-' : '') + n, n))
            .join('') +
          '</div>',
      )
      .join('')
  )
}
export const gitLab =
  '<h3>Recover the exact revision</h3><p>A repository keeps successive snapshots. A branch can move. A commit ID names a specific snapshot. Download the <a download="inventory.bundle" href="' +
  bundle +
  '">fictional Git bundle</a> and attach it to a coding agent that can inspect local files. Use the complete prompt above. With Git installed, verify independently in a new folder beside the bundle. These Mac commands read the stored file without running project code.</p>' +
  example(
    'git clone --no-checkout inventory.bundle audit\ncd audit\ngit rev-parse Q2\ngit show Q2:items.txt\ngit show Q2:items.txt | shasum -a 256\ngit show Q3:items.txt',
  ) +
  '<p>Match the full Q2 ID to the pin before trusting the tag. Compare A then B against A then C. Hash the original bytes, including the last newline. Without Git, inspect the two lists in the supplied reference. Record live recovery as untested.</p>'
