import { textbooks } from './volumes.js'
import { promptShelf, resourceShelf } from './prompt-shelf.js'
const links = [
  ['home', 'Home', 'compass'],
  ['textbooks', 'Textbooks', 'book-open'],
  ['modules', 'Learning modules', 'message-circle'],
  ['chat', 'Chat', 'message-circle'],
  ['prompts', 'Prompt Library', 'pen-line'],
  ['coordinator', 'Executive Coordinator', 'arrow-up-right'],
  ['playground', 'Playground', 'arrow-right'],
  ['resources', 'Resources', 'download'],
  ['settings', 'Settings', 'settings-2'],
]
export const navigation = (r, icon) =>
  links
    .map(
      ([id, name, symbol]) =>
        '<a href="#' +
        id +
        '" ' +
        (id === r ? 'aria-current="page"' : '') +
        '>' +
        icon(symbol) +
        name +
        '</a>',
    )
    .join('')
export const pages = {
  textbooks,
  prompts: promptShelf,
  resources: resourceShelf,
  settings: () =>
    `<section class="chapter practice-guide"><h1>Settings</h1><h2>Reading</h2><button data-open="theme">Switch light or dark appearance</button><h2>Intelligence</h2><p>Use the knowledge guide immediately. Optional local generation requires model files and device memory. You choose whether to download.</p><button data-open="ai">Manage Local AI</button><h2>History and privacy</h2><p>Review storage before sharing a device. A saved conversation can contain your own words and drafts. Remove sensitive material before exporting.</p><button data-open="prefs">History, export and storage</button></section>`,
}
