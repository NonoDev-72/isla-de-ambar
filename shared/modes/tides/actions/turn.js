// Dados, viento, pesca, banco y fin de turno.

import { must } from '../../../core/errors.js';
import { RES, bag, total } from '../../../core/resources.js';
import { say } from '../../../core/log.js';
import { inMain } from '../../../core/actions.js';
import { yieldFor, bankRate } from '../queries.js';
import { grant, pay } from '../economy.js';
import { corsairsSail } from '../corsairs.js';

export const turnActions = {

  roll(s, p, a, rand) {
    must(s.phase === 'roll', 'Ya has tirado los dados.');
    const v = [1 + Math.floor(rand() * 6), 1 + Math.floor(rand() * 6)];
    s.dice = { v, id: s.turn.n, done: true }; say(s, 'roll', { p, v });
    const got = yieldFor(s, v[0]);
    got.forEach((g, i) => { if (total(g)) grant(s, i, g); });
    if (v[1] <= 2) corsairsSail(s, rand);
    else { s.tide = Math.max(0, Math.min(2, s.tide + (v[1] <= 4 ? -1 : 1))); say(s, 'wind', { kind: 'tide', tide: s.tide }); }
    s.phase = total(got[p]) ? 'main' : 'fish';
  },

  fish(s, p, a) { // quien no recibe nada en su tirada pesca algo: ningún turno queda vacío
    must(s.phase === 'fish', 'Ahora no puedes pescar.');
    must(RES.includes(a.res) && a.res !== 'amber', 'Elige un recurso que no sea ámbar.');
    grant(s, p, { ...bag(), [a.res]: 1 }); s.phase = 'main';
  },

  bankTrade(s, p, a) {
    inMain(s);
    must(RES.includes(a.give) && RES.includes(a.want) && a.give !== a.want, 'Cambio no válido.');
    const n = bankRate(s, p); pay(s, p, { [a.give]: n }); s.players[p].hand[a.want]++;
    say(s, 'bankTrade', { p, give: a.give, n, want: a.want });
  },

  endTurn(s, p) {
    inMain(s);
    s.ships.forEach(x => { delete x.used; delete x.fought; });
    s.turn = { p: (p + 1) % s.players.length, n: s.turn.n + 1 }; s.phase = 'roll'; say(s, 'turn', { p: s.turn.p });
  },

};
