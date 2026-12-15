// Gran Ruta: el único título de la isla.

import { say } from '../../core/log.ts';
import { ROUTE_MIN } from './constants.ts';
import { routeLength } from './queries.ts';
import type { IslandState } from './types.ts';

export function updateTitles(s: IslandState) {
  const len = s.players.map((_: unknown, p: number) => routeLength(s, p)), best = Math.max(...len);
  if (best < ROUTE_MIN) s.route = null;
  else if (s.route === null || len[s.route] < best) {
    const top = len.flatMap((l, p: number) => l === best ? [p] : []);
    const now = top.length === 1 ? top[0] : null;
    if (now !== s.route && now !== null) say(s, 'route', { p: now, n: best });
    s.route = now;
  }
}
