// Valor de cada casilla y objetivos del bot.

import { best, missing } from '../../../core/bot-utils.ts';
import { BUILD, UPGRADES } from '../constants.ts';
import { NEAR } from '../chart.ts';
import { targets, pieces, resAt, deliveries, score } from '../queries.ts';
import type { Action, Cost, Res } from '../../../core/types.ts';
import type { TidesSeat, TidesView } from '../types.ts';

export interface Goal { a: Action; cost: Cost; n: number; far?: boolean }

const BONUS: Partial<Record<Res, number>> = { wood: 0.6, clay: 0.4, wool: 0.4, grain: 0.3 };

/** Valor de una casilla para fundar: recurso nuevo, número nuevo y salida al mar. */
export function tileScore(s: TidesView, p: number, at: number) {
  const mine = Object.keys(s.buildings).map(Number).filter(h => s.buildings[h].p === p).map(h => s.hexes[h]), h = s.hexes[at], r = resAt(h);
  return 2 + (mine.some(x => resAt(x) === r) ? 0 : 1.5) + (mine.some(x => x.num === h.num) ? 0 : 1.2) + (r ? BONUS[r] ?? 0 : 0)
    + NEAR[at].filter(n => s.hexes[n].kind === 'land' && !s.buildings[n]).length * 0.25;
}

export function goals(s: TidesView, p: number): Goal[] {
  const hand = (s.players[p] as TidesSeat).hand, out: Goal[] = [], left = s.target - score(s, p);
  const spots = pieces(s, p, 'refuge') < BUILD.refuge.max ? targets(s, p, 'refuge') : [];
  if (spots.length) out.push({ a: { type: 'build', piece: 'refuge', at: best(spots, h => tileScore(s, p, h))! }, cost: BUILD.refuge.cost, n: 9 });
  for (const t of UPGRADES) if (pieces(s, p, t) < BUILD[t].max) {
    const at = targets(s, p, t); if (!at.length) continue;
    out.push({ a: { type: 'build', piece: t, at: best(at, h => t === 'farm' ? (['wood', 'clay', 'wool'].includes(resAt(s.hexes[h])!) ? 1 : 0) : -tileScore(s, p, h)) }, cost: BUILD[t].cost, n: 8 + (t === 'farm' ? 0.6 : t === 'market' && !pieces(s, p, t) ? 0.8 : 0) });
  }
  if (pieces(s, p, 'ship') < 2 && s.turn.n > 8 && targets(s, p, 'ship').length) out.push({ a: { type: 'build', piece: 'ship', at: targets(s, p, 'ship')[0] }, cost: BUILD.ship.cost, n: 6 });
  s.ports.forEach((o, i: number) => { const d = deliveries(s, p).some(x => x.port === i); out.push({ a: { type: 'deliver', port: i }, cost: o.order, n: (d ? 11 : 7.5) + (left <= 2 ? 6 : 0), far: !d }); });
  return out.sort((x, y) => y.n - missing(hand, y.cost) * 1.4 - (x.n - missing(hand, x.cost) * 1.4));
}
