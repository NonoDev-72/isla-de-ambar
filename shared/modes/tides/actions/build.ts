// Construir refugios, mejoras y barcos.

import { must } from '../../../core/errors.ts';
import { say } from '../../../core/log.ts';
import { inMain } from '../../../core/actions.ts';
import { BUILD } from '../constants.ts';
import { pieces, targets } from '../queries.ts';
import { pay, explore } from '../economy.ts';
import type { Action } from '../../../core/types.ts';
import type { BuildKind, TidesState } from '../types.ts';

export const buildActions = {

  build(s: TidesState, p: number, a: Action) {
    inMain(s);
    must(typeof a.piece === 'string' && Object.hasOwn(BUILD, a.piece), 'Construcción desconocida.');
    const type = a.piece as BuildKind, at = a.at;
    must(pieces(s, p, type) < BUILD[type].max, 'No te quedan piezas de ese tipo.');
    must(targets(s, p, type).includes(at), 'Ahí no se puede construir.');
    pay(s, p, BUILD[type].cost);
    if (type === 'ship') { s.ships.push({ id: s.ships.length, p, at, used: true }); explore(s, p, at); } else s.buildings[at] = { p, type };
    say(s, 'build', { p, type });
  },

};
