// Cuánto vale cada recurso, cada cruce y cada camino.

import { RES } from '../../../core/resources.ts';
import { getBoard, PIPS } from '../board.ts';
import { produces } from '../constants.ts';
import { targets } from '../queries.ts';
import type { Bag, Cost, Res } from '../../../core/types.ts';
import type { IslandView } from '../types.ts';

export const VALUE: Record<Res, number> = { wood: 1, clay: 1.15, wool: 0.95, grain: 1.05, ore: 1.05, amber: 1.2 };

export const empty = (): Bag => Object.fromEntries(RES.map(r => [r, 0])) as Bag;

export const worth = (b: Cost): number => RES.reduce((s, r) => s + (b[r] ?? 0) * VALUE[r], 0);

function income(s: IslandView, p: number) { // puntos de probabilidad por recurso
  const out = empty(), b = getBoard(s.seed);
  for (const [v, x] of Object.entries(s.buildings)) if (x.p === p)
    for (const t of b.verts[Number(v)].tiles) if (produces(s, b.tiles[t])) out[produces(s, b.tiles[t])] += PIPS[b.tiles[t].num] * (x.type === 'city' ? 2 : 1);
  return out;
}

/** Valor estimado de un cruce para `p`. También lo usa la guía para recomendar sitios. */
export function vertexScore(s: IslandView, p: number, v: number): number {
  const b = getBoard(s.seed), have = income(s, p), seen = new Set<Res>();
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
export function expansion(s: IslandView, p: number) {
  const b = getBoard(s.seed), open = targets(s, p, 'road');
  let plan: { edge: number; v: number; d: number; n: number } | null = null;
  for (const e of open) {
    const { a, b: c } = b.edges[e];
    const own = (v: number) => s.buildings[v]?.p === p || b.verts[v].edges.some(o => s.roads[o] === p);
    const starts = [a, c].filter(v => !own(v));
    let layer = starts.length ? starts : [a, c];
    const seen = new Set(layer);
    for (let d = 1; d <= 3 && layer.length; d++) {
      const next: number[] = [];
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
