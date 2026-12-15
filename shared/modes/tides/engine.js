// «Mareas y Corsarios»: modo naval de diseño propio.
// Las construcciones ocupan casillas enteras, los barcos navegan de casilla en casilla,
// la marea decide cuánto avanzan y los corsarios persiguen a quien más carga lleva.
// Misma interfaz que la isla (createGame, applyAction, viewFor), así que comparte mesa y servidor.

import { must } from '../../core/errors.js';
import { shuffle } from '../../core/random.js';
import { bag, total } from '../../core/resources.js';
import { makeApplyAction } from '../../core/actions.js';
import { NEAR, dist, makeChart, makeOrder } from './chart.js';
import { score } from './queries.js';
import { ACTIONS } from './actions/index.js';

export { NEAR, dist } from './chart.js';
export * from './constants.js';
export * from './queries.js';

export function createGame({ players, seed = 1, target = 15, rand = Math.random }) {
  must(players.length >= 2 && players.length <= 4, 'Se juega de 2 a 4 personas.');
  const n = players.length, first = Math.floor(rand() * n), round = [...Array(n)].map((_, i) => (first + i) % n), hexes = makeChart(rand);
  const calm = shuffle(hexes.filter(h => h.kind === 'sea' && NEAR[h.id].every(x => hexes[x].kind !== 'land' || hexes[x].fog)), rand);
  const lairs = [...calm, ...hexes.filter(h => h.kind === 'sea')];
  const c2 = lairs.find(h => h !== lairs[0] && dist(h, lairs[0]) >= 3) ?? lairs[1];
  return {
    mode: 'tides', seed, target, hexes,
    players: players.map(name => ({ name, hand: { ...bag(), wood: 2, clay: 1, wool: 2, grain: 1 }, trophies: 0, orders: 0, found: 0 })),
    buildings: {}, ships: [], corsairs: [lairs[0], c2].map(h => ({ at: h.id, hold: bag() })),
    ports: hexes.filter(h => h.kind === 'port').map(h => ({ at: h.id, order: makeOrder(rand) })),
    tide: 1, phase: 'setup', setup: { order: [...round, ...[...round].reverse()], i: 0, last: null },
    turn: { p: first, n: 0 }, dice: null, trade: null, winner: null, log: [], seq: 0,
  };
}

export const applyAction = makeApplyAction({ actions: ACTIONS, offTurn: ['reply'], score });

export function viewFor(s, p) {
  const v = structuredClone(s), over = s.phase === 'over';
  delete v.seed;
  v.hexes = v.hexes.map(h => h.fog ? { id: h.id, q: h.q, r: h.r, kind: 'land', fog: true } : h); // lo oculto no sale del servidor
  v.corsairs.forEach(c => { c.loot = total(c.hold); delete c.hold; });
  v.players.forEach((x, i) => { x.handCount = total(x.hand); x.points = score(s, i); if (i !== p && !over) delete x.hand; });
  v.you = p;
  return v;
}
