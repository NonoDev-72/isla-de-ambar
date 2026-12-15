// Cuánto vale cada recurso, cada cruce y cada camino.

import { RES } from '../../../core/resources.js';
import { getBoard, PIPS } from '../board.js';
import { produces } from '../constants.js';
import { targets } from '../queries.js';

export const VALUE = { wood: 1, clay: 1.15, wool: 0.95, grain: 1.05, ore: 1.05, amber: 1.2 };

export const empty = () => Object.fromEntries(RES.map(r => [r, 0]));

export const worth = b => RES.reduce((s, r) => s + b[r] * VALUE[r], 0);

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
export function expansion(s, p) {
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
