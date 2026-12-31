// Execute from the host root. Strict behavioral assertions also run unchanged on both originals.
// Synthetic geometry only. Focus must not imply obstruction. A later measured edge governs the dock.
import {createRequire} from 'node:module'
import {randomUUID} from 'node:crypto'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const req=createRequire(process.cwd()+'/package.json')
const {webkit,chromium}=req(req.resolve('playwright',{paths:[process.cwd(),process.cwd()+'/../wf-v2-studio']}))
const {WF_URL='http://127.0.0.1:4189/',RSD_URL='http://127.0.0.1:4176/',E,LAB}=process.env
const cases=LAB?{lab:LAB}:{rsd:RSD_URL,chapter:WF_URL+'#B01-01',chat:WF_URL+'#chat',coordinator:WF_URL+'#coordinator'}
const failures=[]
async function test(engine){
 const browser=await engine.launch(engine===chromium?{channel:'chrome'}:{})
 try{for(const [name,url] of Object.entries(cases)){
 const p=await browser.newPage({viewport:{width:390,height:674},screen:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
 p.setDefaultTimeout(8500)
 const key=engine.name()+'-'+name
 p.on('pageerror',e=>failures.push([key,e.message]))
 await p.addInitScript(()=>{
  Object.defineProperty(navigator,'standalone',{value:true,configurable:true})
  const v=Object.assign(new EventTarget(),{width:390,height:674,offsetTop:0,offsetLeft:0,pageTop:0,scale:1})
  Object.defineProperty(window,'visualViewport',{value:v,configurable:true})
  const data=window.proof={events:[],handlers:[]}
  for(const source of [window,v])for(const method of ['addEventListener','removeEventListener']){
   const old=source[method]
   source[method]=function(type,fn,options){
    if(['resize','scroll','focusin','focusout','orientationchange','input','focus','blur','pageshow','pagehide'].includes(type))
      data.handlers.push([source===v?'vv':'win',method,type,fn?.name,Boolean(options?.signal)])
    return old.call(this,type,fn,options)
   }
  }
  window.measure=(label,full=false)=>{
   const el=id=>document.getElementById(id)
   const f=el('question')
   if(!f)return
   const modal=el('reader-chat')?.open
   const box=n=>{if(!n)return;const {x,y,width,height,bottom}=n.getBoundingClientRect()
    return {x,y,width,height,bottom,scroll:n.scrollTop,overflow:n.scrollHeight-n.clientHeight}}
   const r={label,ms:Math.round(performance.now()),innerHeight,innerWidth,scrollX,scrollY,root:document.scrollingElement.tagName,
    view:[v.width,v.height,v.offsetTop,v.offsetLeft,v.pageTop,v.scale],
    html:box(document.documentElement),body:box(document.body),shell:box(modal?el('reader-chat'):el('canvas')),
    head:box(el(modal?'reader-bar':'bar')),thread:box(el(modal?'chat-scroll':'scroll')),dock:box(el('dock')),
    composer:box(el('ask')),field:box(f),send:box(el('send')),active:document.activeElement?.id,font:getComputedStyle(f).fontSize}
   if(full){
    r.hit=[f,el('send')].every(e=>{const q=box(e);return e.contains(document.elementFromPoint(q.x+q.width/2,q.y+q.height/2))})
    r.parents=[]
    for(let n=f;n;n=n.parentElement){
     const s=getComputedStyle(n)
     r.parents.push([n.id||n.tagName,...['position','minHeight','overflowX','overflowY','transform','filter','perspective','contain','willChange','paddingBlockEnd'].map(k=>s[k])])
    }
   }
   data.events.push(r)
   return r
  }
  for(const target of [window,v])for(const event of target===v?['resize','scroll']:['focusin','input','scroll','resize','focusout','orientationchange'])
    target.addEventListener(event,()=>measure((target===v?'vv.':'')+event),true)
 })
 try{
  await p.goto(url,{waitUntil:'domcontentloaded'})
  const modal=name==='rsd'||name==='chapter'
  if(modal){
   await p.locator('#reader-launch').waitFor()
   await p.evaluate(()=>{const s=document.getElementById('scroll')||document.scrollingElement;s.scrollTop=278;window.bookmark=s.scrollTop})
   await p.locator('#reader-launch').tap()
  }
  const f=p.locator('#question')
  await f.waitFor()
  await p.evaluate(()=>document.fonts.ready)
  const draft=randomUUID()+'\n'+'Test long text\n'.repeat(22)+'still typing'
  const ok=(value,label,detail)=>{if(!value)failures.push([key,label,detail])}
  const read=label=>p.evaluate(label=>measure(label,true),label)
  const stage=async (label,top,height)=>{
   const r=await read(label)
   const lower=top+height, edge=lower-r.dock.bottom
   const visible=r.active==='question'&&r.hit&&r.composer.y>=top-1&&r.composer.bottom<=lower+1&&r.send.bottom<=lower+1&&r.field.bottom<=lower+1&&r.thread.height>=24&&r.head.y>=top-1&&r.scrollY===0&&parseFloat(r.font)>=16
   const stats=[r.head.y,r.thread.height,r.dock.bottom,r.field.bottom,r.send.bottom,r.scrollY,r.hit]
   console.log(key,label,visible?'visible':'LOST',JSON.stringify(stats))
   ok(visible && Math.abs(edge)<=1 && Math.abs(r.head.y-top)<=1 && r.shell.y===0 && r.shell.height===r.innerHeight,label,stats)
  }
  const signal=async(height,top,events=[],actual=top)=>p.evaluate(({height,top,events,actual})=>{
   Object.assign(visualViewport,{height,offsetTop:top,pageTop:actual+scrollY,width:innerWidth})
   for(const e of events)visualViewport.dispatchEvent(new Event(e))
  },{height,top,events,actual})
  const opening=await read('before focus')
  ok(opening.active!=='question','touch launch remains in reading mode',opening.active)
  await p.evaluate(()=>{
   const modal=document.querySelector('#reader-chat:modal')
   window.sameNodes=[modal||document.querySelector('#canvas'),document.querySelector(modal?'#reader-bar':'#bar'),document.querySelector('#question')]
  })
  await f.tap()
  await p.waitForTimeout(65)
  const tap=await read('focus without a reported keyboard')
  for(const k of ['head','dock','shell','field'])
    ok(Math.abs(tap[k].y-opening[k].y)<=1 && Math.abs(tap[k].height-opening[k].height)<=1,'static focus '+k,[opening[k].y,tap[k].y])
  await p.keyboard.insertText(draft)
  await p.waitForTimeout(100)
  await stage('no contraction',0,674)
  for(const height of [631,554,491,404,362]){
   await signal(height,0,['resize'])
   await p.waitForTimeout(55)
   const now=await read('in-flight '+height)
   ok(now.head.y===opening.head.y && now.head.height===opening.head.height && Math.abs(now.dock.bottom-height)<=1 && now.shell.height===opening.shell.height,'stable header and edge',[height,now.head.y,now.head.height,now.dock.bottom])
  }
  ok(await p.evaluate(()=>sameNodes.every(n=>n.isConnected)&&!sameNodes[0].hasAttribute('data-moving')), 'same mount', null)
  await signal(401,123)
  await p.keyboard.insertText('!')
  await p.waitForTimeout(85)
  await stage('silent change at input',123,401)
  await signal(401,123,['resize','scroll'])
  await p.waitForTimeout(100)
  await stage('measured pan',123,401)
  await signal(354,0,['scroll'],212)
  await p.waitForTimeout(125)
  await stage('page pan before offset',212,354)
  await signal(354,212,['resize','scroll'])
  await p.waitForTimeout(490)
  await signal(327,248)
  await p.waitForTimeout(500)
  await stage('late silent resize',248,327)
  await signal(327,248,['resize'])
  await p.waitForTimeout(80)
  const long=await read('tail')
  ok(Math.abs(long.field.scroll-long.field.overflow)<2&&long.field.overflow>100,'tail',long.field)
  assert.equal(await f.inputValue(),draft+'!')
  await f.blur()
  await signal(674,0,['resize','scroll'])
  await p.waitForTimeout(420)
  const restored=await read('restored')
  ok(Math.abs(restored.dock.bottom-674)<2,'stale dismissal',restored.dock.bottom)
  await f.tap()
  await signal(374,169,['resize'])
  await p.waitForTimeout(110)
  await stage('second focus',169,374)
  await p.setViewportSize({width:844,height:390})
  await signal(156,183,['resize','scroll'])
  await p.evaluate(()=>dispatchEvent(new Event('orientationchange')))
  await p.waitForTimeout(150)
  await stage('landscape',183,156)
  await p.setViewportSize({width:390,height:674})
  await signal(401,123,['resize'])
  await p.waitForTimeout(180)
  await stage('portrait',123,401)
  await f.blur()
  await signal(674,0,['resize','scroll'])
  if(modal){
   await p.locator('#reader-close').tap()
   await p.waitForSelector('#reader-chat:modal',{state:'detached'})
   await p.waitForTimeout(120)
   const diff=await p.evaluate(()=>(document.getElementById('scroll')||document.scrollingElement).scrollTop-bookmark)
   ok(Math.abs(diff)<2,'restored page',diff)
  }
 }catch(e){failures.push([key,e.message.slice(0,150)])}
 finally{
  if(E)writeFileSync(E+'/'+key+'.json',JSON.stringify(await p.evaluate(()=>proof)))
  await p.close()
 }
 }}finally{await browser.close()}
}
await Promise.all([test(webkit),test(chromium)])
console.log('failures',JSON.stringify(failures))
assert.equal(failures.length,0)
