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
      request = crypto.randomUUID(),
      data = {
        request,
        revision,
        id,
        commit: app.commit,
        type: 'observation',
        signal: 'unknown',
      }
    const run = async (msg) =>
      assess({ app, value, revision, request, data: msg })
    assert.equal((await run(data)).results.review.signal, 'unknown')
    for (const patch of [
      { request: crypto.randomUUID() },
      { revision: 'expired' },
      { signal: 'invented' },
      { id: 'unknown' },
      { commit: 'old' },
      { text: 'untrusted' },
      { type: 'ready' },
    ]) {
      assert(
        !valid(app, revision, { ...data, ...patch }, 'observation', request),
      )
      await assert.rejects(run({ ...data, ...patch }))
    }
  })
}
