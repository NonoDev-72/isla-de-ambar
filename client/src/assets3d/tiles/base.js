// Base común de las casillas de tierra.

import * as THREE from 'three';
import { HEX_RADIUS, TILE_HEIGHT, PALETTE } from '../constants.js';
import { mat, mesh } from '../materials.js';

// ---------------------------------------------------------------- base de casilla
export function tileBase(topColor, rand) {
  const g = new THREE.Group();
  const base = mesh(new THREE.CylinderGeometry(HEX_RADIUS * 0.985, HEX_RADIUS * 0.94, TILE_HEIGHT, 6), mat(PALETTE.soil));
  base.position.y = TILE_HEIGHT / 2;
  g.add(base);
  // capa superior con un ligero bisel
  const top = mesh(new THREE.CylinderGeometry(HEX_RADIUS * 0.95, HEX_RADIUS * 0.985, 0.05, 6), mat(topColor));
  top.position.y = TILE_HEIGHT + 0.025;
  g.add(top);
  // vetas de estrato en el lateral
  const strata = mesh(new THREE.CylinderGeometry(HEX_RADIUS * 0.965, HEX_RADIUS * 0.955, 0.03, 6), mat(PALETTE.soilDark), { cast: false });
  strata.position.y = TILE_HEIGHT * 0.45;
  g.add(strata);
  return g;
}
