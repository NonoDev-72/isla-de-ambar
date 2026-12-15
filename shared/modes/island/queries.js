// Consultas sobre el estado: no modifican nada.

import { getBoard } from './board.js';
import { bag, total } from '../../core/resources.js';
import { produces, TITLE_POINTS } from './constants.js';

export function count(s, p, type) {
  if (type === 'road') return Object.values(s.roads).filter(o => o === p).length;
  return Object.values(s.buildings).filter(b => b.p === p && b.type === type).length;
}

export function canSettle(s, p, v) {
  const b = getBoard(s.seed), vert = b.verts[v];
  if (!vert || s.buildings[v] || vert.adj.some(a => s.buildings[a])) return false;
  return s.phase === 'setup' || vert.edges.some(e => s.roads[e] === p);
}

export function canRoad(s, p, e) {
  const b = getBoard(s.seed), edge = b.edges[e];
  if (!edge || s.roads[e] !== undefined) return false;
  if (s.phase === 'setup') return edge.a === s.setup.last || edge.b === s.setup.last;
  return [edge.a, edge.b].some(v => {
    const owner = s.buildings[v]?.p;
    if (owner === p) return true;
    return owner === undefined && b.verts[v].edges.some(o => s.roads[o] === p);
  });
}

export function canUpgrade(s, p, v, type) {
  const b = s.buildings[v];
  if (b?.p !== p || b.type !== 'settlement') return false;
  return type === 'city' || (type === 'lighthouse' && getBoard(s.seed).verts[v].coast);
}

/** Vértices, aristas o casillas donde `p` puede colocar ahora `kind`. */
export function targets(s, p, kind) {
  const b = getBoard(s.seed), ids = l => l.map(o => o.id);
  if (kind === 'settlement') return ids(b.verts.filter(v => canSettle(s, p, v.id)));
  if (kind === 'road') return ids(b.edges.filter(e => canRoad(s, p, e.id)));
  if (kind === 'city' || kind === 'lighthouse') return ids(b.verts.filter(v => canUpgrade(s, p, v.id, kind)));
  if (kind === 'season') return ids(b.tiles.filter(t => t.id !== s.raider && produces(s, t)));
  if (kind === 'raider') return ids(b.tiles.filter(t => t.id !== s.raider && !t.verts.some(v => s.buildings[v]?.type === 'lighthouse')));
  return [];
}

/** Rivales a los que se puede robar si el Encapuchado va a `tile`. */
export function victims(s, p, tile) {
  const owners = getBoard(s.seed).tiles[tile].verts.map(v => s.buildings[v]?.p).filter(o => o !== undefined && o !== p);
  return [...new Set(owners)].filter(o => (s.players[o].hand ? total(s.players[o].hand) : s.players[o].handCount) > 0);
}

export function bankRate(s, p, res) {
  if (s.turn.wind && s.turn.p === p) return 2;
  const b = getBoard(s.seed);
  let rate = 4;
  for (const [v, x] of Object.entries(s.buildings)) {
    if (x.p !== p) continue;
    if (x.type === 'lighthouse') rate = Math.min(rate, 3);
    const h = b.verts[v].harbor;
    if (h === null) rate = Math.min(rate, 3);
    if (h === res) return 2;
  }
  return rate;
}

export function routeLength(s, p) {
  const b = getBoard(s.seed), used = new Set();
  const mine = Object.keys(s.roads).filter(e => s.roads[e] === p).map(Number);
  const walk = v => {
    const owner = s.buildings[v]?.p;
    if (used.size && owner !== undefined && owner !== p) return 0; // un rival corta la ruta
    let best = 0;
    for (const e of b.verts[v].edges) {
      if (s.roads[e] !== p || used.has(e)) continue;
      used.add(e);
      best = Math.max(best, 1 + walk(b.edges[e].a === v ? b.edges[e].b : b.edges[e].a));
      used.delete(e);
    }
    return best;
  };
  return Math.max(0, ...mine.flatMap(e => [walk(b.edges[e].a), walk(b.edges[e].b)]));
}

export function score(s, p, { hidden = true } = {}) {
  let n = s.players[p].offerings;
  for (const b of Object.values(s.buildings)) if (b.p === p) n += b.type === 'settlement' ? 1 : 2;
  if (s.route === p) n += TITLE_POINTS;
  if (s.guard === p) n += TITLE_POINTS;
  if (hidden && s.players[p].cards) n += s.players[p].cards.filter(c => c.type === 'relic').length;
  return n;
}

/** Recursos que recibiría cada jugador con esta suma (sin mirar el banco). */
export function yieldFor(s, sum, onlyTile = null) {
  const b = getBoard(s.seed), out = s.players.map(bag);
  for (const t of b.tiles) {
    if (onlyTile === null ? t.num !== sum : t.id !== onlyTile) continue;
    const res = produces(s, t);
    if (t.id === s.raider || !res) continue;
    for (const v of t.verts) {
      const x = s.buildings[v];
      if (x) out[x.p][res] += x.type === 'city' ? 2 : 1;
    }
  }
  return out;
}

/** Opciones para pulir el destino: [{ die, delta, sum }]. */
export function nudges(s) {
  const out = [];
  s.dice.v.forEach((v, die) => [-1, 1].forEach(delta => {
    if (v + delta >= 1 && v + delta <= 6) out.push({ die, delta, sum: s.dice.v[0] + s.dice.v[1] + delta });
  }));
  return out;
}
