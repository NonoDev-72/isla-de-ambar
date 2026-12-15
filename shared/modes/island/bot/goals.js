// Objetivos del bot, ordenados por interés.

import { missing } from '../../../core/bot-utils.js';
import { best } from '../../../core/bot-utils.js';
import { getBoard } from '../board.js';
import { PIECES, OFFERING_COST, costs, isClassic } from '../constants.js';
import { count, score, targets } from '../queries.js';
import { vertexScore, expansion } from './evaluate.js';

export function goals(s, p) {
  const me = s.players[p], list = [], b = getBoard(s.seed);
  const spots = count(s, p, 'settlement') < PIECES.settlement ? targets(s, p, 'settlement') : [];
  if (spots.length) {
    const at = best(spots, v => vertexScore(s, p, v));
    list.push({ piece: 'settlement', at, cost: costs(s).settlement, n: 10 + vertexScore(s, p, at) * 0.3 });
  }
  if (count(s, p, 'city') < PIECES.city) {
    const at = best(targets(s, p, 'city'), v => vertexScore(s, p, v));
    if (at !== null) list.push({ piece: 'city', at, cost: costs(s).city, n: 9 + vertexScore(s, p, at) * 0.35 });
  }
  if (count(s, p, 'lighthouse') < PIECES.lighthouse) {
    // mejor un faro donde la casilla rinde poco: el sitio fértil se guarda para la villa
    const at = best(targets(s, p, 'lighthouse'), v => -vertexScore(s, p, v));
    if (at !== null) list.push({ piece: 'lighthouse', at, cost: costs(s).lighthouse, n: 9.5 });
  }
  if (!isClassic(s) && me.offerings < OFFERING_COST.length) list.push({ act: 'offering', cost: { amber: OFFERING_COST[me.offerings] }, n: 8.5 - me.offerings * 0.6 });
  if (count(s, p, 'road') < PIECES.road) {
    const plan = expansion(s, p);
    const chase = s.route !== p && me.route >= 4 && me.route + 2 >= Math.max(...s.players.map(x => x.route));
    if (plan && plan.n > 0 && count(s, p, 'settlement') < PIECES.settlement) list.push({ piece: 'road', at: plan.edge, cost: costs(s).road, n: spots.length > 1 ? 3 : 9.4 });
    else if (chase && targets(s, p, 'road').length) {
      const at = best(targets(s, p, 'road'), e => [b.edges[e].a, b.edges[e].b].filter(v => b.verts[v].edges.filter(o => s.roads[o] === p).length === 1).length + Math.random() * 0.5);
      list.push({ piece: 'road', at, cost: costs(s).road, n: 7 });
    }
  }
  if (s.deck) list.push({ act: 'buyCard', cost: costs(s).card, n: 6 });
  // lo que da la victoria este turno va primero
  const left = s.target - score(s, p);
  for (const g of list) if (left <= 1 && g.piece !== 'road' && g.act !== 'buyCard') g.n += 20;
  return list.sort((x, y) => y.n - missing(me.hand, y.cost) * 1.2 - (x.n - missing(me.hand, x.cost) * 1.2));
}
