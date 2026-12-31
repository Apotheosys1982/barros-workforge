// Refresh the Studio portion of each file while preserving prior release records.
import { readFileSync, writeFileSync } from 'node:fs'
const { channel, releases } = JSON.parse(
  readFileSync('brand/releases.json', 'utf8'),
)
const origin = 'https://review011s--barros-workforge.netlify.app/'
const marker = '<!-- End WorkForge Studio notes -->'
const notes = (r) => `## ${r.title}

${r.summary}

${r.highlights.map((s) => '- ' + s).join('\n')}

${channel} build · ${r.date} · [Open Studio](${origin}#chat) · [Browse modules](${origin}#modules) · [Release history](${origin}#releases)

${r.notes.join('\n\n')}

${r.limits.join('\n\n')}`
for (const file of ['README.md', 'RELEASE-NOTES.md', 'CHANGELOG.md']) {
  const input = readFileSync(file, 'utf8')
  const history = input.includes(marker)
    ? input.split(marker).at(-1).trimStart()
    : input
  const update = (file === 'README.md' ? releases.slice(0, 1) : releases)
    .map(notes)
    .join('\n\n')
  writeFileSync(
    file,
    (file === 'README.md' ? update.slice(1) : update) +
      '\n\n' +
      marker +
      '\n\n' +
      history,
  )
}
