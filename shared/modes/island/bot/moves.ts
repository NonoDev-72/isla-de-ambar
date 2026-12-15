// Jugadas concretas: Encapuchado, cartas y comercio.

import { RES, total, covers } from '../../../core/resources.ts';
import { best, missing } from '../../../core/bot-utils.ts';
import { getBoard, PIPS } from '../board.ts';
import { produces } from '../constants.ts';
import { targets, score, yieldFor, bankRate } from '../queries.ts';
import { worth, expansion } from './evaluate.ts';
import { goals } from './goals.ts';
import type { Action, Bag, Res } from '../../../core/types.ts';
import type { Goal } from './goals.ts';
import type { IslandSeat, IslandView } from '../types.ts';

const seat = (s: IslandView, p: number) => s.players[p] as IslandSeat;

export function raiderMove(s: IslandView, p: number): { tile: number | null } {
  const b = getBoard(s.seed), spots = targets(s, p, 'raider');
  if (!spots.length) return { tile: null };
  const lead = s.players.map((_: unknown, i: number) => 1 + score(s, i) * 0.18);
  const tile = best(spots, t => {
    let n = produces(s, b.tiles[t]) ? PIPS[b.tiles[t].num] * 0.3 : 0; // el tributo
    for (const v of b.tiles[t].verts) {
      const x = s.buildings[v];
      if (x && produces(s, b.tiles[t])) n += PIPS[b.tiles[t].num] * (x.type === 'city' ? 2 : 1) * (x.p === p ? -2.5 : lead[x.p]);
    }
    return n;
  });
  return { tile };
}

/** Carta que el bot decide jugar y sus datos. */
export type CardPlay = { card: string; tile?: number | null; edge?: number | null; res?: Res };

export function playable(s: IslandView, p: number): CardPlay | null {
  if (s.turn.played) return null;
  const me = seat(s, p), b = getBoard(s.seed);
  const has = (t: string) => me.cards.some(c => c.type === t && c.turn < s.turn.n);
  const blocked = s.raider !== null && b.tiles[s.raider].verts.some(v => s.buildings[v]?.p === p);
  if (has('lookout') && (blocked || Math.random() < 0.5)) return { card: 'lookout', ...raiderMove(s, p) };
  if (has('tide')) return { card: 'tide' };
  if (has('season')) {
    const gain = (t: number) => yieldFor(s, null, t).reduce((n: number, y, i: number) => n + worth(y) * (i === p ? 1 : -0.5), 0);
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
export function bankStep(s: IslandView, p: number, goal: Goal): Action | null {
  const hand = seat(s, p).hand;
  const need = RES.filter(r => (goal.cost[r] ?? 0) > hand[r]);
  const budget = RES.reduce((n, r) => n + Math.floor(Math.max(0, hand[r] - (goal.cost[r] ?? 0)) / bankRate(s, p, r)), 0);
  if (!need.length || budget < missing(hand, goal.cost)) return null;
  const give = RES.find(r => hand[r] - (goal.cost[r] ?? 0) >= bankRate(s, p, r));
  const want = need.find(r => s.bank[r] > 0);
  return give && want ? { type: 'bankTrade', give, want } : null;
}

export function offerFor(s: IslandView, p: number, goal: Goal): Action | null {
  const hand = seat(s, p).hand, gap = missing(hand, goal.cost);
  if (gap < 1 || gap > 2) return null;
  const want = RES.find(r => (goal.cost[r] ?? 0) > hand[r]);
  const give = best(RES.filter(r => r !== want && hand[r] > (goal.cost[r] ?? 0)), r => hand[r] - (goal.cost[r] ?? 0));
  return give ? { type: 'offer', give: { [give]: 1 }, want: { [want!]: 1 } } : null;
}

export function acceptTrade(s: IslandView, p: number): boolean {
  const { give, want, from } = s.trade!, hand = seat(s, p).hand;
  if (!covers(hand, want)) return false;
  if (score(s, from) >= s.target - 2) return false;
  const after = { ...hand };
  for (const r of RES) after[r] += give[r] - want[r];
  const wish = goals(s, p).slice(0, 3);
  const need = (h: Bag) => wish.reduce((n, g, i) => n + missing(h, g.cost) / (i + 1), 0);
  return need(after) < need(hand) - 0.01 || (need(after) <= need(hand) && worth(give) > worth(want) + 0.4);
}
