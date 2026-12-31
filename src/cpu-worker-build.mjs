// Adapt the pinned workers at their storage and message boundaries. Reject upstream source
// drift here even if owner hashes were refreshed without an adapter review.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
export const cpuAdapter = {
  name: 'workforge-cpu-store',
  setup(builder) {
    builder.onLoad(
      { filter: /\/fieldnote\/src\/(?:phone-)?worker\.js$/ },
      ({ path }) => {
        let source = readFileSync(path, 'utf8')
        const replace = (needle, next) => {
          if (source.split(needle).length !== 2)
            throw Error('Check Fieldnote worker adapter for drift')
          source = source.replace(needle, next)
        }
        // A stale completion must not settle the next request. Do not reuse
        // an earlier prompt cache across runs, even in the same session.
        replace(
          'const emit=(type,data={})=>postMessage({type,...data})',
          'let requestId;const emit=(type,data={})=>postMessage({type,...data,requestId})',
        )
        replace('busy=true', 'busy=true;requestId=data.requestId')
        if (!path.endsWith('phone-worker.js')) {
          replace(
            'const stream=await engine.chat.completions.create',
            'await engine.resetChat();const stream=await engine.chat.completions.create',
          )
          return { contents: source }
        }
        replace(
          '{messages,max_tokens:64',
          '{messages,cache_prompt:false,max_tokens:64',
        )
        replace(
          "console.warn('Phone model',phase,e.name,String(e.message).slice(0,160))",
          "console.warn('Phone model',phase,e.name)",
        )
        replace(
          `const root=await navigator.storage.getDirectory()
 const folder=await root.getDirectoryHandle("cache",{create:true})
 const file=await folder.getFileHandle(model.file,{create:true})
 const io=await file.createSyncAccessHandle()`,
          'const io=await cpuStorage(model,allow,emit,sessionOnly ? null : navigator.storage)',
        )
        replace(
          'async function acquire(allow)',
          'async function acquire(allow,sessionOnly)',
        )
        replace(
          'async function load({allow,start})',
          'async function load({allow,start,sessionOnly})',
        )
        replace('await acquire(allow)', 'await acquire(allow,sessionOnly)')
        // Wllama otherwise constructs its OPFS cache even for loadModel([blob]).
        replace(
          '{suppressNativeLog:true}',
          '{suppressNativeLog:true,cacheManager:cached?undefined:new CacheManager([temporaryStore(model,blob)])}',
        )
        // One deliberate request per authorization. A partial network response
        // needs a fresh user decision, even when the prefix remains on disk.
        replace(
          `if(at>=model.size||attempt>=2||error.name==='QuotaExceededError')throw error
       io.flush()
       await new Promise(done=>setTimeout(done,1000*(attempt+1)))`,
          'throw error',
        )
        replace(
          'const blob=await new CacheManager().open(model.file)',
          'const blob=await io.open(()=>new CacheManager().open(model.file))',
        )
        replace(
          'return {blob,warm}',
          'return {blob,warm,cached:!io.sessionOnly}',
        )
        replace(
          'const {blob,warm}=await acquire(allow,sessionOnly)',
          'const {blob,warm,cached}=await acquire(allow,sessionOnly)',
        )
        replace('cached:true,warm', 'cached,warm')
        return {
          contents:
            'import {cpuStorage,temporaryStore} from ' +
            JSON.stringify(resolve('src/cpu-storage.js')) +
            '\n' +
            source,
        }
      },
    )
  },
}
