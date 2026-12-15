// Consultas sobre el estado: no modifican nada.

import { getBoard } from './board.ts';
import { bag } from '../../core/resources.ts';
import { produces, TITLE_POINTS } from './constants.ts';
import type { Bag, Res } from '../../core/types.ts';
import type { IslandRead } from './types.ts';

export function count(s: IslandRead, p: number, type: string): number {
  if (type === 'road') return Object.values(s.roads).filter(o => o === p).length;
  return Object.values(s.buildings).filter(b => b.p === p && b.type === type).length;
}

export function canSettle(s: IslandRead, p: number, v: number): boolean {
  const b = getBoard(s.seed), vert = b.verts[v];
  if (!vert || s.buildings[v] || vert.adj.some(a => s.buildings[a])) return false;
  return s.phase === 'setup' || vert.edges.some(e => s.roads[e] === p);
}

export function canRoad(s: IslandRead, p: number, e: number): boolean {
  const b = getBoard(s.seed), edge = b.edges[e];
  if (!edge || s.roads[e] !== undefined) return false;
  if (s.phase === 'setup') return edge.a === s.setup.last || edge.b === s.setup.last;
  return [edge.a, edge.b].some(v => {
    const owner = s.buildings[v]?.p;
    if (owner === p) return true;
    return owner === undefined && b.verts[v].edges.some(o => s.roads[o] === p);
  });
}

export function canUpgrade(s: IslandRead, p: number, v: number, type: string): boolean {
  const b = s.buildings[v];
  if (b?.p !== p || b.type !== 'settlement') return false;
  return type === 'city' || (type === 'lighthouse' && getBoard(s.seed).verts[v].coast);
}

/** Vértices, aristas o casillas donde `p` puede colocar ahora `kind`. */
export function targets(s: IslandRead, p: number, kind: string): number[] {
  const b = getBoard(s.seed), ids = (l: { id: number }[]) => l.map(o => o.id);
  if (kind === 'settlement') return ids(b.verts.filter(v => canSettle(s, p, v.id)));
  if (kind === 'road') return ids(b.edges.filter(e => canRoad(s, p, e.id)));
  if (kind === 'city' || kind === 'lighthouse') return ids(b.verts.filter(v => canUpgrade(s, p, v.id, kind)));
  if (kind === 'season') return ids(b.tiles.filter(t => t.id !== s.raider && produces(s, t)));
  if (kind === 'raider') return ids(b.tiles.filter(t => t.id !== s.raider && !t.verts.some(v => s.buildings[v]?.type === 'lighthouse')));
  return [];
}

export function bankRate(s: IslandRead, p: number, res: Res): number {
  if (s.turn.wind && s.turn.p === p) return 2;
  const b = getBoard(s.seed);
  let rate = 4;
  for (const [v, x] of Object.entries(s.buildings)) {
    if (x.p !== p) continue;
    if (x.type === 'lighthouse') rate = Math.min(rate, 3);
    const h = b.verts[Number(v)].harbor;
    if (h === null) rate = Math.min(rate, 3);
    if (h === res) return 2;
  }
  return rate;
}

export function routeLength(s: IslandRead, p: number): number {
  const b = getBoard(s.seed), used = new Set<number>();
  const mine = Object.keys(s.roads).map(Number).filter(e => s.roads[e] === p);
  const walk = (v: number): number => {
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

export function score(s: IslandRead, p: number): number {
  let n = s.players[p].offerings;
  for (const b of Object.values(s.buildings)) if (b.p === p) n += b.type === 'settlement' ? 1 : 2;
  if (s.route === p) n += TITLE_POINTS;
  return n;
}

/** Recursos que recibiría cada jugador con esta suma (sin mirar el banco). */
export function yieldFor(s: IslandRead, sum: number | null, onlyTile: number | null = null): Bag[] {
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
export function nudges(s: IslandRead) {
  const out: { die: number; delta: number; sum: number }[] = [], dice = s.dice!;
  dice.v.forEach((v, die) => [-1, 1].forEach(delta => {
    if (v + delta >= 1 && v + delta <= 6) out.push({ die, delta, sum: dice.v[0] + dice.v[1] + delta });
  }));
  return out;
}
