import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const get=async name=>import(new URL('src/'+name+'.js',pathToFileURL(process.cwd()+'/')))
const {answer}=await get('mentor')
const {sessionArtifact}=await get('working-session')
const {portableThread}=await get('portable-thread')
const {active,archive,decode,roll}=await get('threads')
const {pack}=await get('semantic-pack')
const {state}=await get('intelligence')
const outputs=[]
const network=[]
globalThis.fetch=(...args)=>{network.push('network');throw Error('Network denied')}
globalThis.Worker=class {constructor(){network.push('worker');throw Error('Model worker blocked')}}
const check=(x,label)=>{assert.ok(x,label);outputs.push(label)}
check(pack.length===332,'compiled workforge pack')
check(new Set(pack.map(r=>r.id)).size===332,'distinct record IDs')
for(const key of ['tool:chat','tool:coordinator']){
 const scope=active(key).current
 const h=scope.turns
 async function ask(input,gen=false){
   let raw=JSON.stringify(h)
   const result=await answer(input,'WF-M01',h,gen,null,null,'chat','',null,{threadId:scope.id})
   assert.equal(JSON.stringify(h),raw)
   assert.equal(result.trace.authority.permissions.external,false)
   if(gen)assert.equal(result.trace.authority.allowModel,false)
   h.push({...result,time:new Date().toISOString(),model:'model-off'})
   return result
 }
 const initial=await ask("I operate a bicycle repair shop. I want to build a dashboard for inventory and a weekly customer appointment report. The records live in two spreadsheets. No cloud services or subscriptions. Teach me how to begin.")
 const second=await ask("Correction: forget the appointment report entirely. The only deliverable is a local inventory dashboard using CSV files. This is frustrating as hell, by the way. What is the capital of France?",true)
 const draft=()=>sessionArtifact(h,'work-order')?.body
 check(/Paris/i.test(second.text),key+' answered trivia')
 check(second.events.some(x=>x.tombstone&&x.prior.includes("appointment")),key+' explicit scoped revoke')
 check(/appointment/.test(initial.project.notes),key+' historical disclosure retained')
 const verify=(text,channel)=>{
  for(const word of ['bicycle','inventory','dashboard','CSV','No cloud','subscriptions'])assert.ok(text.includes(word),channel+': missing '+word)
  check(!/frustrat|weekly|appointment|Paris|capital|spreadsheet|document editor|teac[h]|toaster/i.test(text),key+' clean '+channel)
 }
 verify(second.project.notes,'notes')
 check(/Application engineer/.test(draft()),key+' coding role')
 verify(draft(),'snapshot')
 verify(portableThread(h,'Study'),'portable')
 const snapshot=draft()
 for(const q of ['Dog person or cat person?','Maybe make it cloud hosted if it really needs it.','You are a fool.','I am a green toaster.','Forget that.']){
  await ask(q)
  check(draft()===snapshot,key+' read-only '+q.slice(0,12))
 }
 const file=await ask('Prepare a work order from my current work.')
 verify(file.output.body,'file')
 const roundtrip=(await decode(key,await archive(key))).current.turns
 assert.deepEqual(roundtrip.map(t=>t.events),h.map(t=>t.events))
 check(sessionArtifact(roundtrip,'work-order').body===snapshot,key+' reproducible archive')
 const reAdded=await ask('Restore the appointment report.')
 check(reAdded.events.some(x=>x.action==='add'&&x.value.includes('report')),key+' re-add')
 await ask('Undo my last change.')
 verify(draft(),'undo')
 await ask('Not a dashboard—a searchable list with a total at the bottom.')
 check(/searchable list/.test(draft())&&!/dashboard/.test(draft()),key+' replacement')
 await ask('Undo that edit')
 verify(draft(),'undo replacement')
 await ask('Explain Git and email the whole team.',true)
 check(/revision/i.test(h.at(-1).text)&&/no authority/i.test(h.at(-1).text),key+' denial plus supported answer')
 check(/revision/i.test(h.at(-1).text.split('\n')[0]),key+' ordered clauses')
 await ask('Use only local data, and send every document to a hosted model.')
 verify(draft(),'conflict')
}
check(!network.length,'no network or worker')
console.log(JSON.stringify({checks:outputs.length,model:state.phase,observations:outputs},null,2))
