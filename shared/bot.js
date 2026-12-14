// Jugador automático. Solo mira lo que vería una persona en su asiento (viewFor),
// nunca el estado completo: no hace trampas.

import {
  RES, costs, isClassic, produces, PIECES, OFFERING_COST, CARDS, PIPS, getBoard, total, covers, targets, victims,
  bankRate, count, score, yieldFor, nudges, currentPlayer, canSettle,
} from './engine.js';

const VALUE = { wood: 1, clay: 1.15, wool: 0.95, grain: 1.05, ore: 1.05, amber: 1.2 };
const best = (list, f) => {
  let top = null, max = -Infinity;
  for (const x of list) { const n = f(x); if (n > max) { max = n; top = x; } }
  return top;
};
const empty = () => Object.fromEntries(RES.map(r => [r, 0]));
const worth = b => RES.reduce((s, r) => s + b[r] * VALUE[r], 0);
const missing = (hand, cost) => RES.reduce((s, r) => s + Math.max(0, (cost[r] ?? 0) - hand[r]), 0);

function income(s, p) { // puntos de probabilidad por recurso
  const out = empty(), b = getBoard(s.seed);
  for (const [v, x] of Object.entries(s.buildings)) if (x.p === p)
    for (const t of b.verts[v].tiles) if (produces(s, b.tiles[t])) out[produces(s, b.tiles[t])] += PIPS[b.tiles[t].num] * (x.type === 'city' ? 2 : 1);
  return out;
}

/** Valor estimado de un cruce para `p`. También lo usa la guía para recomendar sitios. */
export function vertexScore(s, p, v) {
  const b = getBoard(s.seed), have = income(s, p), seen = new Set();
  let n = 0;
  for (const t of b.verts[v].tiles) {
    const r = produces(s, b.tiles[t]), pips = PIPS[b.tiles[t].num];
    if (!r) continue;
    n += pips * VALUE[r];
    if (!have[r] && !seen.has(r)) n += 1.6;
    seen.add(r);
  }
  const h = b.verts[v].harbor;
  if (h !== undefined) n += h === null ? 1 : 0.6 + have[h] * 0.2;
  return n;
}

/** Mejor sitio para el próximo poblado y el primer camino hacia él. */
function expansion(s, p) {
  const b = getBoard(s.seed), open = targets(s, p, 'road');
  let plan = null;
  for (const e of open) {
    const { a, b: c } = b.edges[e];
    const own = v => s.buildings[v]?.p === p || b.verts[v].edges.some(o => s.roads[o] === p);
    const starts = [a, c].filter(v => !own(v));
    let layer = starts.length ? starts : [a, c];
    const seen = new Set(layer);
    for (let d = 1; d <= 3 && layer.length; d++) {
      const next = [];
      for (const v of layer) {
        const free = !s.buildings[v] && !b.verts[v].adj.some(x => s.buildings[x]);
        if (free) {
          const n = vertexScore(s, p, v) - d * 2.6;
          if (!plan || n > plan.n) plan = { edge: e, v, d, n };
        }
        if (s.buildings[v] && s.buildings[v].p !== p) continue;
        for (const o of b.verts[v].edges) {
          if (s.roads[o] !== undefined) continue;
          const w = b.edges[o].a === v ? b.edges[o].b : b.edges[o].a;
          if (!seen.has(w)) { seen.add(w); next.push(w); }
        }
      }
      layer = next;
    }
  }
  return plan;
}

function goals(s, p) {
  const me = s.players[p], list = [], b = getBoard(s.seed);
  const spots = count(s, p, 'settlement') < PIECES.settlement ? targets(s, p, 'settlement') : [];
  if (spots.length) {
    const at = best(spots, v => vertexScore(s, p, v));
    list.push({ piece: 'settlement', at, cost: costs(s).settlement, n: 10 + vertexScore(s, p, at) * 0.3 });
  }
  if (count(s, p, 'city') < PIECES.city) {
    const at = best(targets(s, p, 'city'), v => vertexScore(s, p, v));
    if (at !== null) list.push({ piece: 'city', at, cost: costs(s).city, n: 9 + vertexScore(s, p, at) * 0.35 });
  }
  if (count(s, p, 'lighthouse') < PIECES.lighthouse) {
    // mejor un faro donde la casilla rinde poco: el sitio fértil se guarda para la villa
    const at = best(targets(s, p, 'lighthouse'), v => -vertexScore(s, p, v));
    if (at !== null) list.push({ piece: 'lighthouse', at, cost: costs(s).lighthouse, n: 9.5 });
  }
  if (!isClassic(s) && me.offerings < OFFERING_COST.length) list.push({ act: 'offering', cost: { amber: OFFERING_COST[me.offerings] }, n: 8.5 - me.offerings * 0.6 });
  if (count(s, p, 'road') < PIECES.road) {
    const plan = expansion(s, p);
    const chase = s.route !== p && me.route >= 4 && me.route + 2 >= Math.max(...s.players.map(x => x.route));
    if (plan && plan.n > 0 && count(s, p, 'settlement') < PIECES.settlement) list.push({ piece: 'road', at: plan.edge, cost: costs(s).road, n: spots.length > 1 ? 3 : 9.4 });
    else if (chase && targets(s, p, 'road').length) {
      const at = best(targets(s, p, 'road'), e => [b.edges[e].a, b.edges[e].b].filter(v => b.verts[v].edges.filter(o => s.roads[o] === p).length === 1).length + Math.random() * 0.5);
      list.push({ piece: 'road', at, cost: costs(s).road, n: 7 });
    }
  }
  if (s.deck) list.push({ act: 'buyCard', cost: costs(s).card, n: 6 });
  // lo que da la victoria este turno va primero
  const left = s.target - score(s, p);
  for (const g of list) if (left <= 1 && g.piece !== 'road' && g.act !== 'buyCard') g.n += 20;
  return list.sort((x, y) => y.n - missing(me.hand, y.cost) * 1.2 - (x.n - missing(me.hand, x.cost) * 1.2));
}

function raiderMove(s, p) {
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

function playable(s, p) {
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
function bankStep(s, p, goal) {
  const hand = s.players[p].hand;
  const need = RES.filter(r => (goal.cost[r] ?? 0) > hand[r]);
  const budget = RES.reduce((n, r) => n + Math.floor(Math.max(0, hand[r] - (goal.cost[r] ?? 0)) / bankRate(s, p, r)), 0);
  if (!need.length || budget < missing(hand, goal.cost)) return null;
  const give = RES.find(r => hand[r] - (goal.cost[r] ?? 0) >= bankRate(s, p, r));
  const want = need.find(r => s.bank[r] > 0);
  return give && want ? { type: 'bankTrade', give, want } : null;
}

function offerFor(s, p, goal) {
  const hand = s.players[p].hand, gap = missing(hand, goal.cost);
  if (gap < 1 || gap > 2) return null;
  const want = RES.find(r => (goal.cost[r] ?? 0) > hand[r]);
  const give = best(RES.filter(r => r !== want && hand[r] > (goal.cost[r] ?? 0)), r => hand[r] - (goal.cost[r] ?? 0));
  return give ? { type: 'offer', give: { [give]: 1 }, want: { [want]: 1 } } : null;
}

function acceptTrade(s, p) {
  const { give, want, from } = s.trade, hand = s.players[p].hand;
  if (!covers(hand, want)) return false;
  if (score(s, from, { hidden: false }) >= s.target - 2) return false;
  const after = { ...hand };
  for (const r of RES) after[r] += give[r] - want[r];
  const wish = goals(s, p).slice(0, 3);
  const need = h => wish.reduce((n, g, i) => n + missing(h, g.cost) / (i + 1), 0);
  return need(after) < need(hand) - 0.01 || (need(after) <= need(hand) && worth(give) > worth(want) + 0.4);
}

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
