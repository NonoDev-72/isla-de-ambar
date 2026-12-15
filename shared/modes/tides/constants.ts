// Construcciones y constantes. Aquí se ajusta el equilibrio de Mareas y Corsarios.

import type { Cost } from '../../core/types.ts';
import type { BuildKind } from './types.ts';

export const BUILD: Record<BuildKind, { name: string; cost: Cost; points: number; max: number }> = {
  refuge: { name: 'Refugio', cost: { wood: 1, clay: 1, wool: 1 }, points: 1, max: 8 },
  farm: { name: 'Hacienda', cost: { clay: 1, grain: 2 }, points: 2, max: 2 },
  market: { name: 'Lonja', cost: { wood: 1, grain: 1, wool: 1 }, points: 2, max: 2 },
  shipyard: { name: 'Astillero', cost: { wood: 2, ore: 1 }, points: 2, max: 2 },
  watch: { name: 'Atalaya', cost: { clay: 1, ore: 2 }, points: 2, max: 2 },
  ship: { name: 'Balandra', cost: { wood: 2, wool: 1 }, points: 0, max: 3 },
};

export const UPGRADES: BuildKind[] = ['farm', 'market', 'shipyard', 'watch'];

export const TIDES: { name: string; range: number }[] = [{ name: 'Bajamar', range: 2 }, { name: 'Media marea', range: 3 }, { name: 'Pleamar', range: 4 }];

export const ORDER_POINTS = 2, BOARD_TARGET = 5, CORSAIR_STEPS = 2, HEAVY = 8;

export const RADIUS = 4;
