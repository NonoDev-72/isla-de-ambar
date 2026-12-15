// Comercio entre personas. Las reglas son iguales en todas las modalidades.

import { must } from './errors.ts';
import { RES, total, covers, readBag } from './resources.ts';
import { say } from './log.ts';
import { inMain } from './actions.ts';
import type { ActionTable } from './actions.ts';
import type { GameState } from './types.ts';

const MAX_OFFERS = 5;

export const tradeActions: ActionTable<GameState> = {

  offer(s, p, a) {
    inMain(s);
    must(!s.trade, 'Ya hay una oferta sobre la mesa.');
    must((s.turn.offers ?? 0) < MAX_OFFERS, `Solo puedes hacer ${MAX_OFFERS} ofertas por turno.`);
    const give = readBag(a.give), want = readBag(a.want);
    must(total(give) && total(want) && !RES.some(r => give[r] && want[r]), 'La oferta debe dar y pedir recursos distintos.');
    must(covers(s.players[p].hand, give), 'No tienes lo que ofreces.');
    s.turn.offers = (s.turn.offers ?? 0) + 1;
    s.trade = { id: ++s.seq, from: p, give, want, replies: Object.fromEntries(s.players.flatMap((_, i) => i === p ? [] : [[i, null]])) };
    say(s, 'offer', { p, give, want });
  },

  reply(s, p, a) {
    must(s.trade && s.trade.from !== p && s.trade.id === a.id, 'Esa oferta ya no está.');
    must(s.trade.replies[p] === null, 'Ya has respondido.');
    const yes = a.yes === true;
    if (yes) must(covers(s.players[p].hand, s.trade.want), 'No tienes lo que pide.');
    s.trade.replies[p] = yes;
    // Con la última oferta del turno no hay otro intento: si nadie acepta, se cierra sola.
    if ((s.turn.offers ?? 0) >= MAX_OFFERS && Object.values(s.trade.replies).every(r => r === false)) {
      say(s, 'tradeRefused', { p: s.trade.from });
      s.trade = null;
    }
  },

  closeTrade(s, p, a) {
    must(s.trade?.from === p, 'No hay ninguna oferta tuya.');
    if (a.with !== undefined && a.with !== null) {
      must(s.trade.replies[a.with] === true, 'Ese jugador no ha aceptado.');
      const { give, want } = s.trade, me = s.players[p].hand, you = s.players[a.with].hand;
      must(covers(me, give) && covers(you, want), 'Ya no tenéis esos recursos.');
      for (const r of RES) { me[r] += want[r] - give[r]; you[r] += give[r] - want[r]; }
      say(s, 'trade', { p, with: a.with, give, want });
    }
    s.trade = null;
  },

};
