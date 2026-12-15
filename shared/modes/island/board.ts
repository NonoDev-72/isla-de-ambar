// Generador de la isla. Cada semilla produce siempre la misma isla, así que el
// servidor solo envía la semilla y el navegador la reconstruye.
//
// Forma propia: una laguna central rodeada de tierra de contorno irregular.
// Las coordenadas de vértice son enteras: x_mundo = X·√3/2, z_mundo = Z/2.

import { DIRS } from '../../core/hex.ts';
import { seeded, shuffle } from '../../core/random.ts';
import type { Rand, Res } from '../../core/types.ts';
import type { Board, Edge, Terrain, Tile, Vert } from './types.ts';

type Cell = { q: number; r: number };

const CX = [0, 1, 1, 0, -1, -1];
const CZ = [2, 1, -1, -2, -1, 1];
const LAND = 20;
const TERRAIN_BAG: Record<Terrain, number> = { forest: 4, hills: 4, pasture: 4, fields: 3, mountains: 3, desert: 2 };
const NUMBER_BAG = [2, 3, 3, 4, 4, 4, 5, 5, 6, 6, 8, 8, 9, 9, 10, 10, 10, 11, 11, 12];
const HARBORS: (Res | null)[] = ['wood', 'clay', 'wool', 'grain', 'ore', null, null, null];

export const PIPS: Record<number, number> = { 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 8: 5, 9: 4, 10: 3, 11: 2, 12: 1 };

const key = (q: number, r: number) => `${q},${r}`;
const dist = (q: number, r: number) => Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r));

function growIsland(rand: Rand) {
  const land = new Map<string, Cell>();
  DIRS.forEach(([q, r]) => land.set(key(q, r), { q, r }));
  while (land.size < LAND) {
    const frontier = new Map();
    for (const c of land.values()) for (const [dq, dr] of DIRS) {
      const q = c.q + dq, r = c.r + dr, k = key(q, r);
      if (land.has(k) || dist(q, r) > 3 || dist(q, r) === 0) continue;
      frontier.set(k, { q, r, n: (frontier.get(k)?.n ?? 0) + 1 });
    }
    // favorece huecos con dos o más vecinos: costa irregular pero sin penínsulas finas
    const opts = [...frontier.values()].map(c => ({ ...c, w: c.n === 1 ? 0.35 : c.n * 1.5 }));
    let pick = rand() * opts.reduce((s, c) => s + c.w, 0);
    const c = opts.find(o => (pick -= o.w) <= 0) ?? opts[0];
    land.set(key(c.q, c.r), { q: c.q, r: c.r });
  }
  return land;
}

// Todo el mar salvo la laguna debe estar conectado con el exterior.
function seaIsOpen(land: Map<string, Cell>) {
  const seen = new Set([key(4, 0)]), queue: [number, number][] = [[4, 0]];
  while (queue.length) {
    const [q, r] = queue.pop()!;
    for (const [dq, dr] of DIRS) {
      const a = q + dq, b = r + dr, k = key(a, b);
      if (dist(a, b) > 4 || seen.has(k) || land.has(k)) continue;
      seen.add(k); queue.push([a, b]);
    }
  }
  return seen.size + land.size + 1 === 61;
}

function assign(cells: Cell[], rand: Rand) {
  const at = new Map(cells.map((c, i: number) => [key(c.q, c.r), i]));
  const near = cells.map(c => DIRS.map(([q, r]) => at.get(key(c.q + q, c.r + r))).filter((i): i is number => i !== undefined));
  const terrains = Object.entries(TERRAIN_BAG).flatMap(([t, n]) => Array(n).fill(t));
  for (let tries = 0; tries < 4000; tries++) {
    const t = shuffle(terrains, rand), n = shuffle(NUMBER_BAG, rand);
    const ok = cells.every((_: unknown, i: number) => {
      const hot = n[i] === 6 || n[i] === 8;
      if (t[i] === 'desert' && (hot || n[i] === 2 || n[i] === 12)) return false;
      if (hot && near[i].some(j => n[j] === 6 || n[j] === 8)) return false;
      return near[i].filter(j => t[j] === t[i]).length <= (t[i] === 'desert' ? 0 : 1);
    });
    if (ok) return { t, n };
  }
  return null;
}

function build(seed: number): Board {
  const rand = seeded(seed);
  for (;;) {
    const land = growIsland(rand);
    if (!seaIsOpen(land)) continue;
    const cells = [...land.values()].sort((a, b) => a.r - b.r || a.q - b.q);
    const given = assign(cells, rand);
    if (!given) continue;
    const board = wire(cells, given);
    if (placeHarbors(board, land, rand)) return board;
  }
}

function wire(cells: Cell[], { t, n }: { t: Terrain[]; n: number[] }): Board {
  const verts: Vert[] = [], edges: Edge[] = [], vAt = new Map<string, number>(), eAt = new Map<string, number>();
  const tiles: Tile[] = cells.map((c, id) => ({ id, ...c, terrain: t[id], num: n[id], verts: [] }));
  for (const tile of tiles) {
    for (let i = 0; i < 6; i++) {
      const x = 2 * tile.q + tile.r + CX[i], z = 3 * tile.r + CZ[i], k = key(x, z);
      if (!vAt.has(k)) { vAt.set(k, verts.length); verts.push({ id: verts.length, x, z, tiles: [], edges: [], adj: [], coast: false, harbor: undefined }); }
      const v = verts[vAt.get(k)!];
      v.tiles.push(tile.id); tile.verts.push(v.id);
    }
    for (let i = 0; i < 6; i++) {
      const a = tile.verts[i], b = tile.verts[(i + 1) % 6], k = a < b ? key(a, b) : key(b, a);
      if (!eAt.has(k)) {
        eAt.set(k, edges.length);
        edges.push({ id: edges.length, a, b, coast: false });
        verts[a].edges.push(edges.length - 1); verts[b].edges.push(edges.length - 1);
        verts[a].adj.push(b); verts[b].adj.push(a);
      }
      const q = tile.q + DIRS[i][0], r = tile.r + DIRS[i][1];
      const sea = !cells.some(c => c.q === q && c.r === r) && dist(q, r) > 0;
      if (sea) {
        const e = edges[eAt.get(k)!];
        // `facing`: lado de la casilla de mar que mira a esta arista
        Object.assign(e, { coast: true, sea: { q, r, facing: (i + 3) % 6 } });
        verts[a].coast = verts[b].coast = true;
      }
    }
  }
  return { tiles, verts, edges, harbors: [] };
}

function placeHarbors(board: Board, land: Map<string, Cell>, rand: Rand) {
  // recorre la costa en orden para repartir los muelles
  const coast = board.edges.filter(e => e.coast);
  const loop = [coast[0]];
  let end = coast[0].b;
  while (loop.length < coast.length) {
    const next = coast.find(e => !loop.includes(e) && (e.a === end || e.b === end));
    if (!next) return false;
    loop.push(next); end = next.a === end ? next.b : next.a;
  }
  const kinds = shuffle(HARBORS, rand), offset = Math.floor(rand() * loop.length);
  for (let h = 0; h < kinds.length; h++) {
    const base = offset + Math.round(h * loop.length / kinds.length);
    const e = [0, 1, -1, 2].map(d => loop[(base + d + loop.length) % loop.length]).find(c =>
      board.verts[c.a].harbor === undefined && board.verts[c.b].harbor === undefined &&
      !board.harbors.some(o => o.q === c.sea!.q && o.r === c.sea!.r));
    if (!e) return false;
    board.harbors.push({ ...e.sea!, res: kinds[h], verts: [e.a, e.b] });
    board.verts[e.a].harbor = board.verts[e.b].harbor = kinds[h];
  }
  // anillo de mar decorativo: todo lo que toca tierra y no es muelle
  const sea = new Map<string, Cell>();
  for (const c of land.values()) for (const [dq, dr] of DIRS) {
    const q = c.q + dq, r = c.r + dr, k = key(q, r);
    if (!land.has(k) && dist(q, r) && !board.harbors.some(h => h.q === q && h.r === r)) sea.set(k, { q, r });
  }
  board.sea = [...sea.values()];
  return true;
}

const cache = new Map<number, Board>();
export function getBoard(seed: number): Board {
  if (!cache.has(seed)) {
    if (cache.size > 200) cache.delete(cache.keys().next().value!);
    cache.set(seed, build(seed));
  }
  return cache.get(seed)!;
}
