// Dados.

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mat, mesh } from './materials.js';

// ---------------------------------------------------------------- API: dados
// Caras: +Y=1, -Y=6, +X=2, -X=5, +Z=3, -Z=4 (opuestas suman 7)
const PIP_LAYOUT = {
  1: [[0, 0]],
  2: [[-1, -1], [1, 1]],
  3: [[-1, -1], [0, 0], [1, 1]],
  4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
  6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
};

const FACES = { // valor → [normal, eje u, eje v]
  1: [[0, 1, 0], [1, 0, 0], [0, 0, 1]],
  6: [[0, -1, 0], [1, 0, 0], [0, 0, 1]],
  2: [[1, 0, 0], [0, 0, 1], [0, 1, 0]],
  5: [[-1, 0, 0], [0, 0, 1], [0, 1, 0]],
  3: [[0, 0, 1], [1, 0, 0], [0, 1, 0]],
  4: [[0, 0, -1], [1, 0, 0], [0, 1, 0]],
};

/** Dado de lado 0.3. Centro en y = size/2. */
export function createDie({ color = 0xf1e7d0, pipColor = 0x8c2a1c, size = 0.3 } = {}) {
  const g = new THREE.Group();
  const body = mesh(new RoundedBoxGeometry(size, size, size, 3, size * 0.14), mat(color, { roughness: 0.45, flatShading: false }));
  g.add(body);
  const pipGeo = new THREE.SphereGeometry(size * 0.075, 10, 6);
  const half = size / 2, sp = size * 0.26;
  for (const [val, [n, u, v]] of Object.entries(FACES)) {
    for (const [a, b] of PIP_LAYOUT[val]) {
      const pip = mesh(pipGeo, mat(pipColor, { roughness: 0.6, flatShading: false }), { cast: false });
      pip.position.set(
        n[0] * (half - size * 0.012) + u[0] * a * sp + v[0] * b * sp,
        n[1] * (half - size * 0.012) + u[1] * a * sp + v[1] * b * sp,
        n[2] * (half - size * 0.012) + u[2] * a * sp + v[2] * b * sp,
      );
      pip.scale.set(1 - Math.abs(n[0]) * 0.65, 1 - Math.abs(n[1]) * 0.65, 1 - Math.abs(n[2]) * 0.65);
      g.add(pip);
    }
  }
  const wrapper = new THREE.Group();
  g.position.y = size / 2;
  wrapper.add(g);
  wrapper.name = 'die';
  wrapper.userData = { kind: 'die', body: g };
  return wrapper;
}

/** Rotación (Euler) que deja `value` mirando hacia arriba. Aplícala a die.userData.body. */
export function dieRotationFor(value) {
  const r = {
    1: [0, 0, 0], 6: [Math.PI, 0, 0],
    2: [0, 0, Math.PI / 2], 5: [0, 0, -Math.PI / 2],
    3: [-Math.PI / 2, 0, 0], 4: [Math.PI / 2, 0, 0],
  }[value];
  return new THREE.Euler(...r);
}
