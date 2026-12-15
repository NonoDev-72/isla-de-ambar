// Comercio con el banco y fin de turno.

import { must } from '../../../core/errors.ts';
import { RES } from '../../../core/resources.ts';
import { say } from '../../../core/log.ts';
import { inMain } from '../../../core/actions.ts';
import { bankRate } from '../queries.ts';
import { pay, grant } from '../economy.ts';
import type { Action, Res } from '../../../core/types.ts';
import type { IslandState } from '../types.ts';

export const turnActions = {

  bankTrade(s: IslandState, p: number, a: Action) {
    inMain(s);
    const give = a.give as Res, want = a.want as Res;
    must(RES.includes(a.give) && RES.includes(a.want) && a.give !== a.want, 'Cambio no válido.');
    must(s.bank[want] > 0, 'El banco no tiene de ese recurso.');
    const rate = bankRate(s, p, give);
    pay(s, p, { [give]: rate });
    grant(s, p, want, 1);
    say(s, 'bankTrade', { p, give: a.give, n: rate, want: a.want });
  },

  endTurn(s: IslandState, p: number) {
    inMain(s);
    s.turn = { p: (p + 1) % s.players.length, n: s.turn.n + 1 };
    s.phase = 'roll'; s.dice = null;
    say(s, 'turn', { p: s.turn.p });
  },

};
