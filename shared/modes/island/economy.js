// Pagos, cobros y producción contra el banco.

import { must } from '../../core/errors.js';
import { RES, bag, total, covers } from '../../core/resources.js';
import { say } from '../../core/log.js';
import { yieldFor } from './queries.js';

export function pay(s, p, cost) {
  must(covers(s.players[p].hand, cost), 'No tienes recursos suficientes.');
  for (const r of RES) { const n = cost[r] ?? 0; s.players[p].hand[r] -= n; s.bank[r] += n; }
}

export function grant(s, p, res, n) {
  const got = Math.min(n, s.bank[res]);
  s.bank[res] -= got; s.players[p].hand[res] += got;
  return got;
}

export function produce(s, sum, onlyTile = null) {
  const want = yieldFor(s, sum, onlyTile), n = s.players.length;
  for (let i = 0; i < n; i++) { // si el banco no alcanza, se sirve desde quien tiene el turno
    const p = (s.turn.p + i) % n, got = bag();
    for (const r of RES) got[r] = grant(s, p, r, want[p][r]);
    if (total(got)) say(s, 'gain', { p, got });
  }
}
