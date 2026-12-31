// A single calculation serves both the coordinator and the downloaded, offline file.
// Only a closed set of unit names and validated integers enter the document.
export function update(total, closed, unit = 'requests', short = false) {
  if (
    !Number.isSafeInteger(total) ||
    !Number.isSafeInteger(closed) ||
    total < 0 ||
    closed < 0 ||
    closed > total
  )
    return null
  const open = total - closed
  const next = open
    ? 'Review the open ' + unit + ' and agree who will take each one.'
    : 'Everything is closed. No assignments needed.'
  return short
    ? 'Of ' +
        total +
        ' ' +
        unit +
        ', ' +
        closed +
        ' closed and ' +
        open +
        ' open' +
        '.'
    : 'Update · ' +
        total +
        ' ' +
        unit +
        ' in total, ' +
        closed +
        ' closed and ' +
        open +
        ' open.\nSuggested next step · ' +
        next
}
export function friday(total = 12, closed = 9, unit = 'requests') {
  if (
    !update(total, closed) ||
    ![
      'requests',
      'tickets',
      'tasks',
      'cases',
      'jobs',
      'orders',
      'applications',
      'issues',
    ].includes(unit)
  )
    throw new Error('Check source counts and units')
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>Status update · WorkForge</title>
<style>*{box-sizing:border-box}body{font:1.1rem/1.55 system-ui;background:#faf8f1;color:#17382f;margin:auto;padding:clamp(1rem,6vw,5rem);max-width:50rem}small{letter-spacing:.1em}h1{font:2.6rem/1.1 Georgia;margin:1rem 0}label{display:inline-grid;grid-template-columns:minmax(0,1fr);margin-right:4%;width:44%;vertical-align:bottom}input{width:100%;min-width:0}input,button{max-width:100%;padding:.7rem .8rem;font:inherit;border:1px solid #49675d;border-radius:.4rem;color:inherit}button{background:#164f3e;color:white;cursor:pointer;margin:.4rem .3rem .4rem 0}button:disabled{opacity:.55}#draft{white-space:pre-wrap;padding:1.1rem;background:#e1efe4;border-left:.25rem solid #13594c}h2{font:1.45rem Georgia}</style>
<main><small>WORKFORGE · OFFLINE DRAFT</small><h1>Status update</h1><p>Use one list and the same cutoff for both counts. Open ${unit} equal total minus closed.</p>
<label>Total ${unit}<input id="total" inputmode="numeric" value="${total}"></label><label>Closed<input id="closed" inputmode="numeric" value="${closed}"></label>
<h2>Team draft</h2><p id="draft" role="status"></p><button id="save">Save draft as text</button><button id="reset">Reset example</button><p>Check against the source list before sharing. Nothing is sent or saved automatically.</p></main>
<script>
const update = ${update.toString()};
const pick=id=>document.getElementById(id), draft=pick('draft'), save=pick('save')
const count=id=>/^\\d{1,9}$/.test(pick(id).value.trim())?Number(pick(id).value):NaN
function refresh(){
const text=update(count('total'),count('closed'),'${unit}')
save.disabled=!text
draft.textContent=text||'Check both counts. Enter whole numbers from 0 to 999999999. Closed cannot exceed the total.'
}
document.addEventListener('input',refresh)
pick('reset').onclick=()=>{for(const id of ['total','closed'])pick(id).value=pick(id).defaultValue;refresh()}
save.onclick=()=>{if(save.disabled)return;const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([draft.textContent],{type:'text/plain'}));link.download='status-update.txt';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1500)}
refresh()
</script></html>`
}
