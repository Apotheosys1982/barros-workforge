import { build } from 'esbuild'
import fs from 'node:fs'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
const owners = '../workforge-owners/'
const pins = JSON.parse(fs.readFileSync('owners.json'))
for (const [repo, { commit, files }] of Object.entries(pins)) {
  assert.equal(
    execFileSync('git', ['-C', owners + repo, 'rev-parse', 'HEAD'], {
      encoding: 'utf8',
    }).trim(),
    commit,
  )
  for (const [name, digest] of Object.entries(files))
    assert.equal(
      createHash('sha256')
        .update(fs.readFileSync(owners + repo + '/' + name))
        .digest('hex'),
      digest,
    )
}
fs.mkdirSync('public', { recursive: true })
for (const id of ['worker', 'phone-worker']) {
  const result = await build({
    entryPoints: [owners + 'fieldnote/src/' + id + '.js'],
    nodePaths: [resolve('node_modules')],
    bundle: true,
    outfile: 'public/' + id + '.js',
    minify: true,
    metafile: true,
  })
  for (const path of Object.keys(result.metafile.inputs))
    if (path.includes('/fieldnote/'))
      assert(
        Object.hasOwn(pins.fieldnote.files, path.split('/fieldnote/')[1]),
        path,
      )
}
for (const [name, path] of Object.entries({
  native: 'wllama/esm/wasm',
  compat: 'wllama-compat/wasm',
}))
  fs.copyFileSync(
    'node_modules/@wllama/' + path + '/wllama.wasm',
    'public/' + name + '.wasm',
  )
const notices = {
  'Surface-LICENSE': owners + 'surface/LICENSE',
  'Surface-NOTICE': owners + 'surface/NOTICE.md',
  'CognitionForge-LICENSE': owners + 'cognitionforge/LICENSE',
  'CognitionForge-NOTICE': owners + 'cognitionforge/NOTICE.md',
  'Fieldnote-NOTICE': owners + 'fieldnote/NOTICE.md',
  Notice: owners + 'fieldnote/static/Notice.txt',
  'Apache-2.0': owners + 'fieldnote/static/Apache-2.0.txt',
  'llama-license': owners + 'fieldnote/static/llama-license.txt',
  'wllama-license': 'node_modules/@wllama/wllama/LICENCE',
  'hashes-license': 'node_modules/@noble/hashes/LICENSE',
  'sans-license': 'node_modules/@fontsource-variable/dm-sans/LICENSE',
  'serif-license': 'node_modules/@fontsource/newsreader/LICENSE',
  'lucide-license': 'node_modules/lucide/LICENSE',
  'yaml-license': 'node_modules/yaml/LICENSE',
  'webllm-license': 'node_modules/@mlc-ai/web-llm/LICENSE',
}
fs.mkdirSync('public/notices', { recursive: true })
for (const [file, path] of Object.entries(notices))
  fs.copyFileSync(path, 'public/notices/' + file + '.txt')
fs.writeFileSync(
  'public/notices.txt',
  Object.entries(notices)
    .map(([name, path]) => name + '\n\n' + fs.readFileSync(path, 'utf8'))
    .join('\n\n'),
)
for (const file of fs.readdirSync('brand')) {
  if (/\.png$|^manifest\.webmanifest$|^_headers$/.test(file)) fs.copyFileSync('brand/'+file, 'public/'+file)
}
const version = JSON.parse(fs.readFileSync('package.json')).version
fs.writeFileSync('public/version.json',JSON.stringify({
  product:'BARROS WorkForge', version, status:'public preview',
  source:'https://github.com/Apotheosys1982/barros-workforge/releases/tag/v'+version
},null,2))
// Embed the same reviewed board renderer in self-contained learner files.
await build({entryPoints:['src/standalone.js'], bundle:true, format:'iife', outfile:'src/board.local', minify:true})
