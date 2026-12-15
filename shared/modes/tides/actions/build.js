// Construir refugios, mejoras y barcos.

import { must } from '../../../core/errors.js';
import { say } from '../../../core/log.js';
import { inMain } from '../../../core/actions.js';
import { BUILD } from '../constants.js';
import { pieces, targets } from '../queries.js';
import { pay, explore } from '../economy.js';

export const buildActions = {

  build(s, p, a) {
    inMain(s);
    const type = a.piece, at = a.at;
    must(typeof type === 'string' && Object.hasOwn(BUILD, type), 'Construcción desconocida.');
    must(pieces(s, p, type) < BUILD[type].max, 'No te quedan piezas de ese tipo.');
    must(targets(s, p, type).includes(at), 'Ahí no se puede construir.');
    pay(s, p, BUILD[type].cost);
    if (type === 'ship') { s.ships.push({ id: s.ships.length, p, at, used: true }); explore(s, p, at); } else s.buildings[at] = { p, type };
    say(s, 'build', { p, type });
  },

};
