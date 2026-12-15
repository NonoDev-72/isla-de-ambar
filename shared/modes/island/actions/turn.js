// Comercio con el banco y fin de turno.

import { must } from '../../../core/errors.js';
import { RES } from '../../../core/resources.js';
import { say } from '../../../core/log.js';
import { inMain } from '../../../core/actions.js';
import { bankRate } from '../queries.js';
import { pay, grant } from '../economy.js';

export const turnActions = {

  bankTrade(s, p, a) {
    inMain(s);
    must(RES.includes(a.give) && RES.includes(a.want) && a.give !== a.want, 'Cambio no válido.');
    must(s.bank[a.want] > 0, 'El banco no tiene de ese recurso.');
    const rate = bankRate(s, p, a.give);
    pay(s, p, { [a.give]: rate });
    grant(s, p, a.want, 1);
    say(s, 'bankTrade', { p, give: a.give, n: rate, want: a.want });
  },

  endTurn(s, p) {
    inMain(s);
    s.turn = { p: (p + 1) % s.players.length, n: s.turn.n + 1 };
    s.phase = 'roll'; s.dice = null;
    say(s, 'turn', { p: s.turn.p });
  },

};
