// Cartas de expedición. Para añadir una: descríbela en constants.ts y resuélvela aquí.

import { must } from '../../../core/errors.ts';
import { bag } from '../../../core/resources.ts';
import { say } from '../../../core/log.ts';
import { inMain } from '../../../core/actions.ts';
import { PIECES, costs, resOf } from '../constants.ts';
import { count, canRoad, targets } from '../queries.ts';
import { pay, grant, produce } from '../economy.ts';
import { moveRaider } from '../raider.ts';
import { updateTitles } from '../titles.ts';
import type { Action, Res } from '../../../core/types.ts';
import type { IslandState } from '../types.ts';

export const cardActions = {

  buyCard(s: IslandState, p: number) {
    inMain(s);
    must(s.deck.length, 'No quedan cartas de expedición.');
    pay(s, p, costs(s).card);
    s.players[p].cards.push({ type: s.deck.pop()!, turn: s.turn.n });
    say(s, 'buyCard', { p });
  },

  playCard(s: IslandState, p: number, a: Action) {
    inMain(s);
    must(!s.turn.played, 'Solo puedes jugar una carta por turno.');
    const i = s.players[p].cards.findIndex(c => c.type === a.card && c.turn < s.turn.n);
    must(i >= 0, 'No puedes jugar esa carta este turno.');
    s.players[p].cards.splice(i, 1);
    s.turn.played = true;
    say(s, 'playCard', { p, card: a.card });
    if (a.card === 'lookout') moveRaider(s, p, a);
    if (a.card === 'season') { must(targets(s, p, 'season').includes(a.tile), 'Elige una casilla libre del Encapuchado.'); produce(s, null, a.tile); }
    if (a.card === 'wind') s.turn.wind = true;
    if (a.card === 'tide') { const got = bag(); got.amber = grant(s, p, 'amber', 2); say(s, 'gain', { p, got }); }
    if (a.card === 'shortcut') {
      must(resOf(s).includes(a.res), 'Elige un recurso.');
      const free = count(s, p, 'road') < PIECES.road && targets(s, p, 'road').length;
      if (free) { must(canRoad(s, p, a.edge), 'El camino tiene que conectar con los tuyos.'); s.roads[a.edge] = p; say(s, 'build', { p, type: 'road' }); }
      const res = a.res as Res, got = bag(); got[res] = grant(s, p, res, 1);
      say(s, 'gain', { p, got });
    }
    updateTitles(s);
  },

};
