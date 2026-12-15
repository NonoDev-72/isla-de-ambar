// Motor de reglas de «Isla de Ámbar». Sin dependencias ni DOM: lo usan igual el
// navegador (partidas locales) y el servidor (partidas online).
//
//   createGame({ players, seed, target, rand })     → estado inicial (JSON puro)
//   applyAction(state, jugador, acción, rand)       → estado nuevo, o lanza RuleError
//   viewFor(state, jugador)                         → lo que ese jugador puede ver
//
// Esta es la puerta de entrada de la modalidad: reexporta lo que usan la interfaz y los bots.

import { must } from '../../core/errors.ts';
import { shuffle } from '../../core/random.ts';
import { bag, total } from '../../core/resources.ts';
import { makeApplyAction } from '../../core/actions.ts';
import { MODES } from '../catalog.ts';
import { CARDS, BANK } from './constants.ts';
import { score, routeLength } from './queries.ts';
import { ACTIONS } from './actions/index.ts';
import type { Rand } from '../../core/types.ts';
import type { IslandState, IslandView } from './types.ts';

export { RuleError } from '../../core/errors.ts';
export { RES, RES_NAME, TERRAIN_RES, total, covers } from '../../core/resources.ts';
export { currentPlayer, waitingFor } from '../../core/turn.ts';
export { getBoard, PIPS } from './board.ts';
export * from './constants.ts';
export * from './queries.ts';

export function createGame({ players, seed, mode = 'amber', target = MODES[mode].target, rand = Math.random }: { players: string[]; seed: number; mode?: string; target?: number; rand?: Rand }): IslandState {
  must(players.length >= 2 && players.length <= 4, 'Se juega de 2 a 4 personas.');
  const n = players.length, first = Math.floor(rand() * n);
  const round = [...Array(n)].map((_, i) => (first + i) % n);
  return {
    seed, mode, target,
    players: players.map(name => ({ name, hand: { ...bag(), amber: 1 }, cards: [], offerings: 0 })),
    bank: { ...BANK, amber: BANK.amber - n },
    deck: shuffle(Object.entries(CARDS).flatMap(([k, c]) => Array(c.n).fill(k)), rand),
    buildings: {}, roads: {},
    raider: null, // null = en la laguna
    route: null,
    phase: 'setup', setup: { order: [...round, ...[...round].reverse()], i: 0, last: null },
    turn: { p: first, n: 0 },
    dice: null, trade: null, winner: null,
    log: [], seq: 0,
  };
}

export const applyAction = makeApplyAction({
  actions: ACTIONS, offTurn: ['reply'], score,
  prepare: a => a.type === 'build' ? { type: a.piece, at: a.at } : a,
});

/** Copia del estado sin la información secreta de los demás. `p` null = espectador. */
export function viewFor(s: IslandState, p: number | null): IslandView {
  const v: any = structuredClone(s), over = s.phase === 'over';
  v.deck = s.deck.length;
  v.players.forEach((pl: any, i: number) => {
    pl.handCount = total(pl.hand); pl.cardCount = pl.cards.length;
    if (i !== p && !over) { delete pl.hand; delete pl.cards; }
    pl.points = score(s, i);
    pl.route = routeLength(s, i);
  });
  v.you = p;
  return v as IslandView;
}
