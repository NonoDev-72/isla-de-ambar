// Primer refugio con su barco y segundo refugio.

import { must } from '../../../core/errors.js';
import { bag } from '../../../core/resources.js';
import { say } from '../../../core/log.js';
import { targets, resAt } from '../queries.js';
import { grant, explore } from '../economy.js';

export const setupActions = {

  place(s, p, a) {
    must(s.phase === 'setup', 'La colocación inicial ya terminó.');
    const { setup } = s, second = setup.i >= s.players.length;
    if (setup.last === null) {
      must(targets(s, p, 'refuge').includes(a.at), 'Elige una casilla de costa libre.');
      s.buildings[a.at] = { p, type: 'refuge' }; say(s, 'build', { p, type: 'refuge' });
      if (second) grant(s, p, { ...bag(), [resAt(s.hexes[a.at])]: 1 });
      else { setup.last = a.at; return; } // solo el primer refugio trae barco
    } else {
      must(targets(s, p, 'ship').includes(a.at), 'El barco sale junto a tu refugio.');
      s.ships.push({ id: s.ships.length, p, at: a.at }); say(s, 'build', { p, type: 'ship' }); explore(s, p, a.at);
      setup.last = null;
    }
    if (++setup.i === setup.order.length) { s.phase = 'roll'; s.turn = { p: setup.order[0], n: 1 }; say(s, 'turn', { p: s.turn.p }); }
  },

};
