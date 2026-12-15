// Recursos comunes a todas las modalidades y operaciones con «bolsas» de recursos.

import { must } from './errors.js';

export const RES = ['wood', 'clay', 'wool', 'grain', 'ore', 'amber'];

export const RES_NAME = { wood: 'Madera', clay: 'Arcilla', wool: 'Lana', grain: 'Grano', ore: 'Mineral', amber: 'Ámbar' };

export const TERRAIN_RES = { forest: 'wood', hills: 'clay', pasture: 'wool', fields: 'grain', mountains: 'ore', desert: 'amber' };

export const bag = () => Object.fromEntries(RES.map(r => [r, 0]));

export const total = b => RES.reduce((s, r) => s + (b[r] ?? 0), 0);

export const covers = (have, cost) => RES.every(r => have[r] >= (cost[r] ?? 0));

export function readBag(raw) { // la entrada puede venir de la red
  const out = bag();
  for (const r of RES) {
    const n = raw && typeof raw === 'object' ? raw[r] ?? 0 : 0;
    must(Number.isInteger(n) && n >= 0 && n <= 99, 'Cantidad no válida.');
    out[r] = n;
  }
  return out;
}
