// Navegar, abordar y entregar encargos.

import { must } from '../../../core/errors.js';
import { bag } from '../../../core/resources.js';
import { say } from '../../../core/log.js';
import { inMain } from '../../../core/actions.js';
import { BOARD_TARGET } from '../constants.js';
import { dist, makeOrder } from '../chart.js';
import { targets, boardings, deliveries, freeSea, watched } from '../queries.js';
import { grant, pay, explore } from '../economy.js';

const own = (s, p, id) => { const x = s.ships.find(y => y.id === id && y.p === p); must(x, 'Ese barco no es tuyo.'); return x; };

export const seaActions = {

  sail(s, p, a) {
    inMain(s);
    const x = own(s, p, a.ship); must(!x.used, 'Ese barco ya ha navegado este turno.');
    must(targets(s, p, 'sail', x.id).includes(a.at), 'El barco no llega hasta ahí.');
    x.at = a.at; x.used = true; say(s, 'sail', { p }); explore(s, p, a.at);
  },

  board(s, p, a, rand) {
    inMain(s);
    const fight = boardings(s, p).find(f => f.ship === a.ship && f.corsair === a.corsair); must(fight, 'Ese barco no puede abordar a ningún corsario.');
    pay(s, p, { grain: 1 });
    const x = own(s, p, a.ship), c = s.corsairs[a.corsair], d = 1 + Math.floor(rand() * 6), won = d + fight.power >= BOARD_TARGET;
    x.fought = true; say(s, 'board', { p, d, power: fight.power, won });
    if (!won) { x.used = true; return; }
    s.players[p].trophies++;
    const loot = { ...c.hold }; loot.amber++; c.hold = bag(); grant(s, p, loot);
    const far = s.hexes.filter(h => freeSea(s, h.id) && !watched(s, h.id)).sort((m, n) => Math.min(...s.ships.map(y => dist(s.hexes[y.at], n))) - Math.min(...s.ships.map(y => dist(s.hexes[y.at], m))));
    if (far.length) c.at = far[Math.floor(rand() * Math.min(4, far.length))].id; // vuelve otro por mar abierto
  },

  deliver(s, p, a, rand) {
    inMain(s);
    must(deliveries(s, p).some(d => d.port === a.port), 'Necesitas un barco junto a ese puerto.');
    pay(s, p, s.ports[a.port].order); s.players[p].orders++; s.ports[a.port].order = makeOrder(rand);
    say(s, 'deliver', { p });
  },

};
