// Tipos de Mareas y Corsarios: carta de navegación, barcos, corsarios y estado.

import type { Bag, BasePlayer, Cost, GameState, ViewPlayer } from '../../core/types.ts';

export type BuildKind = 'refuge' | 'farm' | 'market' | 'shipyard' | 'watch' | 'ship';
export type HexKind = 'sea' | 'land' | 'port';

export interface Hex { id: number; q: number; r: number; kind: HexKind; terrain?: string; num?: number; fog?: boolean }
export interface Ship { id: number; p: number; at: number; used?: boolean; fought?: boolean }
export interface Corsair { at: number; hold: Bag }
export interface Port { at: number; order: Cost }
export interface TidesPlayer extends BasePlayer { trophies: number; orders: number; found: number }

export interface TidesState extends GameState<TidesPlayer> {
  hexes: Hex[];
  buildings: Record<number, { p: number; type: Exclude<BuildKind, 'ship'> }>;
  ships: Ship[];
  corsairs: Corsair[];
  ports: Port[];
  tide: number;
}

/** Lo mínimo del estado que necesitan las consultas: sirve con el estado completo y con una vista. */
export type TidesRead = Pick<TidesState, 'phase' | 'setup' | 'turn' | 'hexes' | 'buildings' | 'ships' | 'ports' | 'tide'> & {
  corsairs: { at: number }[];
  players: { hand?: Bag; trophies: number; orders: number }[];
};

export type TidesView = Omit<TidesState, 'players' | 'corsairs' | 'seed'> & {
  players: ViewPlayer<TidesPlayer>[];
  corsairs: { at: number; loot: number }[];
  you: number | null;
};

/** Mi propio asiento en la vista. */
export type TidesSeat = TidesView['players'][number] & { hand: Bag };
