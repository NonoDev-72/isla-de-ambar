// Diálogos del mar: elegir qué encargo entregar y a qué corsario abordar.
import { h, bagChips } from '../../ui/index.js';
import { BOARD_TARGET } from '../../../../shared/modes/tides/constants.ts';

export function chooseDelivery(game, l) {
  if (l.length === 1) { game.do({ type: 'deliver', port: l[0].port }); return; }
  game.open('¿Qué encargo entregas?', close => h('div.choices', l.map(d => h('button', { onclick: () => { close(); game.do({ type: 'deliver', port: d.port }); } }, h('span.chips', bagChips(game.view.ports[d.port].order))))));
}

export function chooseFight(game, l) {
  const odds = f => Math.max(0, Math.min(6, 7 - (BOARD_TARGET - f.power)));
  game.open('Abordar a un corsario', close => [h('p', 'Pagas 1 de grano y tiras un dado.'), h('div.choices', l.map(f => h('button', { onclick: () => { close(); game.do({ type: 'board', ship: f.ship, corsair: f.corsair }); } },
    h('b', `Ganas con ${odds(f)} de 6 caras`), h('small', `Dado + ${f.power} · botín: ${game.view.corsairs[f.corsair].loot} y 1 de ámbar`))))]);
}
