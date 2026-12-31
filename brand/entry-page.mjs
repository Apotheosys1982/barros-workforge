import { readFileSync } from 'node:fs'

const text = (s) =>
  s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const list = (items) =>
  '<ul>' + items.map((s) => '<li>' + text(s) + '</li>').join('') + '</ul>'
const date = ({ date }) =>
  '<time datetime="' +
  text(date) +
  '">' +
  new Date(date + 'T00:00Z').toLocaleDateString('en-US', {
    timeZone: 'UTC',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }) +
  '</time>'

export function entryPage(html) {
  const { channel, releases } = JSON.parse(
    readFileSync('brand/releases.json', 'utf8'),
  )
  const first = releases[0]
  const version = text(first.version)
  const studio = (r) => 'Studio ' + text(r.version.split('studio.').at(-1))
  const label = studio(first) + ' · ' + text(channel.replace(/^Studio guide /, 'Guide '))
  const note = (r) => `<article>
    <div class="kicker">${date(r)} · ${r === first ? label : studio(r)}</div>
    <h3>${text(r.headline || r.title)}</h3>
    <p>${text(r.summary)}</p>
    ${list([...r.highlights, ...r.notes])}
    <p class="limits">${r.limits.map(text).join(' ')}</p>
  </article>`
  const release = `<div class="kicker">${label}</div>
    <h2 id="update-heading">What’s new</h2>
    <div class="edition">v${version} · ${date(first)}</div>
    ${list(first.highlights)}
    <a href="#releases">Full release notes <span aria-hidden="true">↓</span></a>`
  const metadata = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'BARROS WorkForge',
    description:
      'Learn to direct AI through conversations, modules, worked examples and reusable instructions. Explore browser tools and prepare work orders with the Executive Coordinator.',
    applicationCategory: 'EducationalApplication',
    operatingSystem: 'Web browser',
    softwareVersion: first.version,
    dateModified: first.date,
    releaseNotes: '/#releases',
    subjectOf: {
      '@type': 'DigitalDocument',
      url: '/okf/index.md',
      encodingFormat: 'text/markdown',
    },
    publisher: { '@type': 'Organization', name: 'BARROS' },
  }
  return html
    .replace(
      '<!--web-app-->',
      () =>
        '<script type="application/ld+json">' +
        JSON.stringify(metadata).replaceAll('<', '\\u003c') +
        '</script>',
    )
    .replace('<!--update-->', () => release)
    .replace(
      '<!--history-->',
      () =>
        note(first) +
        '<details><summary>Earlier Studio releases</summary>' +
        releases.slice(1).map(note).join('') +
        '</details>',
    )
    .replace('<!--edition-->', () => 'v' + version + ' · ' + text(channel))
}
