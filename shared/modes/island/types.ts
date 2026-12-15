// Tipos de Isla de Ámbar: tablero, construcciones y estado de la partida.

import type { Bag, BasePlayer, GameState, Res, ViewPlayer } from '../../core/types.ts';

export type PieceKind = 'road' | 'settlement' | 'city' | 'lighthouse';
export type Terrain = 'forest' | 'hills' | 'pasture' | 'fields' | 'mountains' | 'desert';

export interface Tile { id: number; q: number; r: number; terrain: Terrain; num: number; verts: number[] }
export interface Vert { id: number; x: number; z: number; tiles: number[]; edges: number[]; adj: number[]; coast: boolean; harbor: Res | null | undefined }
export interface Edge { id: number; a: number; b: number; coast: boolean; sea?: { q: number; r: number; facing: number } }
export interface Harbor { q: number; r: number; facing: number; res: Res | null; verts: [number, number] }
export interface Board { tiles: Tile[]; verts: Vert[]; edges: Edge[]; harbors: Harbor[]; sea?: { q: number; r: number }[] }

export interface Building { p: number; type: Exclude<PieceKind, 'road'> }
export interface Card { type: string; turn: number }
export interface IslandPlayer extends BasePlayer { cards: Card[]; offerings: number }

export interface IslandState extends GameState<IslandPlayer> {
  buildings: Record<number, Building>;
  roads: Record<number, number>;
  bank: Bag;
  deck: string[];
  raider: number | null; // null = en la laguna
  route: number | null;
}

/** Lo que ve una persona: sin mazo ni manos ajenas. */
export type IslandViewPlayer = Omit<ViewPlayer<IslandPlayer>, 'cards'> & { cards?: Card[]; cardCount: number; route: number };
/** Lo mínimo del estado que necesitan las consultas: sirve igual con el estado completo que con una vista. */
export type IslandRead = Pick<IslandState, 'seed' | 'phase' | 'buildings' | 'roads' | 'raider' | 'route' | 'setup' | 'turn' | 'dice'> & { players: { offerings: number }[] };

export type IslandView = Omit<IslandState, 'players' | 'deck'> & {
  players: IslandViewPlayer[];
  deck: number;
  you: number | null;
};

/** Mi propio asiento en la vista: sí incluye mano y cartas. */
export type IslandSeat = IslandViewPlayer & { hand: Bag; cards: Card[] };
