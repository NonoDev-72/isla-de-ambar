// Recursos comunes a todas las modalidades y operaciones con «bolsas» de recursos.

import { must } from './errors.ts';
import type { Res, Bag, Cost } from './types.ts';

export const RES: readonly Res[] = ['wood', 'clay', 'wool', 'grain', 'ore', 'amber'];

export const RES_NAME: Record<Res, string> = { wood: 'Madera', clay: 'Arcilla', wool: 'Lana', grain: 'Grano', ore: 'Mineral', amber: 'Ámbar' };

export const TERRAIN_RES: Record<string, Res> = { forest: 'wood', hills: 'clay', pasture: 'wool', fields: 'grain', mountains: 'ore', desert: 'amber' };

export const bag = (): Bag => Object.fromEntries(RES.map(r => [r, 0])) as Bag;

export const total = (b: Cost): number => RES.reduce((s, r) => s + (b[r] ?? 0), 0);

export const covers = (have: Bag, cost: Cost): boolean => RES.every(r => have[r] >= (cost[r] ?? 0));

export function readBag(raw: unknown): Bag { // la entrada puede venir de la red
  const out = bag();
  for (const r of RES) {
    const n = raw && typeof raw === 'object' ? (raw as Cost)[r] ?? 0 : 0;
    must(Number.isInteger(n) && n >= 0 && n <= 99, 'Cantidad no válida.');
    out[r] = n;
  }
  return out;
}
