import { readFileSync as read } from 'node:fs'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
const base = '../workforge-owners/surface/'
assert.equal(
  execFileSync('git', ['-C', base, 'rev-parse', 'HEAD'], {
    encoding: 'utf8',
  }).trim(),
  'cded9061060dd1646ea1ddb68174a91eb2a36584',
)
for (const [name, digest] of Object.entries(
  JSON.parse(read(base + 'manifest.json')).files,
)) {
  assert.equal(
    createHash('sha256')
      .update(read(base + 'src/' + name))
      .digest('hex'),
    digest,
  )
}
assert.equal(
  createHash('sha256')
    .update(read(base + 'src/tokens.css'))
    .digest('hex'),
  '221d452ae822cec7b5f0f55e0d3901268e74daf7b9f0bdee5d83432cef88d788',
)
