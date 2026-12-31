// Publication integrity and retrieval only. These checks cannot establish learning.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createHash } from 'node:crypto'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { parse } from 'yaml'
import {
  buildKnowledge,
  checkReferences,
  writeKnowledge,
} from '../knowledge.mjs'
import modules from '../curriculum/modules.json' with { type: 'json' }
import release from '../brand/releases.json' with { type: 'json' }
import pkg from '../package.json' with { type: 'json' }
import { articles, workGuide } from '../src/books.js'

const args = { modules, version: pkg.version }
const pages = buildKnowledge(args)
const get = (path) => pages.get(path)
const front = (content) => parse(content.match(/^---\n([\s\S]*?)\n---\n/)[1])
const sha = (data) => createHash('sha256').update(data).digest('hex')

test('Read-only entry and release provenance work without a script', () => {
  const html = readFileSync('index.html', 'utf8')
  assert.match(html, /<link[^>]*rel="describedby"[^>]*href="\/okf\/index\.md"/)
  for (const path of ['okf/index.md', 'llms.txt'])
    assert.ok(html.includes('href="/' + path + '"'))
  assert.ok(get('llms.txt').includes('](/okf/index.md)'))
  assert.equal(front(get('okf/index.md')).okf_version, '0.3')
  for (const r of release.releases)
    assert.ok(get('okf/releases.md').includes(r.version))
  assert.throws(
    () => buildKnowledge({ ...args, version: 'stale' }),
    /versions differ/,
  )
  const partial = new Map(pages)
  partial.delete('okf/modules/WF-M04.md')
  assert.throws(() => checkReferences(partial), /Missing reference/)
  assert.throws(
    () => buildKnowledge({ ...args, modules: modules.slice(1) }),
    /one-to-one/,
  )
})
test('Each published reading has its own prompt, output, citations and routes', () => {
  assert.equal(articles.length, 60)
  assert.equal(modules.length, articles.length)
  for (const a of articles) {
    const body = get('okf/modules/' + a.id + '.md')
    const meta = front(body)
    assert.equal(new URL(meta.resource).hash, '#module/' + a.id)
    assert.equal(new URL(meta['x-workforge-reading']).hash, '#' + a.id)
    assert.ok(meta.tags.includes(modules.find((m) => m.id === a.id).level))
    assert.equal(meta['x-workforge-version'], pkg.version)
    for (const value of [
      a.workedExample.fullCopyReadyPrompt,
      a.workedExample.expectedOutput,
      a.dialogue.ask,
      a.dialogue.revision,
      a.tryWithGuidance.expectedResult,
    ])
      assert.ok(body.includes(value), a.id)
    for (const id of a.related) assert.ok(body.includes('](' + id + '.md)'))
  }
  for (const item of workGuide.sections
    .flatMap((s) => s.content)
    .filter((x) => x.id))
    assert.ok(get('okf/workflows/project.md').includes(item.text))
})
test('Private nested records never enter the public projection and real public changes propagate', () => {
  const readings = structuredClone(articles)
  const marker = 'unpublished-record-734'
  const a = readings[0]
  a.oracle = marker
  a.workedExample.internal = marker
  a.dialogue.policy = marker
  assert.deepEqual(buildKnowledge({ ...args, readings }), pages)
  a.dialogue.follow = 'Can you compare two ways of managing a community garden?'
  const edited = buildKnowledge({ ...args, readings })
  assert.ok(
    edited.get('okf/modules/' + a.id + '.md').includes(a.dialogue.follow),
  )
  assert.notEqual(
    edited.get('source-manifest.json'),
    get('source-manifest.json'),
  )
  a.dialogue.follow = new URL(
    '/session/' + crypto.randomUUID(),
    'https://example.invalid',
  ).href
  assert.throws(() => buildKnowledge({ ...args, readings }), /Invalid public/)
})
test('Written bytes match every public source and digest', () => {
  const temp = mkdtempSync(join(tmpdir(), 'workforge-okf-'))
  try {
    writeKnowledge(temp, pkg.version)
    const manifest = JSON.parse(
      readFileSync(join(temp, 'source-manifest.json')),
    )
    assert.equal(manifest.version, pkg.version)
    assert.equal(manifest.revision, sha(JSON.stringify(manifest.sources)))
    assert.equal(
      new Set(manifest.sources.map((s) => s.id)).size,
      pages.size - 1,
    )
    for (const source of manifest.sources)
      assert.equal(sha(readFileSync(join(temp, source.path))), source.sha256)
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
})
