// Motor de reglas de «Isla de Ámbar». Sin dependencias ni DOM: lo usan igual el
// navegador (partidas locales) y el servidor (partidas online).
//
//   createGame({ players, seed, target, rand })     → estado inicial (JSON puro)
//   applyAction(state, jugador, acción, rand)       → estado nuevo, o lanza RuleError
//   viewFor(state, jugador)                         → lo que ese jugador puede ver
//
// Esta es la puerta de entrada de la modalidad: reexporta lo que usan la interfaz y los bots.

import { must } from '../../core/errors.js';
import { shuffle } from '../../core/random.js';
import { bag, total } from '../../core/resources.js';
import { makeApplyAction } from '../../core/actions.js';
import { MODES } from '../catalog.js';
import { CARDS, BANK } from './constants.js';
import { score, routeLength } from './queries.js';
import { ACTIONS } from './actions/index.js';

export { RuleError } from '../../core/errors.js';
export { RES, RES_NAME, TERRAIN_RES, total, covers } from '../../core/resources.js';
export { currentPlayer, waitingFor } from '../../core/turn.js';
export { getBoard, PIPS } from './board.js';
export * from './constants.js';
export * from './queries.js';

export function createGame({ players, seed, mode = 'amber', target = MODES[mode].target, rand = Math.random }) {
  must(players.length >= 2 && players.length <= 4, 'Se juega de 2 a 4 personas.');
  const classic = mode === 'classic', n = players.length, first = Math.floor(rand() * n);
  const round = [...Array(n)].map((_, i) => (first + i) % n);
  return {
    seed, mode, target,
    players: players.map(name => ({ name, hand: { ...bag(), amber: classic ? 0 : 1 }, cards: [], lookouts: 0, offerings: 0 })),
    bank: { ...BANK, amber: classic ? 0 : BANK.amber - n },
    deck: shuffle(Object.entries(CARDS).filter(([k]) => !classic || k !== 'tide').flatMap(([k, c]) => Array(c.n).fill(k)), rand),
    buildings: {}, roads: {},
    raider: null, // null = en la laguna
    route: null, guard: null,
    phase: 'setup', setup: { order: [...round, ...[...round].reverse()], i: 0, last: null },
    turn: { p: first, n: 0 },
    dice: null, discards: {}, trade: null, winner: null,
    log: [], seq: 0,
  };
}

export const applyAction = makeApplyAction({
  actions: ACTIONS, offTurn: ['discard', 'reply'], score,
  prepare: a => a.type === 'build' ? { type: a.piece, at: a.at } : a,
});

/** Copia del estado sin la información secreta de los demás. `p` null = espectador. */
export function viewFor(s, p) {
  const v = structuredClone(s), over = s.phase === 'over';
  v.deck = s.deck.length;
  v.players.forEach((pl, i) => {
    pl.handCount = total(pl.hand); pl.cardCount = pl.cards.length;
    if (i !== p && !over) { delete pl.hand; delete pl.cards; }
    pl.points = score(s, i, { hidden: over || i === p });
    pl.route = routeLength(s, i);
  });
  for (const e of v.log) if (e.t === 'steal' && e.p !== p && e.from !== p) delete e.res;
  v.you = p;
  return v;
}
