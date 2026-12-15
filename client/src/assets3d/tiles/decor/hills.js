// Barrizal: lomas, pilas de ladrillos y un horno.

import * as THREE from 'three';
import { PALETTE } from '../../constants.js';
import { mat, mesh, jitter } from '../../materials.js';
import { scatter } from '../../layout.js';

export function hills(g, rand) {
  // lomas de barro
  scatter(rand, 4, { minDist: 0.4, inner: 0.4 }).forEach(p => {
    const m = mesh(jitter(new THREE.SphereGeometry(0.22, 7, 5, 0, Math.PI * 2, 0, Math.PI / 2), 0.03, rand), mat(PALETTE.clay));
    m.position.set(p.x, -0.01, p.z);
    m.scale.set(1, 0.55 + rand() * 0.3, 0.9);
    g.add(m);
  });
  // pilas de ladrillos
  const pile = (x, z, rot) => {
    const pg = new THREE.Group();
    for (let row = 0; row < 3; row++) for (let i = 0; i < 3 - row; i++) {
      const b = mesh(new THREE.BoxGeometry(0.07, 0.035, 0.035), mat(PALETTE.brick));
      b.position.set((i - (2 - row) / 2) * 0.075, 0.018 + row * 0.036, 0);
      pg.add(b);
    }
    pg.position.set(x, 0, z); pg.rotation.y = rot;
    g.add(pg);
  };
  pile(0.42, 0.15, 0.4);
  pile(-0.38, -0.3, -0.8);
  // horno de adobe
  const kiln = mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.12, 8), mat(PALETTE.kiln));
  kiln.position.set(-0.1, 0.06, 0.5);
  const dome = mesh(new THREE.SphereGeometry(0.07, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), mat(PALETTE.kiln));
  dome.position.set(-0.1, 0.12, 0.5);
  const mouth = mesh(new THREE.BoxGeometry(0.04, 0.05, 0.02), mat(0x2a1a12));
  mouth.position.set(-0.1, 0.04, 0.585);
  g.add(kiln, dome, mouth);
}
