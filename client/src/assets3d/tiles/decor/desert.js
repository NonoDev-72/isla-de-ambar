// Desierto: dunas, cactus y huesos.

import * as THREE from 'three';
import { PALETTE } from '../../constants.js';
import { mat, mesh } from '../../materials.js';
import { scatter } from '../../layout.js';
import { cactus, rock } from './props.js';

export function desert(g, rand) {
  scatter(rand, 4, { minDist: 0.35, inner: 0.38 }).forEach(p => {
    const d = mesh(new THREE.SphereGeometry(0.2, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), mat(PALETTE.dune));
    d.scale.set(1.3, 0.28, 0.7);
    d.rotation.y = rand() * Math.PI;
    d.position.set(p.x, -0.005, p.z);
    g.add(d);
  });
  [[0.45, -0.2], [-0.4, 0.35]].forEach(([x, z]) => { const c = cactus(rand); c.position.set(x, 0, z); g.add(c); });
  for (let i = 0; i < 4; i++) {
    const p = scatter(rand, 1, { inner: 0.45 })[0];
    if (!p) continue;
    const r = rock(rand, 0.04, PALETTE.bone);
    r.position.x = p.x; r.position.z = p.z;
    g.add(r);
  }
}
