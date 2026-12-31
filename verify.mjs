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

// WebMNEM Motion Layer v0.2, June 13 renderer-native upgrade.
// Keep these files byte-identical so recovery also works outside the estate.
const motion = {
  'motion-tokens.css':
    '68000b8b93d59542c927cf04e0581ad10df56472d0614af43c5b3e7d7adf2c1a',
  'view-transition-library.css':
    'fb7ee535272edc01fcb54c366713c25c12f13b96c9f66c91f499b3b9ee95c867',
  'shared-element-library.css':
    '3de88dcce79396502af2fe14000e6fc98ad4ae809e500865ceb16fe6e1c6637f',
}
for (const [name, digest] of Object.entries(motion)) {
  assert.equal(
    createHash('sha256')
      .update(read('src/motion/' + name))
      .digest('hex'),
    digest,
    'Unexpected WebMNEM source: ' + name,
  )
}
