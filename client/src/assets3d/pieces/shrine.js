// Santuario de la laguna y vetas de ámbar.

import * as THREE from 'three';
import { TILE_TOP } from '../constants.js';
import { mat } from '../materials.js';
import { createSeaTile } from '../tiles/sea.js';

const AMBER = () => mat(0xffa21f, { emissive: 0xff7a00, emissiveIntensity: 0.55, roughness: 0.25 });

const add = (g, geo, material, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true;
  g.add(m); return m;
};

export function createShrine() {
  const g = createSeaTile({ seed: 4 });
  add(g, new THREE.CylinderGeometry(0.4, 0.52, 0.14, 9), mat(0x6f747c), -0.1, 0.12, -0.12);
  add(g, new THREE.CylinderGeometry(0.33, 0.37, 0.05, 9), mat(0xd9cba6), -0.1, 0.21, -0.12);
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2 + 0.3;
    add(g, new THREE.BoxGeometry(0.06, 0.2 + (i % 3) * 0.05, 0.05), mat(0x8a8f96), -0.1 + Math.sin(a) * 0.27, 0.32, -0.12 + Math.cos(a) * 0.27).rotation.y = a;
  }
  const core = add(g, new THREE.OctahedronGeometry(0.15, 0), AMBER(), -0.1, 0.5, -0.12);
  core.scale.y = 1.7;
  return g;
}

/** Vetas de ámbar para la casilla de desierto, que en este juego sí produce. */
export function amberVein(rand) {
  const g = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2 + rand(), d = 0.5 + rand() * 0.18;
    const c = add(g, new THREE.OctahedronGeometry(0.05 + rand() * 0.035, 0), AMBER(), Math.sin(a) * d, TILE_TOP + 0.05, Math.cos(a) * d);
    c.scale.y = 1.6; c.rotation.z = (rand() - 0.5) * 0.8;
  }
  return g;
}
