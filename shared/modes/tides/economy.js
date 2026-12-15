// Pagos, cobros y exploración.

import { must } from '../../core/errors.js';
import { RES, bag, total } from '../../core/resources.js';
import { say } from '../../core/log.js';
import { NEAR } from './chart.js';
import { resAt } from './queries.js';

export function pay(s, p, cost) { must(RES.every(r => s.players[p].hand[r] >= (cost[r] ?? 0)), 'No tienes recursos suficientes.'); for (const r of RES) s.players[p].hand[r] -= cost[r] ?? 0; }

export function grant(s, p, got) { for (const r of RES) s.players[p].hand[r] += got[r] ?? 0; if (total(got)) say(s, 'gain', { p, got }); }

export function takeRandom(hand, rand) { let k = Math.floor(rand() * total(hand)); const r = RES.find(x => (k -= hand[x]) < 0); if (r) hand[r]--; return r; }

export function explore(s, p, at) {
  const got = bag();
  for (const n of NEAR[at]) if (s.hexes[n].fog) { s.hexes[n].fog = false; got[resAt(s.hexes[n])]++; s.players[p].found++; }
  if (total(got)) { say(s, 'explore', { p, n: total(got) }); grant(s, p, got); }
}
