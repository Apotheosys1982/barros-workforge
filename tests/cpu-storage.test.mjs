import assert from 'node:assert/strict'
import test from 'node:test'
import { createHash } from 'node:crypto'
import { cpuStorage } from '../src/cpu-storage.js'
const data = new TextEncoder().encode('0123456789abcdefghijklmnopqrstuvwxyz')
const model = {
  file: 'model.bin',
  size: data.length,
  sha: createHash('sha256').update(data).digest('hex'),
}
const quota = () => {
  throw new DOMException('No room', 'QuotaExceededError')
}
const deny = () => assert.fail('Unexpected cache operation')
function memory(initial = 0) {
  const bytes = new Uint8Array(model.size)
  bytes.set(data.subarray(0, initial))
  let size = initial
  return {
    getDirectory() {
      return this
    },
    getDirectoryHandle() {
      return this
    },
    getFileHandle() {
      return this
    },
    createSyncAccessHandle() {
      return this
    },
    getSize() {
      return size
    },
    write(b, { at }) {
      bytes.set(b, at)
      size = at + b.length
      return b.length
    },
    read(b, { at }) {
      b.set(bytes.subarray(at, at + b.length))
      return b.length
    },
    flush() {},
    close() {},
    truncate() {
      size = 0
    },
    open: () => new Blob([bytes.subarray(0, size)]),
    bytes,
  }
}
for (const issue of ['directory', 'quota', 'short', 'flush']) {
  test('Single verified Blob survives ' + issue, async () => {
    const fs = memory(issue === 'directory' ? 0 : 10)
    if (issue === 'directory') fs.getDirectory = quota
    if (issue === 'quota') fs.write = quota
    if (issue === 'short')
      fs.write = (b, { at }) => {
        fs.bytes[at] = 0
        return 1
      }
    if (issue === 'flush') fs.flush = quota
    const events = []
    const io = await cpuStorage(
      model,
      true,
      (type, d) => events.push([type, d.prefix]),
      fs,
    )
    for (let at = io.getSize(); at < data.length;) {
      const chunk = data.subarray(at, at + 3)
      at += io.write(chunk, { at })
    }
    io.flush()
    io.close()
    const content = await io.open(deny)
    assert.deepEqual(new Uint8Array(await content.arrayBuffer()), data)
    assert.equal(io.sessionOnly, true)
    assert.deepEqual(events, [
      [
        'session',
        issue === 'directory' ? 0 : issue === 'flush' ? model.size : 10,
      ],
    ])
  })
}
test('Readback of changed prefix and truncated streams cannot initialize', async () => {
  const fs = memory(4)
  const io = await cpuStorage(model, true, () => {}, fs)
  fs.bytes[2]++
  fs.write = quota
  io.write(data.subarray(4), { at: 4 })
  await assert.rejects(io.open(deny), /integrity/)
  const short = await cpuStorage(model, true, () => {}, fs)
  short.write(data.subarray(4, 10), { at: 4 })
  await assert.rejects(short.open(deny), /Incomplete/)
})
test('Cached file uses existing direct reads and no fallback permission', async () => {
  const fs = memory(model.size)
  const io = await cpuStorage(model, false, deny, fs)
  assert.equal(io.sessionOnly, false)
  const fresh = new Uint8Array(data.length)
  io.read(fresh, { at: 0 })
  assert.deepEqual(fresh, data)
  assert.equal((await io.open(fs.open)).size, model.size)
  assert.throws(() => io.write(data, { at: 0 }), /Invalid/)
  await assert.rejects(
    cpuStorage(model, false, deny, { getDirectory: quota }),
    /No room/,
  )
})
