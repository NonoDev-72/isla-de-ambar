// Trigal: surcos de trigo y pacas.

import * as THREE from 'three';
import { PALETTE } from '../../constants.js';
import { mat, mesh } from '../../materials.js';
import { insideHex } from '../../layout.js';

export function fields(g, rand) {
  // surcos de trigo, recortados al hexágono
  const rows = 7, step = 0.13;
  for (let i = 0; i < rows; i++) {
    const z = (i - (rows - 1) / 2) * step;
    for (let x = -0.78; x <= 0.78; x += 0.075) {
      if (!insideHex(x, z, 0.82) || Math.hypot(x, z) < 0.36) continue;
      const h = 0.07 + rand() * 0.04;
      const stalk = mesh(new THREE.ConeGeometry(0.03, h, 4), mat(rand() < 0.25 ? PALETTE.wheatDark : PALETTE.wheat));
      stalk.position.set(x + (rand() - 0.5) * 0.02, h / 2, z + (rand() - 0.5) * 0.02);
      stalk.rotation.y = rand();
      g.add(stalk);
    }
  }
  // pacas de heno
  [[0.25, 0.08], [-0.28, -0.04]].forEach(([x, z]) => {
    const bale = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.09, 8), mat(PALETTE.hay));
    bale.rotation.z = Math.PI / 2; bale.rotation.y = rand() * 3;
    bale.position.set(x, 0.06, z);
    g.add(bale);
  });
}
