import {readFileSync,readdirSync,statSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const root=process.env.WF_URL||'https://barros-workforge.netlify.app'
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const hashes={}
for(const path of readdirSync('dist',{recursive:true}).sort()){
 if(!statSync('dist/'+path).isFile()||path==='_headers')continue
 const response=await fetch(root+'/'+(path==='index.html'?'':path))
 assert(response.ok,path)
 const bytes=Buffer.from(await response.arrayBuffer())
 const built=readFileSync('dist/'+path)
 if(path==='index.html'&&sha(bytes)!==sha(built)){
   // Netlify can insert a hosting notice and the public HUD. Only these
   // exact observed additions may differ. Reject any other modification.
   const lines=bytes.toString().split(/(?<=\n)/)
   assert.equal(sha(lines.slice(4,7).join('')),'ee91cb7263f96b15a6a9263eb975550382ed615308f58ae773e60d8d260ce90d')
   assert.equal(sha(lines.at(-1)),'8d3edabcf532e034685ab86aed7794fd93954736a79a78ebb94456b98932cdf8')
   lines.splice(4,3);lines.pop()
   assert.equal(sha(lines.join('')),sha(built))
 }else assert.equal(sha(bytes),sha(built),path)
 hashes[path]=sha(bytes)
 if(path.endsWith('.png')){
 assert.match(response.headers.get('content-type'),/^image\/png/)
 const width=path.includes('social')?1200:path.startsWith('apple')?180:Number(path.match(/(\d+).png/)[1])
 assert.equal(bytes.readUInt32BE(16),width)
 assert.equal(bytes.readUInt32BE(20),width===1200?630:width)
 }
 if(path.endsWith('.wasm'))assert.match(response.headers.get('content-type'),/application\/wasm/)
}
for(const ua of ['Twitterbot/1.0','facebookexternalhit/1.1']){
 const html=await (await fetch(root+'/',{headers:{'user-agent':ua}})).text()
 for(const token of ['summary_large_image','property="og:image"','name="twitter:image"','https://barros-workforge.netlify.app/workforge-social.png','/apple-touch-icon.png','manifest.webmanifest'])assert(html.includes(token),token)
}
writeFileSync('evidence/served.json',JSON.stringify(hashes,null,2)+'\n')
console.log(Object.keys(hashes).length,'verified files including known host HTML changes and both metadata probes passed')
