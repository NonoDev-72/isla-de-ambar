// Consultas sobre el estado: no modifican nada.

import { TERRAIN_RES, bag, covers } from '../../core/resources.ts';
import { BUILD, UPGRADES, TIDES, ORDER_POINTS } from './constants.ts';
import { NEAR } from './chart.ts';
import type { Bag, Res } from '../../core/types.ts';
import type { BuildKind, Hex, TidesRead } from './types.ts';

// ------------------------------------------------------------------ consultas
export const resAt = (h: Hex): Res | null => h.terrain ? TERRAIN_RES[h.terrain] : null;

export const pieces = (s: TidesRead, p: number, type: string): number => type === 'ship' ? s.ships.filter(x => x.p === p).length : Object.values(s.buildings).filter(b => b.p === p && b.type === type).length;

export const shipAt = (s: TidesRead, at: number) => s.ships.find(x => x.at === at);

export const corsairAt = (s: TidesRead, at: number) => s.corsairs.findIndex(c => c.at === at);

export const freeSea = (s: TidesRead, at: number) => s.hexes[at].kind === 'sea' && !shipAt(s, at) && corsairAt(s, at) < 0;

export const watched = (s: TidesRead, at: number, p: number | null = null): boolean => [at, ...NEAR[at]].some(n => s.buildings[n]?.type === 'watch' && (p === null || s.buildings[n].p === p));

export const shipRange = (s: TidesRead, p: number) => TIDES[s.tide].range + (pieces(s, p, 'shipyard') ? 1 : 0);

export const bankRate = (s: TidesRead, p: number) => pieces(s, p, 'market') ? 2 : 3;

export const beside = (s: TidesRead, p: number, at: number) => s.ships.some(x => x.p === p && NEAR[at].includes(x.at));

/** Casillas a las que puede navegar un barco: { destino: pasos }. Los corsarios cortan el paso. */
export function reach(s: TidesRead, from: number, steps: number): Record<number, number> {
  const seen: Record<number, number> = { [from]: 0 }; let layer = [from];
  for (let d = 1; d <= steps; d++) {
    const next: number[] = [];
    for (const a of layer) for (const b of NEAR[a]) if (seen[b] === undefined && s.hexes[b].kind === 'sea' && corsairAt(s, b) < 0) { seen[b] = d; next.push(b); }
    layer = next;
  }
  for (const k of Object.keys(seen)) if (!freeSea(s, Number(k))) delete seen[Number(k)];
  return seen;
}

export function targets(s: TidesRead, p: number, kind: string, ship: number | null = null): number[] {
  const ids = (f: (h: Hex) => boolean) => s.hexes.filter(f).map(h => h.id);
  if (kind === 'refuge') return ids(h => h.kind === 'land' && !h.fog && !s.buildings[h.id] && (s.phase === 'setup'
    ? NEAR[h.id].some(n => freeSea(s, n)) : beside(s, p, h.id) || NEAR[h.id].some(n => s.buildings[n]?.p === p)));
  if (UPGRADES.includes(kind as BuildKind)) return ids(h => s.buildings[h.id]?.p === p && s.buildings[h.id].type === 'refuge' && (kind === 'farm' || kind === 'watch' || NEAR[h.id].some(n => s.hexes[n].kind === 'sea')));
  if (kind === 'ship') return s.phase === 'setup' ? NEAR[s.setup.last!].filter(n => freeSea(s, n)) : ids(h => freeSea(s, h.id) && NEAR[h.id].some(n => s.buildings[n]?.p === p));
  if (kind === 'sail') { const x = s.ships.find(y => y.id === ship); return x && x.p === p && !x.used ? Object.keys(reach(s, x.at, shipRange(s, p))).map(Number) : []; }
  return [];
}

/** Abordajes posibles: [{ ship, corsair, power }]. Se gana con dado + power ≥ BOARD_TARGET. */
export function boardings(s: TidesRead, p: number) {
  return s.ships.filter(x => x.p === p && !x.fought).flatMap(x => s.corsairs.flatMap((c, i: number) => NEAR[x.at].includes(c.at)
    ? [{ ship: x.id, corsair: i, power: s.ships.filter(y => y.p === p && NEAR[y.at].includes(c.at)).length + (pieces(s, p, 'watch') ? 1 : 0) }] : []));
}

export const deliveries = (s: TidesRead, p: number) => s.ports.flatMap((o, i: number) => beside(s, p, o.at) ? [{ port: i, ok: s.players[p].hand ? covers(s.players[p].hand, { ...bag(), ...o.order }) : false }] : []);

export function score(s: TidesRead, p: number) {
  const x = s.players[p];
  return x.trophies + x.orders * ORDER_POINTS + Object.values(s.buildings).reduce((n, b) => n + (b.p === p ? BUILD[b.type].points : 0), 0);
}

/** Lo que produce cada jugador con este número. */
export function yieldFor(s: TidesRead, num: number): Bag[] {
  const out = s.players.map(bag);
  for (const h of s.hexes) { const b = s.buildings[h.id]; if (b && h.num === num) out[b.p][resAt(h)!] += b.type === 'farm' ? 2 : 1; }
  return out;
}
