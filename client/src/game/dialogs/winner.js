// Resultado final con el desglose de puntos de cada jugador.
import { h, dialog } from '../../ui/index.js';

export function showWinner(game) {
  const v = game.view;
  game.winModal?.close();
  const order = v.players.map((_, i) => i).sort((a, b) => v.players[b].points - v.players[a].points);
  game.winModal = dialog(v.winner === v.you && !game.hotseat ? '¡Has ganado!' : `Gana ${v.players[v.winner].name}`, close => [
    h('div.scroll', h('table', h('thead', h('tr', ['', 'Total', ...Object.keys(game.variant.tally(game, 0))].map(x => h('th', x)))),
      h('tbody', order.map(i => h('tr', { style: { '--c': `var(--p${game.colors(i)})` } }, h('th', v.players[i].name), h('td.tot', String(v.players[i].points)), Object.values(game.variant.tally(game, i)).map(n => h('td', String(n)))))))),
    h('div.acts', game.onAgain && h('button.primary', { onclick: () => { close(); game.onAgain(); } }, 'Jugar otra'), h('button', { onclick: () => { close(); game.onExit(true); } }, 'Volver al inicio'))], { cls: 'wide' });
}
