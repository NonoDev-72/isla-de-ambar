// Hacia dónde mover los barcos.

import { best, missing } from '../../../core/bot-utils.ts';
import { NEAR } from '../chart.ts';
import { targets, reach } from '../queries.ts';
import { tileScore, goals } from './goals.ts';
import type { Action } from '../../../core/types.ts';
import type { TidesSeat, TidesView } from '../types.ts';

export function steps(s: TidesView, from: number, goal: number): number { // distancia por mar hasta quedar junto a `goal`
  const all = reach(s, from, 12); let m = Infinity;
  for (const n of NEAR[goal]) if (all[n] !== undefined) m = Math.min(m, all[n]);
  return m;
}

export function sailing(s: TidesView, p: number): Action | null {
  const hand = (s.players[p] as TidesSeat).hand, plan = goals(s, p).find(g => g.a.type === 'deliver' && missing(hand, g.cost) <= 1);
  for (const x of s.ships.filter(y => y.p === p && !y.used)) {
    const value = (at: number) => {
      let n = 0;
      if (plan) n += 9 - steps(s, at, s.ports[plan.a.port].at) * 1.5;
      for (const t of NEAR[at]) { const h = s.hexes[t]; if (h.fog) n += 6; else if (h.kind === 'land' && !s.buildings[t]) n += tileScore(s, p, t) * 0.7; }
      if (!plan) { const d = Math.min(...s.hexes.filter(h => h.fog || (h.kind === 'land' && !s.buildings[h.id])).map(h => steps(s, at, h.id)), 12); n -= d; }
      return n;
    };
    const opts = targets(s, p, 'sail', x.id), here = value(x.at), to = best(opts, value);
    if (to !== null && value(to) > here + 0.5) return { type: 'sail', ship: x.id, at: to };
  }
  return null;
}
