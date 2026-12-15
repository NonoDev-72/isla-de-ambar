// Construcciones, ofrendas y soborno.

import { must } from '../../../core/errors.js';
import { say } from '../../../core/log.js';
import { inMain } from '../../../core/actions.js';
import { getBoard } from '../board.js';
import { PIECES, PIECE_NAME, OFFERING_COST, costs, isClassic } from '../constants.js';
import { count, canSettle, canRoad, canUpgrade } from '../queries.js';
import { pay } from '../economy.js';
import { updateTitles } from '../titles.js';

export const buildActions = {

  build(s, p, a) {
    inMain(s);
    const { type, at } = a;
    must(Object.hasOwn(PIECES, type), 'Construcción desconocida.');
    must(count(s, p, type) < PIECES[type], `No te quedan piezas de ${PIECE_NAME[type].toLowerCase()}.`);
    if (type === 'road') {
      must(canRoad(s, p, at), 'El camino tiene que conectar con los tuyos.');
      pay(s, p, costs(s).road); s.roads[at] = p;
    } else if (type === 'settlement') {
      must(canSettle(s, p, at), 'Ahí no se puede fundar un poblado.');
      pay(s, p, costs(s).settlement); s.buildings[at] = { p, type };
    } else {
      must(canUpgrade(s, p, at, type), type === 'city' ? 'Solo un poblado tuyo puede ser villa.' : 'El faro sustituye a un poblado tuyo en la costa.');
      pay(s, p, costs(s)[type]); s.buildings[at] = { p, type };
    }
    say(s, 'build', { p, type });
    updateTitles(s);
  },

  offering(s, p) {
    inMain(s);
    must(!isClassic(s), 'En la modalidad clásica no hay ofrendas.');
    const n = s.players[p].offerings;
    must(n < OFFERING_COST.length, 'Ya has hecho todas tus ofrendas.');
    pay(s, p, { amber: OFFERING_COST[n] });
    s.players[p].offerings++;
    say(s, 'offering', { p, n: n + 1 });
  },

  bribe(s, p) {
    inMain(s);
    must(s.raider !== null && getBoard(s.seed).tiles[s.raider].verts.some(v => s.buildings[v]?.p === p), 'El Encapuchado no está en tus tierras.');
    pay(s, p, { amber: 1 });
    s.raider = null;
    say(s, 'bribe', { p });
  },

};
