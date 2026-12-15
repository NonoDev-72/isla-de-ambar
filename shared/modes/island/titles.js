// Gran Ruta: el único título de la isla.

import { say } from '../../core/log.js';
import { ROUTE_MIN } from './constants.js';
import { routeLength } from './queries.js';

export function updateTitles(s) {
  const len = s.players.map((_, p) => routeLength(s, p)), best = Math.max(...len);
  if (best < ROUTE_MIN) s.route = null;
  else if (s.route === null || len[s.route] < best) {
    const top = len.flatMap((l, p) => l === best ? [p] : []);
    const now = top.length === 1 ? top[0] : null;
    if (now !== s.route && now !== null) say(s, 'route', { p: now, n: best });
    s.route = now;
  }
}
