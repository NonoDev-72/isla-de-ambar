// Casillas del tablero.

import * as THREE from 'three';
import { TILE_TOP, PALETTE, TERRAINS } from '../constants.js';
import { rng } from '../materials.js';
import { tileBase } from './base.js';
import { DECOR } from './decor/index.js';
import { createSeaTile } from './sea.js';

export { createSeaTile } from './sea.js';
export { createHarbor } from './harbor.js';

/**
 * Crea una casilla de terreno.
 * @param {'forest'|'hills'|'pasture'|'fields'|'mountains'|'desert'} type
 * @param {{seed?: number}} [opts] semilla para variar la distribución de elementos
 */
export function createTile(type, { seed = 1 } = {}) {
  if (type === 'sea') return createSeaTile({ seed });
  if (!DECOR[type]) throw new Error(`Terreno desconocido: ${type}`);
  const rand = rng(seed * 97 + TERRAINS.indexOf(type) * 13 + 1);
  const g = tileBase(PALETTE[type], rand);
  const deco = new THREE.Group();
  deco.position.y = TILE_TOP;
  DECOR[type](deco, rand);
  g.add(deco);
  g.name = `tile_${type}`;
  g.userData = { kind: 'tile', terrain: type };
  return g;
}
