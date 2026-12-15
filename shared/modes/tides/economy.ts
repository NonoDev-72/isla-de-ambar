// Pagos, cobros y exploración.

import { must } from '../../core/errors.ts';
import { RES, bag, total } from '../../core/resources.ts';
import { say } from '../../core/log.ts';
import { NEAR } from './chart.ts';
import { resAt } from './queries.ts';
import type { Bag, Cost, Rand } from '../../core/types.ts';
import type { TidesState } from './types.ts';

export function pay(s: TidesState, p: number, cost: Cost) { must(RES.every(r => s.players[p].hand[r] >= (cost[r] ?? 0)), 'No tienes recursos suficientes.'); for (const r of RES) s.players[p].hand[r] -= cost[r] ?? 0; }

export function grant(s: TidesState, p: number, got: Cost) { for (const r of RES) s.players[p].hand[r] += got[r] ?? 0; if (total(got)) say(s, 'gain', { p, got }); }

export function takeRandom(hand: Bag, rand: Rand) { let k = Math.floor(rand() * total(hand)); const r = RES.find(x => (k -= hand[x]) < 0); if (r) hand[r]--; return r; }

export function explore(s: TidesState, p: number, at: number) {
  const got = bag();
  for (const n of NEAR[at]) if (s.hexes[n].fog) { s.hexes[n].fog = false; got[resAt(s.hexes[n])!]++; s.players[p].found++; }
  if (total(got)) { say(s, 'explore', { p, n: total(got) }); grant(s, p, got); }
}
