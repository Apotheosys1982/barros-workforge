export const demo = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Review sample</title>
<style>body{margin:8vw;max-width:36rem;background:#f6f5ee;color:#133e36;font:1.1rem/1.6 system-ui}button{font:inherit;min-height:48px;margin:.3rem;padding:.5rem;color:white;background:#16493a}button:focus-visible{outline:4px solid #a33300}button:disabled{background:#565656}</style>
<h1>Invoice review</h1><p>Authored example · A, B and C</p><p role="status">1 of 3 needs review</p><button id="inspect">Inspect</button><button id="clear">Clear sample</button><button id="reset">Reset</button>
<script>
const byId=id=>document.getElementById(id),show=text=>document.querySelector('p[role]').textContent=text
byId('inspect').onclick=()=>show('B needs review. No action taken.')
byId('clear').onclick=()=>{show('0 of 3 need review');byId('inspect').disabled=true;byId('reset').focus()}
byId('reset').onclick=()=>{show('1 of 3 needs review');byId('inspect').disabled=false;byId('inspect').focus()}
</script></html>`
const manifest = {
  name: 'Desk Notes',
  start_url: './',
  display: 'standalone',
  icons: [192, 512].map((size) => ({
    src: size + '.png',
    type: 'image/png',
    sizes: size + 'x' + size,
  })),
}
const page = `<!doctype html><html lang="en"><meta charset="utf-8"><title>Desk Notes</title>
<link rel="manifest" href="site.webmanifest">
<link rel="icon" href="192.png">
<link rel="apple-touch-icon" href="180.png">
<meta property="og:title" content="Desk Notes">
<meta property="og:type" content="website">
<meta property="og:url" content="https://example.org/notes/">
<meta property="og:image" content="https://example.org/notes/preview.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="Desk Notes">
<meta name="twitter:image" content="https://example.org/notes/preview.png">
<script type="application/ld+json">{"@context":"https://schema.org","@type":"WebApplication","name":"Desk Notes"}</script>
<h1>Desk Notes</h1><p>Fictional identity example. The preview address is illustrative.</p></html>`
export const assets = [
  'index.html',
  'site.webmanifest',
  '192.png',
  '512.png',
  '180.png',
  'preview.png',
]
const originalReview = demo
  .replace('<button id="clear">Clear sample</button>', '')
  .replace(/^byId\('clear'\).*$/m, '')
const originalPage =
  page.slice(0, page.indexOf('<meta property=')) +
  '<h1>Desk Notes</h1><p>Local identity before adding sharing metadata.</p></html>'
export function design(name, original = false) {
  if (
    name === 'review.html' ||
    name === 'index.html' ||
    name === 'site.webmanifest'
  )
    return URL.createObjectURL(
      new Blob(
        [
          name === 'review.html'
            ? original
              ? originalReview
              : demo
            : name === 'index.html'
              ? original
                ? originalPage
                : page
              : JSON.stringify(manifest, null, 2),
        ],
        {
          type: name.endsWith('html')
            ? 'text/html'
            : 'application/manifest+json',
        },
      ),
    )
  const c = document.createElement('canvas'),
    x = c.getContext('2d')
  const preview = name === 'preview.png'
  c.width = preview ? 1200 : parseInt(name)
  c.height = preview ? 630 : c.width
  x.fillStyle = '#153e32'
  x.fillRect(0, 0, c.width, c.height)
  x.fillStyle = '#fff9eb'
  x.font = 'bold ' + c.height * (preview ? 0.23 : 0.69) + 'px Georgia'
  x.textBaseline = 'middle'
  x.textAlign = 'center'
  x.fillText(preview ? 'Desk Notes' : 'N', c.width / 2, c.height * 0.53)
  return c.toDataURL()
}
