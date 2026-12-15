// Jugador automático. Solo mira lo que vería una persona en su asiento (viewFor),
// nunca el estado completo: no hace trampas.

import { RES, total, covers } from '../../../core/resources.js';
import { best, missing } from '../../../core/bot-utils.js';
import { currentPlayer } from '../../../core/turn.js';
import { getBoard, PIPS } from '../board.js';
import { targets, score, yieldFor, nudges } from '../queries.js';
import { VALUE, empty, worth, vertexScore } from './evaluate.js';
import { goals } from './goals.js';
import { raiderMove, playable, bankStep, offerFor, acceptTrade } from './moves.js';

export { vertexScore };

/** Siguiente acción del bot `p`, dada su vista. `level`: 'easy' | 'normal'. */
export function botAction(s, p, level = 'normal') {
  const me = s.players[p], sloppy = level === 'easy' && Math.random() < 0.35;

  if (s.phase === 'setup') {
    const kind = s.setup.last === null ? 'settlement' : 'road', spots = targets(s, p, kind);
    if (sloppy) return { type: 'place', at: spots[Math.floor(Math.random() * spots.length)] };
    if (kind === 'settlement') return { type: 'place', at: best(spots, v => vertexScore(s, p, v)) };
    const b = getBoard(s.seed);
    return { type: 'place', at: best(spots, e => {
      const far = b.edges[e].a === s.setup.last ? b.edges[e].b : b.edges[e].a;
      return Math.max(0, ...b.verts[far].adj.filter(v => v !== s.setup.last && !s.buildings[v] && !b.verts[v].adj.some(x => s.buildings[x])).map(v => vertexScore(s, p, v)));
    }) };
  }

  if (s.phase === 'discard') {
    const hand = { ...me.hand }, give = empty(), keep = goals(s, p)[0]?.cost ?? {};
    for (let i = 0; i < s.discards[p]; i++) {
      const r = best(RES.filter(x => hand[x] > 0), x => hand[x] - (keep[x] ?? 0) * 3 - VALUE[x]);
      hand[r]--; give[r]++;
    }
    return { type: 'discard', give };
  }

  if (s.trade) {
    if (s.trade.from !== p) return { type: 'reply', id: s.trade.id, yes: acceptTrade(s, p) };
    const yes = Object.keys(s.trade.replies).map(Number).filter(i => s.trade.replies[i]);
    return { type: 'closeTrade', with: best(yes, i => -score(s, i, { hidden: false })) };
  }
  if (currentPlayer(s) !== p) return null;

  if (s.phase === 'roll') return { type: 'roll' };
  if (s.phase === 'fate') {
    const gain = sum => sum === 7
      ? (total(me.hand) > 8 ? -3 : 1)
      : yieldFor(s, sum).reduce((n, y, i) => n + worth(y) * (i === p ? 1 : -0.3), 0);
    const now = gain(s.dice.v[0] + s.dice.v[1]), top = best(nudges(s), x => gain(x.sum));
    return !sloppy && top && gain(top.sum) - now > 1.7 ? { type: 'fate', die: top.die, delta: top.delta } : { type: 'fate' };
  }
  if (s.phase === 'raider') return { type: 'raider', ...raiderMove(s, p) };

  // turno principal
  if (sloppy) return { type: 'endTurn' };
  const card = playable(s, p);
  if (card) return { type: 'playCard', ...card };

  const b = getBoard(s.seed), plans = goals(s, p);
  if (s.raider !== null && me.hand.amber > 0) {
    const t = b.tiles[s.raider];
    const lost = t.verts.reduce((n, v) => n + (s.buildings[v]?.p === p ? PIPS[t.num] * (s.buildings[v].type === 'city' ? 2 : 1) : 0), 0);
    if (lost >= 4) return { type: 'bribe' };
  }
  const full = total(me.hand) > 7;
  for (const [i, g] of plans.entries()) {
    if (covers(me.hand, g.cost)) {
      // no gastes en algo menor lo que le falta poco al plan principal
      const hurts = i > 0 && !full && missing(me.hand, plans[0].cost) <= 1 && RES.some(r => g.cost[r] && plans[0].cost[r] && me.hand[r] - g.cost[r] < plans[0].cost[r]);
      if (!hurts) return g.piece ? { type: 'build', piece: g.piece, at: g.at } : { type: g.act };
    }
    if (i < 2 || full) { const t = bankStep(s, p, g); if (t) return t; }
  }
  if (plans[0] && (s.turn.offers ?? 0) < (level === 'easy' ? 0 : 1)) {
    const o = offerFor(s, p, plans[0]);
    if (o) return o;
  }
  return { type: 'endTurn' };
}
