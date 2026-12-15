// Carta de navegación: forma fija, islas y puertos al azar.

import { DIRS } from '../../core/hex.ts';
import { shuffle } from '../../core/random.ts';
import { RES } from '../../core/resources.ts';
import { RADIUS as R } from './constants.ts';
import type { Cost, Rand } from '../../core/types.ts';
import type { Hex, HexKind } from './types.ts';

type Cell = { q: number; r: number };

const key = (q: number, r: number) => `${q},${r}`;

export const dist = (a: Cell, b: Cell): number => Math.max(Math.abs(a.q - b.q), Math.abs(a.r - b.r), Math.abs(a.q + a.r - b.q - b.r));

// ------------------------------------------------------------------ carta de navegación
const ALL: { id: number; q: number; r: number }[] = [];

for (let r = -R; r <= R; r++) for (let q = -R; q <= R; q++) if (Math.abs(q + r) <= R) ALL.push({ id: ALL.length, q, r });

const AT = new Map(ALL.map(h => [key(h.q, h.r), h.id]));

/** Casillas vecinas de cada casilla (la forma de la carta es fija). */
export const NEAR = ALL.map(h => DIRS.map(([q, r]) => AT.get(key(h.q + q, h.r + r))).filter((i): i is number => i !== undefined));

export function makeChart(rand: Rand): Hex[] {
  const pick = <T>(l: T[]): T => l[Math.floor(rand() * l.length)];
  for (;;) {
    const kind: HexKind[] = Array(ALL.length).fill('sea'), island = Array(ALL.length).fill(-1);
    const open = (id: number, own: number) => kind[id] === 'sea' && NEAR[id].every(n => kind[n] === 'sea' || island[n] === own);
    let ok = true;
    for (let i = 0; i < 9 && ok; i++) { // 3 islas conocidas de 4, 3 ocultas de 3 y 3 puertos
      const size = i < 3 ? 4 : i < 6 ? 3 : 1, port = i >= 6;
      const spots = ALL.filter(h => open(h.id, i)); if (!spots.length) { ok = false; break; }
      const land = [pick(spots).id]; kind[land[0]] = port ? 'port' : 'land'; island[land[0]] = i;
      while (land.length < size) {
        const grow = [...new Set(land.flatMap(l => NEAR[l]))].filter(n => open(n, i));
        if (!grow.length) { ok = false; break; }
        const n = pick(grow); kind[n] = 'land'; island[n] = i; land.push(n);
      }
    }
    if (!ok) continue;
    const sea = ALL.filter(h => kind[h.id] === 'sea'), seen = new Set([sea[0].id]), queue = [sea[0].id];
    while (queue.length) for (const n of NEAR[queue.pop()!]) if (kind[n] === 'sea' && !seen.has(n)) { seen.add(n); queue.push(n); }
    if (seen.size !== sea.length) continue; // todo el mar debe ser navegable
    const home = shuffle(['forest', 'forest', 'forest', 'hills', 'hills', 'pasture', 'pasture', 'fields', 'fields', 'mountains', 'mountains', 'desert'], rand);
    const far = shuffle(['forest', 'hills', 'pasture', 'fields', 'fields', 'mountains', 'mountains', 'desert', 'desert'], rand);
    const numH = shuffle([1, 2, 3, 4, 5, 6, 1, 2, 3, 4, 5, 6], rand), numF = shuffle([1, 2, 3, 4, 5, 6, 1, 3, 5], rand);
    return ALL.map((h): Hex => kind[h.id] !== 'land' ? { ...h, kind: kind[h.id] } : island[h.id] < 3
      ? { ...h, kind: 'land', terrain: home.pop(), num: numH.pop(), fog: false }
      : { ...h, kind: 'land', terrain: far.pop(), num: numF.pop(), fog: true });
  }
}

export function makeOrder(rand: Rand): Cost {
  const [a, b] = shuffle(RES.filter(r => r !== 'amber'), rand);
  return rand() < 0.35 ? { [a]: 2, amber: 1 } : { [a]: 2, [b]: 2 };
}
