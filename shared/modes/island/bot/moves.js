// Jugadas concretas: Encapuchado, cartas y comercio.

import { RES, total, covers } from '../../../core/resources.js';
import { best, missing } from '../../../core/bot-utils.js';
import { getBoard, PIPS } from '../board.js';
import { produces } from '../constants.js';
import { targets, victims, score, yieldFor, bankRate } from '../queries.js';
import { worth, expansion } from './evaluate.js';
import { goals } from './goals.js';

export function raiderMove(s, p) {
  const b = getBoard(s.seed), spots = targets(s, p, 'raider');
  if (!spots.length) return { tile: null, victim: null };
  const lead = s.players.map((_, i) => 1 + score(s, i, { hidden: false }) * 0.18);
  const tile = best(spots, t => {
    let n = victims(s, p, t).length ? 2 : 0;
    for (const v of b.tiles[t].verts) {
      const x = s.buildings[v];
      if (x && produces(s, b.tiles[t])) n += PIPS[b.tiles[t].num] * (x.type === 'city' ? 2 : 1) * (x.p === p ? -2.5 : lead[x.p]);
    }
    return n;
  });
  return { tile, victim: best(victims(s, p, tile), v => lead[v] * 3 + s.players[v].handCount) };
}

export function playable(s, p) {
  if (s.turn.played) return null;
  const me = s.players[p], b = getBoard(s.seed);
  const has = t => me.cards.some(c => c.type === t && c.turn < s.turn.n);
  const blocked = s.raider !== null && b.tiles[s.raider].verts.some(v => s.buildings[v]?.p === p);
  if (has('lookout') && (blocked || me.lookouts >= 1 || Math.random() < 0.5)) return { card: 'lookout', ...raiderMove(s, p) };
  if (has('tide')) return { card: 'tide' };
  if (has('season')) {
    const gain = t => yieldFor(s, null, t).reduce((n, y, i) => n + worth(y) * (i === p ? 1 : -0.5), 0);
    const tile = best(targets(s, p, 'season'), gain);
    if (tile !== null && gain(tile) > 0.9) return { card: 'season', tile };
  }
  if (has('shortcut')) {
    const edges = targets(s, p, 'road'), top = goals(s, p)[0];
    const res = RES.find(r => (top?.cost[r] ?? 0) > me.hand[r]) ?? 'ore';
    return { card: 'shortcut', edge: expansion(s, p)?.edge ?? edges[0] ?? null, res };
  }
  if (has('wind') && total(me.hand) >= 6) return { card: 'wind' };
  return null;
}

/** Cambio con el banco que acerca a `goal` sin gastar lo que necesita. */
export function bankStep(s, p, goal) {
  const hand = s.players[p].hand;
  const need = RES.filter(r => (goal.cost[r] ?? 0) > hand[r]);
  const budget = RES.reduce((n, r) => n + Math.floor(Math.max(0, hand[r] - (goal.cost[r] ?? 0)) / bankRate(s, p, r)), 0);
  if (!need.length || budget < missing(hand, goal.cost)) return null;
  const give = RES.find(r => hand[r] - (goal.cost[r] ?? 0) >= bankRate(s, p, r));
  const want = need.find(r => s.bank[r] > 0);
  return give && want ? { type: 'bankTrade', give, want } : null;
}

export function offerFor(s, p, goal) {
  const hand = s.players[p].hand, gap = missing(hand, goal.cost);
  if (gap < 1 || gap > 2) return null;
  const want = RES.find(r => (goal.cost[r] ?? 0) > hand[r]);
  const give = best(RES.filter(r => r !== want && hand[r] > (goal.cost[r] ?? 0)), r => hand[r] - (goal.cost[r] ?? 0));
  return give ? { type: 'offer', give: { [give]: 1 }, want: { [want]: 1 } } : null;
}

export function acceptTrade(s, p) {
  const { give, want, from } = s.trade, hand = s.players[p].hand;
  if (!covers(hand, want)) return false;
  if (score(s, from, { hidden: false }) >= s.target - 2) return false;
  const after = { ...hand };
  for (const r of RES) after[r] += give[r] - want[r];
  const wish = goals(s, p).slice(0, 3);
  const need = h => wish.reduce((n, g, i) => n + missing(h, g.cost) / (i + 1), 0);
  return need(after) < need(hand) - 0.01 || (need(after) <= need(hand) && worth(give) > worth(want) + 0.4);
}
