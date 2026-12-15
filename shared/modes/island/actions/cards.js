// Cartas de expedición. Para añadir una: descríbela en constants.js y resuélvela aquí.

import { must } from '../../../core/errors.js';
import { bag } from '../../../core/resources.js';
import { say } from '../../../core/log.js';
import { inMain } from '../../../core/actions.js';
import { PIECES, costs, resOf } from '../constants.js';
import { count, canRoad, targets } from '../queries.js';
import { pay, grant, produce } from '../economy.js';
import { moveRaider } from '../raider.js';
import { updateTitles } from '../titles.js';

export const cardActions = {

  buyCard(s, p) {
    inMain(s);
    must(s.deck.length, 'No quedan cartas de expedición.');
    pay(s, p, costs(s).card);
    s.players[p].cards.push({ type: s.deck.pop(), turn: s.turn.n });
    say(s, 'buyCard', { p });
  },

  playCard(s, p, a, rand) {
    inMain(s);
    must(!s.turn.played, 'Solo puedes jugar una carta por turno.');
    const i = s.players[p].cards.findIndex(c => c.type === a.card && c.type !== 'relic' && c.turn < s.turn.n);
    must(i >= 0, 'No puedes jugar esa carta este turno.');
    s.players[p].cards.splice(i, 1);
    s.turn.played = true;
    say(s, 'playCard', { p, card: a.card });
    if (a.card === 'lookout') { s.players[p].lookouts++; moveRaider(s, p, a, rand); }
    if (a.card === 'season') { must(targets(s, p, 'season').includes(a.tile), 'Elige una casilla libre del Encapuchado.'); produce(s, null, a.tile); }
    if (a.card === 'wind') s.turn.wind = true;
    if (a.card === 'tide') { const got = bag(); got.amber = grant(s, p, 'amber', 2); say(s, 'gain', { p, got }); }
    if (a.card === 'shortcut') {
      must(resOf(s).includes(a.res), 'Elige un recurso.');
      const free = count(s, p, 'road') < PIECES.road && targets(s, p, 'road').length;
      if (free) { must(canRoad(s, p, a.edge), 'El camino tiene que conectar con los tuyos.'); s.roads[a.edge] = p; say(s, 'build', { p, type: 'road' }); }
      const got = bag(); got[a.res] = grant(s, p, a.res, 1);
      say(s, 'gain', { p, got });
    }
    updateTitles(s);
  },

};
