// Bot de «Mareas y Corsarios». Juega solo con su vista: no conoce las islas ocultas.

import { RES, total, covers } from '../../../core/resources.ts';
import { best, missing } from '../../../core/bot-utils.ts';
import { currentPlayer } from '../../../core/turn.ts';
import { BOARD_TARGET } from '../constants.ts';
import { NEAR } from '../chart.ts';
import { targets, bankRate, boardings, score } from '../queries.ts';
import { tileScore, goals } from './goals.ts';
import { sailing } from './sailing.ts';
import type { Action, Bag, Level, Res } from '../../../core/types.ts';
import type { TidesSeat, TidesView } from '../types.ts';

export { tileScore };

export function botAction(s: TidesView, p: number, level: Level = 'normal'): Action | null {
  const me = s.players[p] as TidesSeat, easy = level === 'easy';
  if (s.phase === 'setup') {
    if (s.setup.last === null) return { type: 'place', at: best(targets(s, p, 'refuge'), h => tileScore(s, p, h) + (easy ? Math.random() * 4 : 0)) };
    return { type: 'place', at: best(targets(s, p, 'ship'), n => NEAR[n].filter(x => s.hexes[x].fog).length * 3 + NEAR[n].filter(x => s.hexes[x].kind === 'sea').length) };
  }
  const trade = s.trade;
  if (trade) {
    if (trade.from !== p) {
      const { give, want, from } = trade; let yes = covers(me.hand, want) && score(s, from) < s.target - 2;
      if (yes) {
        const after = Object.fromEntries(RES.map(r => [r, me.hand[r] + give[r] - want[r]])) as Bag, wish = goals(s, p).slice(0, 3);
        const need = (h: Bag) => wish.reduce((n, g, i) => n + missing(h, g.cost) / (i + 1), 0);
        yes = need(after) < need(me.hand) - 0.01 || (need(after) <= need(me.hand) && total(give) > total(want));
      }
      return { type: 'reply', id: trade.id, yes };
    }
    const ok = Object.keys(trade.replies).map(Number).filter(i => trade.replies[i]);
    return { type: 'closeTrade', with: best(ok, i => -score(s, i)) };
  }
  if (currentPlayer(s) !== p) return null;
  if (s.phase === 'roll') return { type: 'roll' };
  if (s.phase === 'fish') {
    const g = goals(s, p)[0], r = RES.find(x => x !== 'amber' && (g?.cost[x] ?? 0) > me.hand[x]);
    return { type: 'fish', res: r ?? best(RES.filter(x => x !== 'amber'), x => -me.hand[x]) };
  }
  if (easy && Math.random() < 0.25) return { type: 'endTurn' };
  const fight = best(boardings(s, p), f => f.power);
  if (fight && me.hand.grain && fight.power >= (total(me.hand) > 5 ? 2 : 1) && 6 + fight.power >= BOARD_TARGET) return { type: 'board', ship: fight.ship, corsair: fight.corsair };
  const plans = goals(s, p);
  for (const [i, g] of plans.entries()) {
    if (g.far || !covers(me.hand, { ...Object.fromEntries(RES.map(r => [r, 0])), ...g.cost })) continue;
    const top = plans[0], hurts = i > 0 && total(me.hand) < 8 && missing(me.hand, top.cost) <= 1 && RES.some(r => g.cost[r] && top.cost[r] && me.hand[r] - g.cost[r] < top.cost[r]);
    if (!hurts) return g.a;
  }
  const move = sailing(s, p); if (move) return move;
  const rate = bankRate(s, p);
  for (const g of plans.slice(0, total(me.hand) > 6 ? 5 : 2)) {
    const spare = (r: Res) => me.hand[r] - (g.cost[r] ?? 0), gap = missing(me.hand, g.cost);
    if (gap && RES.reduce((n, r) => n + Math.floor(Math.max(0, spare(r)) / rate), 0) >= gap) return { type: 'bankTrade', give: RES.find(r => spare(r) >= rate), want: RES.find(r => (g.cost[r] ?? 0) > me.hand[r]) };
  }
  const g = plans[0];
  if (!easy && g && !((s.turn.offers ?? 0) > 0) && missing(me.hand, g.cost) === 1) {
    const want = RES.find(r => (g.cost[r] ?? 0) > me.hand[r]), give = best(RES.filter(r => me.hand[r] > (g.cost[r] ?? 0)), r => me.hand[r] - (g.cost[r] ?? 0));
    if (give) return { type: 'offer', give: { [give]: 1 }, want: { [want!]: 1 } };
  }
  return { type: 'endTurn' };
}
