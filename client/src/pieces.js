// Piezas propias que completan el set de assets3d: faro, santuario de la laguna y vetas de ámbar.
import * as THREE from 'three';
import * as A from './assets3d/assets.js';

const AMBER = () => A.mat(0xffa21f, { emissive: 0xff7a00, emissiveIntensity: 0.55, roughness: 0.25 });
const add = (g, geo, material, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true;
  g.add(m); return m;
};
const dim = (c, k) => new THREE.Color(c).multiplyScalar(k).getHex();

export function createLighthouse(color) {
  const g = new THREE.Group();
  add(g, new THREE.CylinderGeometry(0.13, 0.16, 0.05, 8), A.mat(0x6f747c), 0, 0.025, 0);
  const R = y => 0.088 - y * 0.09; // fuste que se estrecha
  [[0.05, 0xf4efe2], [0.13, color], [0.21, 0xf4efe2], [0.29, color]].forEach(([y, c]) =>
    add(g, new THREE.CylinderGeometry(R(y + 0.03), R(y - 0.05), 0.08, 10), A.mat(c), 0, y + 0.04, 0));
  add(g, new THREE.CylinderGeometry(0.085, 0.07, 0.02, 10), A.mat(dim(color, 0.55)), 0, 0.38, 0);
  add(g, new THREE.CylinderGeometry(0.04, 0.04, 0.06, 8), A.mat(0xffd98a, { emissive: 0xffb02e, emissiveIntensity: 1.8 }), 0, 0.42, 0);
  add(g, new THREE.ConeGeometry(0.066, 0.065, 8), A.mat(dim(color, 0.55)), 0, 0.482, 0);
  add(g, new THREE.BoxGeometry(0.1, 0.07, 0.09), A.mat(color), 0.1, 0.08, 0.04);
  add(g, new THREE.BoxGeometry(0.11, 0.02, 0.1), A.mat(dim(color, 0.6)), 0.1, 0.125, 0.04);
  g.scale.setScalar(A.PIECE_SCALE);
  return g;
}

export function createShrine() {
  const g = A.createSeaTile({ seed: 4 });
  add(g, new THREE.CylinderGeometry(0.4, 0.52, 0.14, 9), A.mat(0x6f747c), -0.1, 0.12, -0.12);
  add(g, new THREE.CylinderGeometry(0.33, 0.37, 0.05, 9), A.mat(0xd9cba6), -0.1, 0.21, -0.12);
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2 + 0.3;
    add(g, new THREE.BoxGeometry(0.06, 0.2 + (i % 3) * 0.05, 0.05), A.mat(0x8a8f96), -0.1 + Math.sin(a) * 0.27, 0.32, -0.12 + Math.cos(a) * 0.27).rotation.y = a;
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
    const c = add(g, new THREE.OctahedronGeometry(0.05 + rand() * 0.035, 0), AMBER(), Math.sin(a) * d, A.TILE_TOP + 0.05, Math.cos(a) * d);
    c.scale.y = 1.6; c.rotation.z = (rand() - 0.5) * 0.8;
  }
  return g;
}
