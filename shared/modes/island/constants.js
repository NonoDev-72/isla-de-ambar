// Costes, piezas y cartas. Aquí se ajusta el equilibrio de Isla de Ámbar.

import { RES, TERRAIN_RES } from '../../core/resources.js';

export const COST = {
  road: { wood: 1, wool: 1 },
  settlement: { wood: 1, clay: 2, grain: 1 },
  city: { wool: 1, grain: 1, ore: 2 },
  lighthouse: { clay: 2, ore: 1, amber: 1 },
  card: { wool: 1, amber: 1 },
};

export const costs = () => COST;

export const resOf = () => RES;

/** Recurso que da una casilla. */
export const produces = (s, tile) => TERRAIN_RES[tile.terrain];

export const PIECES = { road: 14, settlement: 5, city: 3, lighthouse: 3 };

export const PIECE_NAME = { road: 'Camino', settlement: 'Poblado', city: 'Villa', lighthouse: 'Faro' };

export const CARDS = {
  lookout: { n: 8, name: 'Vigía', text: 'Mueve al Encapuchado a otra casilla y cobra su tributo.' },
  season: { n: 3, name: 'Estación fértil', text: 'Elige una casilla: produce ahora mismo para todos los que la tocan.' },
  shortcut: { n: 3, name: 'Atajo', text: 'Construye un camino gratis y toma un recurso a tu elección.' },
  wind: { n: 3, name: 'Viento a favor', text: 'Durante este turno cambias con el banco a 2:1.' },
  tide: { n: 3, name: 'Marea de ámbar', text: 'Recoge 2 de ámbar de la orilla.' },
};

export const OFFERING_COST = [2, 3, 4]; // ámbar de la 1.ª, 2.ª y 3.ª ofrenda

export const ROUTE_MIN = 6, TITLE_POINTS = 2;

export const BANK = { wood: 20, clay: 20, wool: 20, grain: 20, ore: 20, amber: 16 };
