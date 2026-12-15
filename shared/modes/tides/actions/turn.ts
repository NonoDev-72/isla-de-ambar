// Dados, viento, pesca, banco y fin de turno.

import { must } from '../../../core/errors.ts';
import { RES, bag, total } from '../../../core/resources.ts';
import { say } from '../../../core/log.ts';
import { inMain } from '../../../core/actions.ts';
import { yieldFor, bankRate } from '../queries.ts';
import { grant, pay } from '../economy.ts';
import { corsairsSail } from '../corsairs.ts';
import type { Action, Rand, Res } from '../../../core/types.ts';
import type { TidesState } from '../types.ts';

export const turnActions = {

  roll(s: TidesState, p: number, a: Action, rand: Rand) {
    must(s.phase === 'roll', 'Ya has tirado los dados.');
    const v = [1 + Math.floor(rand() * 6), 1 + Math.floor(rand() * 6)];
    s.dice = { v, id: s.turn.n, done: true }; say(s, 'roll', { p, v });
    const got = yieldFor(s, v[0]);
    got.forEach((g, i: number) => { if (total(g)) grant(s, i, g); });
    if (v[1] <= 2) corsairsSail(s, rand);
    else { s.tide = Math.max(0, Math.min(2, s.tide + (v[1] <= 4 ? -1 : 1))); say(s, 'wind', { kind: 'tide', tide: s.tide }); }
    s.phase = total(got[p]) ? 'main' : 'fish';
  },

  fish(s: TidesState, p: number, a: Action) { // quien no recibe nada en su tirada pesca algo: ningún turno queda vacío
    must(s.phase === 'fish', 'Ahora no puedes pescar.');
    must(RES.includes(a.res) && a.res !== 'amber', 'Elige un recurso que no sea ámbar.');
    grant(s, p, { ...bag(), [a.res as Res]: 1 }); s.phase = 'main';
  },

  bankTrade(s: TidesState, p: number, a: Action) {
    inMain(s);
    must(RES.includes(a.give) && RES.includes(a.want) && a.give !== a.want, 'Cambio no válido.');
    const give = a.give as Res, want = a.want as Res, n = bankRate(s, p); pay(s, p, { [give]: n }); s.players[p].hand[want]++;
    say(s, 'bankTrade', { p, give: a.give, n, want: a.want });
  },

  endTurn(s: TidesState, p: number) {
    inMain(s);
    s.ships.forEach(x => { delete x.used; delete x.fought; });
    s.turn = { p: (p + 1) % s.players.length, n: s.turn.n + 1 }; s.phase = 'roll'; say(s, 'turn', { p: s.turn.p });
  },

};
