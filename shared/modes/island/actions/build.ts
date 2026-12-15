// Construcciones, ofrendas y soborno.

import { must } from '../../../core/errors.ts';
import { say } from '../../../core/log.ts';
import { inMain } from '../../../core/actions.ts';
import { getBoard } from '../board.ts';
import { PIECES, PIECE_NAME, OFFERING_COST, costs } from '../constants.ts';
import { count, canSettle, canRoad, canUpgrade } from '../queries.ts';
import { pay } from '../economy.ts';
import { updateTitles } from '../titles.ts';
import type { Action } from '../../../core/types.ts';
import type { IslandState, PieceKind } from '../types.ts';

export const buildActions = {

  build(s: IslandState, p: number, a: Action) {
    inMain(s);
    const { at } = a, type = a.type as PieceKind;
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

  offering(s: IslandState, p: number) {
    inMain(s);
    const n = s.players[p].offerings;
    must(n < OFFERING_COST.length, 'Ya has hecho todas tus ofrendas.');
    pay(s, p, { amber: OFFERING_COST[n] });
    s.players[p].offerings++;
    say(s, 'offering', { p, n: n + 1 });
  },

  bribe(s: IslandState, p: number) {
    inMain(s);
    must(s.raider !== null && getBoard(s.seed).tiles[s.raider].verts.some(v => s.buildings[v]?.p === p), 'El Encapuchado no está en tus tierras.');
    pay(s, p, { amber: 1 });
    s.raider = null;
    say(s, 'bribe', { p });
  },

};
