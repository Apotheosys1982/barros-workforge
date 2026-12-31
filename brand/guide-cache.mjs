// Only the static first-party Studio entry, its compiled modules and styles.
// Keep runtime models, downloads, external requests and user data outside it.
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

export function guideCache() {
  return {
    name: 'studio-offline-guide',
    apply: 'build',
    enforce: 'post',
    generateBundle: { order: 'post', handler(options, bundle) {
      const files = Object.keys(bundle).filter(name =>
        name === 'index.html' || /^assets\/[^/]+\.(?:js|css|woff2?|webp|png)$/.test(name)
      ).sort()
      if (!files.includes('index.html')) this.error('Missing public entry')
      const pins = Object.fromEntries(files.map(name => {
        const asset = bundle[name]
        const data = asset.type === 'chunk' ? asset.code : asset.source
        return ['/' + name, 'sha256-' + createHash('sha256').update(data).digest('base64')]
      }))
      for (const file of ['workforge-32.png', 'workforge-192.png', 'workforge-512.png',
        'apple-touch-icon.png', 'manifest.webmanifest']) {
        pins['/' + file] = 'sha256-' + createHash('sha256')
          .update(readFileSync(new URL('../public/' + file, import.meta.url))).digest('base64')
      }
      const revision = createHash('sha256').update(JSON.stringify(pins)).digest('hex')
      this.emitFile({
        type: 'asset', fileName: 'studio-sw.js',
        source: '(' + installGuide.toString() + ')(' + JSON.stringify(pins) + ',' + JSON.stringify(revision) + ')',
      })
    } },
  }
}

function installGuide(pins, revision) {
  const prefix = 'workforge-studio-'
  const name = prefix + revision
  self.addEventListener('install', event => {
    event.waitUntil((async () => {
      const cache = await caches.open(name)
      await cache.addAll(Object.entries(pins).map(([url, integrity]) =>
        new Request(url, { integrity, cache: 'reload', credentials: 'omit' })
      ))
    })())
  })
  self.addEventListener('activate', event => {
    event.waitUntil((async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith(prefix) && key !== name) await caches.delete(key)
      }
      await self.clients.claim()
    })())
  })
  self.addEventListener('fetch', event => {
    const req = event.request
    const url = new URL(req.url)
    if (req.method !== 'GET' || url.origin !== self.location.origin) return
    const entry = req.mode === 'navigate' && ['/', '/index.html'].includes(url.pathname)
    const path = entry ? '/index.html' : url.pathname
    if (!Object.hasOwn(pins, path) || (!entry && url.search)) return
    event.respondWith((async () => {
      if (entry && self.navigator.onLine !== false) {
        try { return await fetch(req) } catch { /* offline */ }
      }
      return (await caches.match(path, { cacheName: name })) || fetch(req)
    })())
  })
}
