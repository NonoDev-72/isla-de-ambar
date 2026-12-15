// Colocación inicial de poblados y caminos.

import { must } from '../../../core/errors.js';
import { bag } from '../../../core/resources.js';
import { say } from '../../../core/log.js';
import { getBoard } from '../board.js';
import { produces } from '../constants.js';
import { canSettle, canRoad } from '../queries.js';
import { grant } from '../economy.js';

export const setupActions = {

  place(s, p, a) {
    must(s.phase === 'setup', 'La colocación inicial ya terminó.');
    const { setup } = s;
    if (setup.last === null) {
      must(canSettle(s, p, a.at), 'Ahí no se puede fundar un poblado.');
      s.buildings[a.at] = { p, type: 'settlement' };
      setup.last = a.at;
      say(s, 'build', { p, type: 'settlement' });
      if (setup.i >= s.players.length) { // el segundo poblado trae su primera cosecha
        const got = bag();
        for (const t of getBoard(s.seed).verts[a.at].tiles) {
          const r = produces(s, getBoard(s.seed).tiles[t]);
          if (r) got[r] += grant(s, p, r, 1);
        }
        say(s, 'gain', { p, got });
      }
      return;
    }
    must(canRoad(s, p, a.at), 'El camino debe salir del poblado que acabas de fundar.');
    s.roads[a.at] = p;
    say(s, 'build', { p, type: 'road' });
    setup.last = null;
    if (++setup.i === setup.order.length) {
      s.phase = 'roll'; s.turn = { p: setup.order[0], n: 1 };
      say(s, 'turn', { p: s.turn.p });
    }
  },

};
