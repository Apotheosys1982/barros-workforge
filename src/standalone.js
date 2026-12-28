import { mountBoard } from './board.js'
mountBoard(
  document.getElementById('board'),
  JSON.parse(document.getElementById('config').textContent),
)
