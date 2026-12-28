import test from 'node:test'
import assert from 'node:assert/strict'
import { assess, valid, activeApp } from '../src/playground.js'
for (const [id, value] of [
  ['claims', '85.50'],
  ['lex', 'unsupported'],
  ['realty', 'hold'],
  ['fieldnote', 'math 151'],
]) {
  test(id + ' rejects stale, foreign and expanded observations', async () => {
    const app = activeApp('play-' + id),
      revision = crypto.randomUUID(),
      data = {
        revision,
        id,
        commit: app.commit,
        type: 'observation',
        signal: 'open',
      }
    const run = async (msg) => assess({ app, value, revision, data: msg })
    assert.equal((await run(data)).results.review.ok, true)
    for (const patch of [
      { revision: 'expired' },
      { signal: 'approved' },
      { id: 'unknown' },
      { commit: 'old' },
      { text: 'untrusted' },
      { type: 'ready' },
    ]) {
      assert(!valid(app, revision, { ...data, ...patch }, 'observation'))
      await assert.rejects(run({ ...data, ...patch }))
    }
  })
}
