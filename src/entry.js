const publicRoutes = new Set([
  '',
  '#home',
  '#welcome',
  '#releases',
  '#privacy',
  '#accessibility',
])
const root = document.getElementById('site')
const status = document.getElementById('studio-load')
const title = document.title
let studio

// Keep a single app instance alive across Back, Forward and Home, including
// in-memory drafts. The public document needs no app imports or storage reads.
function showRoute() {
  const hash = location.hash
  const landing = publicRoutes.has(hash)
  const wasPublic = document.body.classList.contains('landing-open')
  document.body.classList.toggle('landing-open', landing)
  if (landing) {
    document.title = title
    const target = document.getElementById(hash.slice(1)) || root
    if (target instanceof HTMLDetailsElement) target.open = true
    if (hash || !wasPublic) {
      target.focus({ preventScroll: true })
      target.scrollIntoView({ block: 'start' })
    }
    return
  }
  if (wasPublic) window.scrollTo(0, 0)
  if (!studio) {
    studio = import('./main.js')
      .then(() => {
        status.hidden = true
        // Provision the public Studio shell only on first use. A cache failure
        // must never block reading, typing, or the deterministic assistant.
        if (import.meta.env.PROD && navigator.serviceWorker)
          navigator.serviceWorker.register('/studio-sw.js', { updateViaCache: 'none' })
            .catch(() => console.warn('Studio could not prepare offline access.'))
      })
      .catch((cause) => {
        status.textContent =
          'Studio could not open. Check your connection and reload. '
        const back = document.createElement('a')
        back.href = '#home'
        back.textContent = 'Return home'
        status.append(back)
        console.error(cause)
      })
  }
}
window.addEventListener('hashchange', showRoute)
showRoute()
