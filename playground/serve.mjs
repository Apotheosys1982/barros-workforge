import { edition } from './edition.mjs'
import fs from 'node:fs'
import path from 'node:path'
import http from 'node:http'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import apps from './registry.json' with { type: 'json' }
const stage = process.argv.includes('--stage')
const offset = !stage && process.argv.includes('--studio') ? 1000 : 0
const ip = '127.0.0.1',
  host = stage
    ? 'https://review011s--barros-workforge.netlify.app'
    : 'http://127.0.0.1:' + (4840 + offset)
const hash = (b) => createHash('sha256').update(b).digest('hex')
const lock = new URL('./artifacts.json', import.meta.url)
const pin = process.argv.includes('--pin'),
  artifacts = pin ? {} : JSON.parse(fs.readFileSync(lock))
const types = {
  js: 'text/javascript',
  mjs: 'text/javascript',
  css: 'text/css',
  html: 'text/html',
  png: 'image/png',
  webp: 'image/webp',
  jpg: 'image/jpeg',
  svg: 'image/svg+xml',
  woff2: 'font/woff2',
  json: 'application/json',
  wasm: 'application/wasm',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  pdf: 'application/pdf',
  webmanifest: 'application/manifest+json',
  txt: 'text/plain',
  md: 'text/markdown; charset=utf-8',
  ico: 'image/x-icon',
}
function mount(app) {
  const base = app
      ? path.resolve(process.env.WF_OWNERS, app.repo)
      : process.cwd(),
    port = (app?.port || 4840) + offset
  // Allow a recovered build only on the loopback review server. The same
  // source commit, clean checkout and complete content digest remain required.
  const dir =
    !stage && !pin && app?.id === 'fieldnote' && process.env.WF_FIELD_DIST
      ? path.resolve(process.env.WF_FIELD_DIST)
      : path.join(base, app?.path || 'dist')
  const files = new Map()
  if (app) {
    const git = (...a) =>
      execFileSync('git', ['-C', base, ...a], { encoding: 'utf8' }).trim()
    if (
      git('rev-parse', 'HEAD') !== app.commit ||
      git('status', '--porcelain', '--untracked-files=no')
    )
      throw Error(app.id + ' checkout mismatch')
  }
  for (const name of fs.readdirSync(dir, { recursive: true }).sort()) {
    const file = path.join(dir, name)
    if (
      !fs.lstatSync(file).isFile() ||
      !fs.realpathSync(file).startsWith(fs.realpathSync(dir) + '/')
    )
      continue
    if (app && name.endsWith('.html') && name !== app.page) continue
    if (
      app?.id === 'fieldnote' &&
      /worker|sw\.js|wasm|^(?!open\.js).*\.js$/.test(name)
    )
      continue
    const bytes = fs.readFileSync(file)
    files.set('/' + name, { sha: hash(bytes), file, size: bytes.length })
  }
  if (app) {
    if (
      app.id === 'lex' &&
      (JSON.parse(fs.readFileSync(path.join(base, 'package.json'))).version !==
        '0.2.0-rc.2' ||
        !files.has('/assets/index-BwNaP3wn.js') ||
        !app.tag.includes(app.commit.slice(0, 7)))
    )
      throw Error('Lex edition identity changed')
    const digest = hash(
      JSON.stringify([...files].map(([name, f]) => [name, f.sha])),
    )
    const size = [...files.values()].reduce((a, f) => a + f.size, 0)
    if (pin) artifacts[app.id] = { digest, size }
    else if (artifacts[app.id]?.digest !== digest)
      throw Error('Unreviewed build ' + app.id)
    console.log(app.id, digest, size)
  }
  if (pin) return
  const bridge = Buffer.from(
    '(()=>{const config=' +
      JSON.stringify({
        id: app?.id,
        commit: app?.commit,
        database: app?.database,
        host,
      }) +
      ';' +
      fs.readFileSync(new URL('./bridge.js', import.meta.url), 'utf8') +
      '\n})()',
  )
  function serve(req, res) {
    const fail = () => {
      res.writeHead(404)
      res.end()
    }
    if (req.headers.host !== ip + ':' + port || req.method !== 'GET')
      return fail()
    let key = new URL(req.url, host).pathname
    if (key === '/') key = '/' + (app?.page || 'index.html')
    let body
    if (!app && key === '/identity/') key = '/identity/index.html'
    if (key === '/fresh/') key = '/fresh.html'
    if (app && key === '/fresh.html')
      body =
        '<!doctype html><title>Preparing exercise</title><script src="/bridge.js"></script>'
    else if (app && key === '/bridge.js') body = bridge
    else {
      const f = files.get(key)
      if (!f) return fail()
      try {
        body = fs.readFileSync(f.file)
      } catch {
        return fail()
      }
      if (hash(body) !== f.sha) return fail()
    }
    if (app && app.id !== 'fieldnote') body = edition(app.id, key, body)
    const headers = {
      'Content-Type': types[key.split('.').pop()] || 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'Cache-Control': 'no-cache',
      'Permissions-Policy':
        'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
    }
    if (app?.id === 'fieldnote') {
      // Exclude the standalone offline installer. It would cache unrelated workers.
      const original = fs.readFileSync(files.get('/open.js').file)
      const adapted = Buffer.from(
        edition(app.id, '/open.js', original)
          .toString()
          .replace(
            '"serviceWorker"in navigator&&navigator.serviceWorker.register',
            'false&&navigator.serviceWorker.register',
          ),
      )
      if (original.equals(adapted)) throw Error('Fieldnote installer changed')
      if (key === '/open.js') body = adapted
      if (key === '/open.html') {
        const sri = (b) => createHash('sha256').update(b).digest('base64')
        body = body.toString().replaceAll(sri(original), sri(adapted))
      }
    }
    if (app) {
      headers['Content-Security-Policy'] =
        "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self' blob:; connect-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; frame-ancestors " +
        host +
        "; object-src 'none'; base-uri 'none'; form-action 'none'; frame-src 'none'"
      if (key.endsWith('.html')) {
        if (key !== '/fresh.html') {
          const integrity = createHash('sha256').update(bridge).digest('base64')
          body = body
            .toString()
            .replaceAll(
              'href=' + String.fromCharCode(34) + app.url,
              'href=' + String.fromCharCode(34) + '/',
            )
            .replace(
              /<head>/i,
              '<head><script src="/bridge.js" integrity="sha256-' +
                integrity +
                '"></script>',
            )
            .replace(
              "script-src 'sha256-",
              "script-src 'sha256-" + integrity + "' 'sha256-",
            )
        }
      }
    } else
      headers['Content-Security-Policy'] =
        "frame-ancestors 'none'; object-src 'none'; frame-src " +
        apps.map((a) => 'http://' + ip + ':' + (a.port + offset)).join(' ')
    res.writeHead(200, headers)
    res.end(body)
  }
  if (!stage) {
    http.createServer(serve).listen(port, ip)
    return
  }
  const target = path.resolve('evidence/preview', app?.id || 'host')
  fs.rmSync(target, { recursive: true, force: true })
  fs.mkdirSync(target, { recursive: true })
  if (!app) {
    fs.cpSync(dir, target, { recursive: true })
    const file = path.join(target, '_headers')
    const peers = apps
      .map((a) => 'https://wf011s-' + a.id + '--barros-workforge.netlify.app')
      .join(' ')
    fs.writeFileSync(
      file,
      fs
        .readFileSync(file, 'utf8')
        .replaceAll(
          "frame-ancestors 'none';",
          "frame-ancestors 'none'; frame-src " + peers + ';',
        ),
    )
    return
  }
  for (const key of [...files.keys(), '/bridge.js', '/fresh.html']) {
    if (key === '/_headers') continue
    const file = path.join(
      target,
      key === '/' + app.page
        ? 'index.html'
        : key === '/fresh.html'
          ? 'fresh/index.html'
          : key,
    )
    fs.mkdirSync(path.dirname(file), { recursive: true })
    serve(
      { headers: { host: ip + ':' + port }, method: 'GET', url: key },
      {
        writeHead(code, h) {
          if (code !== 200) throw Error(key)
          if (key === '/' + app.page) {
            delete h['Content-Type']
            fs.writeFileSync(
              path.join(target, '_headers'),
              '/*\n  X-Robots-Tag: noindex, nofollow\n' +
                Object.entries(h)
                  .map(([k, v]) => '  ' + k + ': ' + v)
                  .join('\n') +
                '\n',
            )
          }
        },
        end(bytes) {
          fs.writeFileSync(file, bytes)
        },
      },
    )
  }
}
apps.forEach(mount)
if (pin) fs.writeFileSync(lock, JSON.stringify(artifacts, null, 2) + '\n')
else {
  mount(null)
  console.log(host + '/#playground')
}
