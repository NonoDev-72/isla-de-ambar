// Bot de «Mareas y Corsarios». Juega solo con su vista: no conoce las islas ocultas.
import { RES, total, covers, currentPlayer } from './engine.js';
import { BUILD, UPGRADES, NEAR, BOARD_TARGET, targets, pieces, resAt, reach, shipRange, bankRate, boardings, deliveries, score } from './tides.js';

const best = (l, f) => { let top = null, m = -Infinity; for (const x of l) { const n = f(x); if (n > m) { m = n; top = x; } } return top; };
const missing = (h, c) => RES.reduce((n, r) => n + Math.max(0, (c[r] ?? 0) - h[r]), 0);

/** Valor de una casilla para fundar: recurso nuevo, número nuevo y salida al mar. */
export function tileScore(s, p, at) {
  const mine = Object.keys(s.buildings).filter(h => s.buildings[h].p === p).map(h => s.hexes[h]), h = s.hexes[at], r = resAt(h);
  return 2 + (mine.some(x => resAt(x) === r) ? 0 : 1.5) + (mine.some(x => x.num === h.num) ? 0 : 1.2) + ({ wood: 0.6, clay: 0.4, wool: 0.4, grain: 0.3 }[r] ?? 0)
    + NEAR[at].filter(n => s.hexes[n].kind === 'land' && !s.buildings[n]).length * 0.25;
}
function goals(s, p) {
  const hand = s.players[p].hand, out = [], left = s.target - score(s, p);
  const spots = pieces(s, p, 'refuge') < BUILD.refuge.max ? targets(s, p, 'refuge') : [];
  if (spots.length) out.push({ a: { type: 'build', piece: 'refuge', at: best(spots, h => tileScore(s, p, h)) }, cost: BUILD.refuge.cost, n: 9 });
  for (const t of UPGRADES) if (pieces(s, p, t) < BUILD[t].max) {
    const at = targets(s, p, t); if (!at.length) continue;
    out.push({ a: { type: 'build', piece: t, at: best(at, h => t === 'farm' ? (['wood', 'clay', 'wool'].includes(resAt(s.hexes[h])) ? 1 : 0) : -tileScore(s, p, h)) }, cost: BUILD[t].cost, n: 8 + (t === 'farm' ? 0.6 : t === 'market' && !pieces(s, p, t) ? 0.8 : 0) });
  }
  if (pieces(s, p, 'ship') < 2 && s.turn.n > 8 && targets(s, p, 'ship').length) out.push({ a: { type: 'build', piece: 'ship', at: targets(s, p, 'ship')[0] }, cost: BUILD.ship.cost, n: 6 });
  s.ports.forEach((o, i) => { const d = deliveries(s, p).some(x => x.port === i); out.push({ a: { type: 'deliver', port: i }, cost: o.order, n: (d ? 11 : 7.5) + (left <= 2 ? 6 : 0), far: !d }); });
  return out.sort((x, y) => y.n - missing(hand, y.cost) * 1.4 - (x.n - missing(hand, x.cost) * 1.4));
}
function steps(s, from, goal) { // distancia por mar hasta quedar junto a `goal`
  const all = reach(s, from, 12); let m = Infinity;
  for (const n of NEAR[goal]) if (all[n] !== undefined) m = Math.min(m, all[n]);
  return m;
}
function sailing(s, p) {
  const hand = s.players[p].hand, plan = goals(s, p).find(g => g.a.type === 'deliver' && missing(hand, g.cost) <= 1);
  for (const x of s.ships.filter(y => y.p === p && !y.used)) {
    const value = at => {
      let n = 0;
      if (plan) n += 9 - steps(s, at, s.ports[plan.a.port].at) * 1.5;
      for (const t of NEAR[at]) { const h = s.hexes[t]; if (h.fog) n += 6; else if (h.kind === 'land' && !s.buildings[t]) n += tileScore(s, p, t) * 0.7; }
      if (!plan) { const d = Math.min(...s.hexes.filter(h => h.fog || (h.kind === 'land' && !s.buildings[h.id])).map(h => steps(s, at, h.id)), 12); n -= d; }
      return n;
    };
    const opts = targets(s, p, 'sail', x.id), here = value(x.at), to = best(opts, value);
    if (to !== null && value(to) > here + 0.5) return { type: 'sail', ship: x.id, at: to };
  }
  return null;
}

export function botAction(s, p, level = 'normal') {
  const me = s.players[p], easy = level === 'easy';
  if (s.phase === 'setup') {
    if (s.setup.last === null) return { type: 'place', at: best(targets(s, p, 'refuge'), h => tileScore(s, p, h) + (easy ? Math.random() * 4 : 0)) };
    return { type: 'place', at: best(targets(s, p, 'ship'), n => NEAR[n].filter(x => s.hexes[x].fog).length * 3 + NEAR[n].filter(x => s.hexes[x].kind === 'sea').length) };
  }
  if (s.trade) {
    if (s.trade.from !== p) {
      const { give, want, from } = s.trade; let yes = covers(me.hand, want) && score(s, from) < s.target - 2;
      if (yes) {
        const after = Object.fromEntries(RES.map(r => [r, me.hand[r] + give[r] - want[r]])), wish = goals(s, p).slice(0, 3);
        const need = h => wish.reduce((n, g, i) => n + missing(h, g.cost) / (i + 1), 0);
        yes = need(after) < need(me.hand) - 0.01 || (need(after) <= need(me.hand) && total(give) > total(want));
      }
      return { type: 'reply', id: s.trade.id, yes };
    }
    const ok = Object.keys(s.trade.replies).map(Number).filter(i => s.trade.replies[i]);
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
    const spare = r => me.hand[r] - (g.cost[r] ?? 0), gap = missing(me.hand, g.cost);
    if (gap && RES.reduce((n, r) => n + Math.floor(Math.max(0, spare(r)) / rate), 0) >= gap) return { type: 'bankTrade', give: RES.find(r => spare(r) >= rate), want: RES.find(r => (g.cost[r] ?? 0) > me.hand[r]) };
  }
  const g = plans[0];
  if (!easy && g && !(s.turn.offers > 0) && missing(me.hand, g.cost) === 1) {
    const want = RES.find(r => (g.cost[r] ?? 0) > me.hand[r]), give = best(RES.filter(r => me.hand[r] > (g.cost[r] ?? 0)), r => me.hand[r] - (g.cost[r] ?? 0));
    if (give) return { type: 'offer', give: { [give]: 1 }, want: { [want]: 1 } };
  }
  return { type: 'endTurn' };
}
