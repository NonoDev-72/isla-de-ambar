// Los corsarios navegan hacia quien más carga lleva y le roban.

import { total } from '../../core/resources.js';
import { say } from '../../core/log.js';
import { CORSAIR_STEPS, HEAVY } from './constants.js';
import { NEAR } from './chart.js';
import { score, freeSea, watched } from './queries.js';
import { takeRandom } from './economy.js';

/** Cada corsario navega hacia quien lleva más recursos y le roba si lo alcanza. */
export function corsairsSail(s, rand) {
  say(s, 'wind', { kind: 'corsairs' });
  for (const [i, c] of s.corsairs.entries()) {
    const prey = s.players.map((x, p) => p).sort((a, b) => total(s.players[b].hand) - total(s.players[a].hand) || score(s, b) - score(s, a));
    const spots = p => [...s.ships.filter(x => x.p === p).map(x => x.at), ...Object.keys(s.buildings).map(Number).filter(h => s.buildings[h].p === p)].filter(h => !watched(s, h, p));
    const victim = prey.find(p => total(s.players[p].hand) && spots(p).length); if (victim === undefined) continue;
    const goal = new Set(spots(victim).flatMap(h => NEAR[h]).filter(h => s.hexes[h].kind === 'sea'));
    const here = { [c.at]: null }, queue = [c.at]; let end = goal.has(c.at) ? c.at : null;
    while (queue.length && end === null) {
      const a = queue.shift();
      for (const b of NEAR[a]) if (here[b] === undefined && freeSea(s, b) && !watched(s, b)) { here[b] = a; queue.push(b); if (goal.has(b)) { end = b; break; } }
    }
    if (end === null) continue;
    const path = []; for (let a = end; a !== c.at; a = here[a]) path.unshift(a);
    if (path.length) c.at = path[Math.min(CORSAIR_STEPS, path.length) - 1];
    say(s, 'corsair', { i, at: c.at });
    if (!goal.has(c.at)) continue;
    const hand = s.players[victim].hand, n = Math.min(total(hand), total(hand) > HEAVY ? 2 : 1);
    for (let k = 0; k < n; k++) c.hold[takeRandom(hand, rand)]++;
    say(s, 'plunder', { p: victim, n });
  }
}
