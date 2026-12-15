// Pagos, cobros y producción contra el banco.

import { must } from '../../core/errors.ts';
import { RES, bag, total, covers } from '../../core/resources.ts';
import { say } from '../../core/log.ts';
import { yieldFor } from './queries.ts';
import type { Cost, Res } from '../../core/types.ts';
import type { IslandState } from './types.ts';

export function pay(s: IslandState, p: number, cost: Cost) {
  must(covers(s.players[p].hand, cost), 'No tienes recursos suficientes.');
  for (const r of RES) { const n = cost[r] ?? 0; s.players[p].hand[r] -= n; s.bank[r] += n; }
}

export function grant(s: IslandState, p: number, res: Res, n: number) {
  const got = Math.min(n, s.bank[res]);
  s.bank[res] -= got; s.players[p].hand[res] += got;
  return got;
}

export function produce(s: IslandState, sum: number | null, onlyTile: number | null = null) {
  const want = yieldFor(s, sum, onlyTile), n = s.players.length;
  for (let i = 0; i < n; i++) { // si el banco no alcanza, se sirve desde quien tiene el turno
    const p = (s.turn.p + i) % n, got = bag();
    for (const r of RES) got[r] = grant(s, p, r, want[p][r]);
    if (total(got)) say(s, 'gain', { p, got });
  }
}
