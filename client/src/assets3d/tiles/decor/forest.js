// Bosque: pinos, árboles y un tocón.

import * as THREE from 'three';
import { PALETTE } from '../../constants.js';
import { mat, mesh } from '../../materials.js';
import { scatter } from '../../layout.js';
import { pineTree, roundTree } from './props.js';

export function forest(g, rand) {
  scatter(rand, 11, { minDist: 0.2 }).forEach((p, i) => {
    const t = i % 4 === 3 ? roundTree(rand, 0.9 + rand() * 0.3) : pineTree(rand, 0.85 + rand() * 0.45);
    t.position.set(p.x, 0, p.z);
    g.add(t);
  });
  // tocón cortado: pista visual de "madera"
  const stump = mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.05, 7), mat(PALETTE.trunk));
  stump.position.set(0.05, 0.025, -0.42);
  g.add(stump);
  const log = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 6), mat(PALETTE.trunk));
  log.rotation.z = Math.PI / 2; log.rotation.y = 0.5;
  log.position.set(-0.12, 0.03, -0.44);
  g.add(log);
}
