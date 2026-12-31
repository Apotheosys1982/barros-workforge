// Fieldnote still owns the stream, consent, hash pin, runtime and dialogue.
// Its random access file is append-only during acquisition. An origin's
// reported quota is no guarantee its next OPFS write can be committed.
import { sha256 } from '@noble/hashes/sha2.js'
import { bytesToHex } from '@noble/hashes/utils.js'

export async function cpuStorage(
  model,
  allow,
  emit,
  storage = navigator.storage,
) {
  let io,
    parts,
    used = 0
  function temporary(at) {
    if (allow !== true) throw Error('Download permission required')
    const chunks = []
    // Copy the exact prefix already consumed by the worker, never the
    // uncommitted part of a short or failed write. Keep the prefix resumable.
    if (io && at) {
      const block = new Uint8Array(Math.min(at, 1024 * 1024))
      for (let pos = 0; pos < at;) {
        const n = io.read(block.subarray(0, Math.min(at - pos, block.length)), {
          at: pos,
        })
        if (!n) throw Error('Could not recover the stored prefix')
        chunks.push(new Blob([block.subarray(0, n)]))
        pos += n
      }
    }
    parts = chunks
    used = at
    const old = io
    io = null
    try {
      old?.close()
    } catch {
      /* full temporary copy verified separately */
    }
    emit('session', { prefix: at })
  }
  try {
    const folder = await (
      await storage.getDirectory()
    ).getDirectoryHandle('cache', { create: allow === true })
    const file = await folder.getFileHandle(model.file, {
      create: allow === true,
    })
    io = await file.createSyncAccessHandle()
    used = io.getSize()
  } catch (err) {
    if (allow !== true || err.name === 'NoModificationAllowedError') {
      io?.close()
      throw err
    }
    temporary(0)
  }
  return {
    getSize: () => used,
    read: (block, options) => io.read(block, options),
    truncate(n) {
      if (n !== 0) throw Error('Only full reset is supported')
      io?.truncate(0)
      used = 0
      if (parts) parts = []
    },
    write(bytes, { at }) {
      if (allow !== true || at !== used || at + bytes.length > model.size)
        throw Error('Invalid model write')
      if (io) {
        let written
        try {
          written = io.write(bytes, { at })
        } catch {
          written = 0
        }
        if (written !== bytes.length) temporary(at)
      }
      if (parts) parts.push(new Blob([bytes]))
      used += bytes.length
      return bytes.length
    },
    flush() {
      try {
        io?.flush()
      } catch {
        temporary(used)
      }
    },
    close() {
      io?.close()
    },
    get sessionOnly() {
      return !!parts
    },
    async open(openStored) {
      if (!parts) return openStored()
      const blob = new Blob(parts)
      parts = []
      // Verify the assembled blob too, including bytes read back at cutover.
      if (blob.size !== model.size) throw Error('Incomplete temporary model')
      const hash = sha256.create()
      const reader = blob.stream().getReader()
      try {
        for (;;) {
          const { done, value } = await reader.read()
          if (done) break
          hash.update(value)
        }
      } finally {
        reader.releaseLock()
      }
      if (bytesToHex(hash.digest()) !== model.sha)
        throw Error('Temporary model integrity mismatch')
      return blob
    },
  }
}

// Read-only Wllama storage backend for an already verified transient Blob.
// No OPFS service is required, and the backend dies with the worker.
export function temporaryStore(model, blob) {
  return {
    isSupported: () => true,
    read: async (key) => (key === model.file ? blob : null),
    getSize: async (key) => (key === model.file ? blob.size : -1),
    list: async () => [{ key: model.file, size: blob.size }],
    write: async () => {
      throw Error('Session model is read only')
    },
    delete: async () => {
      throw Error('Unload the session to release this model')
    },
  }
}
