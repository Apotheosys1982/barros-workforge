import {createHash} from 'node:crypto'
import {readFileSync,readdirSync,statSync,writeFileSync} from 'node:fs'
const hash=data=>createHash('sha256').update(data).digest('hex')
const checks=[]
for(const name of ['host','fieldnote','claims','realty','lex']){
 const dir='evidence/preview/'+name
 const url='https://'+(name==='host'?'review009b':'wf009b-'+name)+'--barros-workforge.netlify.app/'
 const work=readdirSync(dir,{recursive:true}).filter(f=>f!=='_headers'&&statSync(dir+'/'+f).isFile())
 async function check(){
 while(work.length){
 const f=work.pop()
 const response=await fetch(url+f.replace(/index\.html$/,''))
 const digest=hash(Buffer.from(await response.arrayBuffer()))
 checks.push({name,f,digest,match:response.ok&&digest===hash(readFileSync(dir+'/'+f))})
 }
 }
 await Promise.all(Array.from({length:3},check))
}
checks.sort((a,b)=>(a.name+a.f).localeCompare(b.name+b.f))
writeFileSync('evidence/playground/anonymous.json',JSON.stringify(checks,null,2))
console.log(checks.length,checks.filter(r=>!r.match).map(r=>[r.name,r.f]))
if(checks.some(r=>!r.match))process.exitCode=1
