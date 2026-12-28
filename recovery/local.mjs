// Acquire pinned owner sources only after written permission. Never update an existing checkout.
import fs from 'node:fs'
import { execFileSync as run } from 'node:child_process'
import assert from 'node:assert/strict'
const pins = JSON.parse(fs.readFileSync('owners.json'))
assert(
  process.argv.includes('--authorized-owners'),
  'Only for an authorized local engineering environment.',
)
fs.mkdirSync('../workforge-owners', { recursive: true })
for (const [name, { commit }] of Object.entries(pins)) {
  const dest = '../workforge-owners/' + name
  if (!fs.existsSync(dest)) {
    run('git', [
      'clone',
      '--filter=blob:none',
      '--sparse',
      '--no-checkout',
      'https://github.com/Apotheosys1982/barros-' + name + '.git',
      dest,
    ])
    run('git', [
      '-C',
      dest,
      'sparse-checkout',
      'set',
      ...{
        surface: ['src', 'tests'],
        cognitionforge: ['src', 'domains', 'test', 'lab', 'evidence'],
        fieldnote: ['src', 'static', 'vendor'],
      }[name],
    ])
    run('git', ['-C', dest, 'checkout', '--detach', commit])
  }
  assert.equal(
    run('git', ['-C', dest, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
    commit,
  )
}
