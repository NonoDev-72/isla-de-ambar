// Faro.

import * as THREE from 'three';
import { PIECE_SCALE } from '../constants.js';
import { mat } from '../materials.js';

const add = (g, geo, material, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true;
  g.add(m); return m;
};

const dim = (c, k) => new THREE.Color(c).multiplyScalar(k).getHex();

export function createLighthouse(color) {
  const g = new THREE.Group();
  add(g, new THREE.CylinderGeometry(0.13, 0.16, 0.05, 8), mat(0x6f747c), 0, 0.025, 0);
  const R = y => 0.088 - y * 0.09; // fuste que se estrecha
  [[0.05, 0xf4efe2], [0.13, color], [0.21, 0xf4efe2], [0.29, color]].forEach(([y, c]) =>
    add(g, new THREE.CylinderGeometry(R(y + 0.03), R(y - 0.05), 0.08, 10), mat(c), 0, y + 0.04, 0));
  add(g, new THREE.CylinderGeometry(0.085, 0.07, 0.02, 10), mat(dim(color, 0.55)), 0, 0.38, 0);
  add(g, new THREE.CylinderGeometry(0.04, 0.04, 0.06, 8), mat(0xffd98a, { emissive: 0xffb02e, emissiveIntensity: 1.8 }), 0, 0.42, 0);
  add(g, new THREE.ConeGeometry(0.066, 0.065, 8), mat(dim(color, 0.55)), 0, 0.482, 0);
  add(g, new THREE.BoxGeometry(0.1, 0.07, 0.09), mat(color), 0.1, 0.08, 0.04);
  add(g, new THREE.BoxGeometry(0.11, 0.02, 0.1), mat(dim(color, 0.6)), 0.1, 0.125, 0.04);
  g.scale.setScalar(PIECE_SCALE);
  return g;
}
