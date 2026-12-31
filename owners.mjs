import { build } from 'esbuild'
import { writeKnowledge } from './knowledge.mjs'
import { cpuAdapter } from './src/cpu-worker-build.mjs'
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
fs.cpSync('curriculum/kits', 'public', { recursive: true })
const workforgeDialogue = {
  name: 'workforge-response-authority',
  setup(builder) {
    builder.onResolve({ filter: /^\.\/dialogue\.js$/ }, ({ importer }) =>
      /fieldnote\/src\/(?:phone-)?worker\.js$/.test(importer)
        ? { path: resolve('src/workforge-dialogue.js') }
        : undefined,
    )
  },
}
for (const id of ['worker', 'phone-worker']) {
  const result = await build({
    entryPoints: [owners + 'fieldnote/src/' + id + '.js'],
    plugins: [
      workforgeDialogue,
      cpuAdapter,
    ],
    nodePaths: [resolve('node_modules')],
    bundle: true,
    outfile: 'public/' + id + '.js',
    minify: true,
    metafile: true,
  })
  assert(
    result.metafile.inputs['src/workforge-dialogue.js'],
    'Missing WorkForge worker adapter',
  )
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
  if (/\.png$|^manifest\.webmanifest$|^_headers$/.test(file))
    fs.copyFileSync('brand/' + file, 'public/' + file)
}
const { version, reviewSource } = JSON.parse(fs.readFileSync('package.json'))
assert(
  reviewSource && (reviewSource.startsWith('engineering/') || reviewSource === 'candidate/wf-competitive-001'),
  'Declare the review branch in package.json',
)
fs.writeFileSync(
  'public/version.json',
  JSON.stringify(
    {
      product: 'BARROS WorkForge',
      version,
      status: 'evaluation candidate',
      source: reviewSource,
      candidate: JSON.parse(fs.readFileSync('brand/releases.json')).candidate,
    },
    null,
    2,
  ),
)
writeKnowledge('public', version)
// Embed the same reviewed board renderer in self-contained learner files.
await build({
  entryPoints: ['src/standalone.js'],
  bundle: true,
  format: 'iife',
  outfile: 'src/board.local',
  minify: true,
})

// Scope the pinned Fieldnote drawing and conversation rules to this workspace.
const source = (file) => fs.readFileSync(owners + 'fieldnote/' + file, 'utf8')
const art = source('src/landscape.js')
assert(art.includes("document.querySelector('canvas')"))
fs.writeFileSync(
  'src/fieldnote.local.js',
  'export function landscape(canvas){\n' +
    art.replace("document.querySelector('canvas')", 'canvas') +
    '\n}',
)
const rules = source('static/style.css').split('\n')
function scope(lines) {
  return lines
    .map((i) =>
      rules[i - 1].replace(
        /([^{}]+){/g,
        (_, selectors) =>
          selectors
            .split(',')
            .map((s) => '.conversation ' + s.trim())
            .join(',') + '{',
      ),
    )
    .join('\n')
}
fs.writeFileSync(
  'src/fieldnote.local.css',
  scope([
    24, 25, 29, 30, 31, 32, 33, 34, 35, 37, 38, 39, 41, 42, 58, 59, 60, 76, 77,
    78, 79,
  ]) +
    '\n@media(max-width:760px){' +
    scope([66, 68, 69, 70, 71, 72]) +
    '}',
)

// Fieldnote rc.20 owns the timing, grapheme segmentation, motion preference,
// scroll following, skip/abort and thinking lights. No owner code in Git.
const field = source('src/app.js')
function section(first, after) {
  const i = field.indexOf(first),
    j = field.indexOf(after, i + 1)
  assert(i >= 0 && j > i, 'Fieldnote renderer contract changed')
  return field.slice(i, j)
}
fs.appendFileSync(
  'src/fieldnote.local.js',
  `
export function fieldConversation(log,input,$){
 ${section('function scrollLog()', 'function entry(')}
 ${section('function visibleText(', 'function display(')}
 function thinking(current){
 ${section("const wait=document.createElement('bdi')", 'const run=job=')}
 return ()=>clearInterval(blink)
 }
 return {thinking,reveal}
}
`,
)
