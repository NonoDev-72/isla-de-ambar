// Objetivos del bot, ordenados por interés.

import { missing } from '../../../core/bot-utils.ts';
import { best } from '../../../core/bot-utils.ts';
import { getBoard } from '../board.ts';
import { PIECES, OFFERING_COST, costs } from '../constants.ts';
import { count, score, targets } from '../queries.ts';
import { vertexScore, expansion } from './evaluate.ts';
import type { Cost } from '../../../core/types.ts';
import type { IslandSeat, IslandView } from '../types.ts';

export interface Goal { piece?: string; act?: string; at?: number; cost: Cost; n: number }

export function goals(s: IslandView, p: number): Goal[] {
  const me = s.players[p] as IslandSeat, list: Goal[] = [], b = getBoard(s.seed);
  const spots = count(s, p, 'settlement') < PIECES.settlement ? targets(s, p, 'settlement') : [];
  if (spots.length) {
    const at = best(spots, v => vertexScore(s, p, v))!;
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
  if (me.offerings < OFFERING_COST.length) list.push({ act: 'offering', cost: { amber: OFFERING_COST[me.offerings] }, n: 8.5 - me.offerings * 0.6 });
  if (count(s, p, 'road') < PIECES.road) {
    const plan = expansion(s, p);
    const chase = s.route !== p && me.route >= 4 && me.route + 2 >= Math.max(...s.players.map(x => x.route));
    if (plan && plan.n > 0 && count(s, p, 'settlement') < PIECES.settlement) list.push({ piece: 'road', at: plan.edge, cost: costs(s).road, n: spots.length > 1 ? 3 : 9.4 });
    else if (chase && targets(s, p, 'road').length) {
      const at = best(targets(s, p, 'road'), e => [b.edges[e].a, b.edges[e].b].filter(v => b.verts[v].edges.filter(o => s.roads[o] === p).length === 1).length + Math.random() * 0.5);
      list.push({ piece: 'road', at: at!, cost: costs(s).road, n: 7 });
    }
  }
  if (s.deck) list.push({ act: 'buyCard', cost: costs(s).card, n: 6 });
  // lo que da la victoria este turno va primero
  const left = s.target - score(s, p);
  for (const g of list) if (left <= 1 && g.piece !== 'road' && g.act !== 'buyCard') g.n += 20;
  return list.sort((x, y) => y.n - missing(me.hand, y.cost) * 1.2 - (x.n - missing(me.hand, x.cost) * 1.2));
}
