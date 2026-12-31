import { briefs } from './dashboard-briefs.js'
import { findArticle } from './books.js'
import { mount } from './portable.js'

const chapter = findArticle('B04-01')
export const ordersPrompt = chapter.workedExample.fullCopyReadyPrompt

// The same table scales to a full desktop document or a narrow reading column.
// Its container size, not the viewport, determines when cell labels replace the header.
const tableStyle = `
[data-artifact=orders] {
  container-type:inline-size;
  font-variant-numeric:tabular-nums;
  overflow-wrap:anywhere;
  line-height:1.5;
}
[data-artifact=orders] * {box-sizing:border-box;min-width:0}
[data-artifact=orders] p:first-child {color:var(--muted);margin-top:0;font-size:.94rem}
[data-artifact=orders] .tool-result {
  background:var(--soft);color:var(--ink);padding:.9rem 1rem;
  font-size:1rem;font-weight:600;line-height:1.7;border-radius:8px;
}
[data-artifact=orders] .tool-result span {display:inline-block}
[data-artifact=orders] .tool-result strong {
  display:inline-block;font-size:1.4rem;line-height:1.4;color:var(--accent);
}
[data-artifact=orders] table {
  width:100%;border-collapse:collapse;margin:1rem 0 1.5rem;text-align:left;
  font-size:.94rem;table-layout:fixed;
}
[data-artifact=orders] caption {text-align:left;font-weight:600;padding:.25rem 0}
[data-artifact=orders] :is(td,th) {padding:.65rem .45rem;border-bottom:1px solid var(--line)}
[data-artifact=orders] th {color:var(--muted);font-size:.84rem}
[data-artifact=orders] th:nth-child(5) {width:28%}
[data-artifact=orders] th:last-child {width:21%}
[data-artifact=orders] tr.flag {background:var(--warn-bg);color:var(--attention)}
[data-artifact=orders] output {display:block;white-space:pre-line;font-weight:550}
[data-artifact=orders] label {margin:0;font-size:.9rem;font-weight:550}
[data-artifact=orders] td span {display:none}
[data-artifact=orders] input {
  display:block;max-width:100%;width:100%;min-height:44px;margin-top:0;
  background:var(--paper);color:var(--ink);font:400 1rem/1.5 system-ui;
  padding:.45rem;border:1px solid var(--muted);border-radius:6px;
}
[data-artifact=orders] button {
  cursor:pointer;min-height:44px;border:1px solid var(--solid);border-radius:8px;margin:0;
  background:var(--solid);color:var(--on-solid);font:600 .9rem/1.3 system-ui;padding:.6rem .7rem;
}
[data-artifact=orders] button:disabled {
  background:var(--paper);color:var(--muted);border-color:var(--line);cursor:default;opacity:1;
}
[data-artifact=orders] :focus-visible {outline:3px solid var(--focus);outline-offset:3px}
[data-artifact=orders] .tool-bar {display:flex;align-items:center;flex-wrap:wrap;gap:.75rem}
[data-artifact=orders] .tool-bar label {flex-basis:100%}
[data-artifact=orders] .tool-bar input {margin-top:.4rem}
[data-artifact=orders] .tool-history {white-space:pre-wrap;font-size:.9rem;color:var(--muted)}
@container (max-width: 41rem) {
  [data-artifact=orders] :is(table,tbody,caption) {display:block;width:100%}
  [data-artifact=orders] thead {position:absolute;clip-path:inset(50%);width:1px;height:1px;overflow:hidden}
  [data-artifact=orders] tbody tr {
    display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:end;gap:.7rem;
    border-top:1px solid var(--line);padding:.85rem .5rem;
  }
  [data-artifact=orders] td {padding:0;border:0}
  [data-artifact=orders] td span {display:block;margin-bottom:.2rem}
  [data-artifact=orders] td button {width:100%}
  [data-artifact=orders] .tool-bar button {flex:1 1 10rem}
}
@container (max-width: 18rem) {
  [data-artifact=orders] tbody tr {grid-template-columns:1fr}
}
`

export function ordersHTML(revised = false) {
  // Never serialize the surrounding application, chat or uploaded files.
  // The exported renderer is identical to the one installed in the reading pane.
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>Order discrepancies · WorkForge</title>
<style>
:root {color-scheme:light dark;--canvas:#faf9f4;--ink:#10291f;--paper:#fffefa;--muted:#506259;--solid:#075739;--on-solid:#fff;--accent:#0b513b;--soft:#def4e9;--line:#cddbd1;--warn-bg:#fff0c9;--attention:#704603;--focus:#007856}
@media(prefers-color-scheme:dark) {
  :root {--canvas:#1b2420;--ink:#f1f8f4;--paper:#101614;--muted:#b6c7be;--solid:#79ddb1;--on-solid:#102e23;--accent:#79ddb1;--soft:#1d4033;--line:#364b42;--warn-bg:#3c2f13;--attention:#ffdda2;--focus:#91ecc4}
}
body {font:1rem/1.55 system-ui,sans-serif;color:var(--ink);background:var(--canvas);margin:0}
main {max-width:68rem;margin:auto;padding:clamp(1rem,4vw,3rem)}
small {color:var(--accent);font-weight:650;letter-spacing:.09em;text-transform:uppercase}
h1 {font:normal clamp(2.25rem,5vw,3.75rem)/1.05 Georgia,serif;letter-spacing:-.035em;margin:.6rem 0;overflow-wrap:anywhere}
p {max-width:70ch}
.portable {background:var(--paper);border:1px solid var(--line);padding:clamp(.75rem,2vw,1.6rem);border-radius:14px}
${tableStyle}
</style></head>
<body><main><small>WorkForge · Fictional orders</small><h1>Order discrepancies</h1>
<p>Edit a billed quantity to see the effect on the bill. A positive amount means an overcharge relative to the order. A negative amount reduces the bill. Each flagged row needs review.${revised ? ' Gross adds the size of every difference, even when the net is zero.' : ''}</p>
<div class="portable"></div>
<p>Save JSON backup keeps your changes in a separate file. Reopen this HTML file and select the saved file under Restore JSON to recover them. Restore original data returns to the sample and clears the review history.</p>
</main>
<script>(${mount.toString()})(document.querySelector('.portable'),'orders','B04-01',${revised === true})</script>
</body></html>`
}

const transfers = [
  [
    'Sales pipeline',
    'Use deals A won, B lost and C open. Show closed deals and win rate among closed deals. Exclude open deals from the denominator. Two deals closed, one won and the win rate is 50%. If all are open show “No closed deals”.',
  ],
  [
    'Inventory',
    'Use item A with 18 units expected and 14 counted and item B with 12 expected and 12 counted. Subtract expected from counted. Only A is short, by four units. Never reorder automatically.',
  ],
  [
    'Employee scheduling',
    'Use morning shift with 4 people required and 3 assigned, evening shift with 2 required and 3 assigned. Show each shortage separately from spare capacity. A net zero still leaves one morning position uncovered.',
  ],
  [
    'Customer support',
    'Use open requests A at 15 minutes and B at 55 minutes, plus closed C at 90 minutes. Average only open waits. Show 35 minutes and flag only B for exceeding 30 minutes. With no open requests show “No open requests”.',
  ],
  [
    'Financial reporting',
    'Use receipts of $80 and $35 and a payment of $90. Add receipts and subtract payments. Show $115 received, $90 paid and $25 net. Exclude pending payments and list them separately.',
  ],
  [
    'Project management',
    'Use tasks A finished on day 2, B due on day 3 and open, C due on day 6 and open. At the end of day 4, only B is overdue, by one day. Use a fixed report day rather than the computer clock.',
  ],
  [
    'Real estate transactions',
    'Use file A with a signed day 8 deadline and an unsigned day 10 proposal, file B with only a signed day 6 deadline. Show both original dates, flag A for review and leave day 8 in force. Do not approve changes or send messages.',
  ],
]

export function ordersLesson(e) {
  return `<style>${tableStyle}</style>
<button type="button" data-read="original" data-orders>Download dashboard.html</button>
<p>The file above is the complete working example. You can open it immediately or use the same request to make a new one with a coding assistant.</p>
<h3>From a conversation to a working page</h3>
<ol>
<li>Choose <b>Copy prompt</b> above. Paste that message into a chat with an assistant that writes code. The only records in it are fictional. Asking for one file keeps the design, data and behavior together.</li>
<li>Save the returned file as <b>dashboard.html</b>. If the reply is a block of code, copy the contents from <code>&lt;!doctype html&gt;</code> through <code>&lt;/html&gt;</code> into a plain text editor. Leave off the backticks and save with the .html extension.</li>
<li>Open the saved file in a browser that runs JavaScript. A phone’s file preview may show a static page. The revised working reference below runs in your current browser. A self-contained file works locally. If your team needs a common web address, decide who may see the data before choosing an approved host. Hosting the file alone still leaves each person editing a separate copy.</li>
<li>Changing A’s billed quantity from 100 to 12 replaces the 90 extra units with two. The total becomes +$50.00. Change it to 9 and the total becomes −$25.00. Restore original data returns to +$2,250.00.</li>
</ol>
<h3>Why this request produces a useful tool</h3>
<p>An executive dashboard summarizes the business. An analytical dashboard helps investigate a trend. This operational one points to a specific record someone can inspect now. The extra 90 units identify the size of a discrepancy. They do not establish why it happened.</p>
<p>A record is one row with the same named fields as every other row. Naming those fields prevents the assistant from treating 100 as a dollar amount. HTML supplies the table and its controls. CSS moves each label beside its value on a narrow screen. JavaScript reads each edit, rejects missing data and recalculates the summary. Using whole cents keeps the arithmetic exact.</p>
<h3>A follow-up if the generated page only looks right</h3>
<pre id="order-repair">${e('Keep the original sample. Recompute every total when I edit a field, without a submit button. With A billed 9, show one exception and −$25.00. With A billed 10, show three matches and $0.00. A blank is unknown, so hide the totals until the missing value is restored. Return the full corrected file.')}</pre>
<button class="outline" data-copy="order-repair">Copy follow-up</button>
`
}

export function ordersTransfers(e) {
  const menu = briefs.map(({ key, title }) =>
    `<button type="button" class="outline" data-to="brief-${key}">${e(title)}</button>`
  ).join('')
  const examples = briefs.map(({ key, title, file, prompt, result, change, changed, why }) =>
    `<h3 id="brief-${key}">${e(title)}</h3>
<pre id="request-${key}">${e(prompt)}</pre>
<button type="button" class="outline" data-copy="request-${key}">Copy ${e(title.toLowerCase())} request</button>
<p><b>Expected in ${e(file)}</b> · ${e(result)}</p>
<p>${e(change)} The display should become <b>${e(changed)}</b>.</p>
<p>${e(why)}</p>
<button type="button" class="outline" data-to="choose-brief">Choose another example</button>`
  ).join('')
  return `<h2 id="choose-brief">Direct a new dashboard build</h2>
<p>Start with a decision someone needs to make. The browser and spreadsheet requests below work in a fresh conversation. Pick any example to go straight to its full prompt and expected results.</p>
<div class="actions">${menu}<button type="button" class="outline" data-to="reuse-orders">Adapt the order dashboard</button></div>
<h3>Decide what the picture should tell you</h3>
<p>Describe a decision first. “What should our support lead pick up next?” calls for a sorted list of waiting tickets. “Did the wait improve each week?” needs a date on every observation and enough history to plot a trend. Asking for a line chart of a single current snapshot would invite a coding agent to invent history. Have the agent name any missing fields before it builds.</p>
<p>A table lets you find an exact record. Use bars with a common zero to compare sizes, or a line to follow the same measurement through time. Ask for the numbers and units beside the chart. If the visual disappeared, someone should still be able to decide what to do.</p>
<h3>Follow one edit through the application</h3>
<p>HTML gives a refund cell its label. CSS arranges it under its week on a phone. JavaScript reads your edit, validates the row, subtracts refunds from gross, then redraws the total and the bar from the same result. Keep the rows as structured data so sorting a table cannot change which week a sale belongs to. JSON can carry those rows between tools. JSON-LD describes the meaning of published data for other software and adds nothing to the arithmetic.</p>
<p>For a few bars, ask for plain HTML and CSS. When a design needs many scales or interactive series, a library such as Chart.js can draw them. Ask the agent to identify its version and license and include a permitted local copy for offline use. A chart that calls a remote server on every visit will fail the offline check.</p>
<h3>From a request to a file</h3>
<p>Copy a request into a coding assistant that can create files. The figures here are calculated examples. The assistant still needs to produce the file. For a web page, save the complete HTML under the requested name and open it in a browser. For the workbook, use a spreadsheet app and allow formulas to recalculate. Use a new copy when you make changes.</p>
<p>Compare the first result with the one below the prompt. Try the single change shown. Clear one input to see how the tool treats missing information. If the total never changes, ask the assistant to trace the edited cell through the calculation, fix the connection and return the entire corrected file. Reopen the untouched copy to compare.</p>
<p>Keep the first file local. A hosted copy is useful when teammates need a shared link. Ask for a separate review address with fictional rows only, compare the same edits on a phone and laptop, and retain the previous version. Two people opening a static site will each see their own edits. Shared updates require a separate data store and permission design.</p>
${examples}
<h3 id="reuse-orders">Take the same design to another department</h3>
<p>Keep the offline file and change what each row means. These are complete follow-up instructions for the same conversation. Each includes a result that makes an incorrect interpretation easy to spot.</p>
${transfers
  .map(
    ([title, instruction], i) => `<h4>${e(title)}</h4>
<pre id="order-use-${i}">${e('Replace the order example with an editable ' + title.toLowerCase() + ' dashboard. ' + instruction + ' Keep reset, validation and a responsive layout. Return the full standalone HTML file and explain how to open it.')}</pre>
<button class="outline" data-copy="order-use-${i}">Copy ${e(title.toLowerCase())} prompt</button>`,
  )
  .join('')}`
}
