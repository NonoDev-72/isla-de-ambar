// Pradera: ovejas, arbustos y una valla.

import * as THREE from 'three';
import { PALETTE } from '../../constants.js';
import { mat, mesh, jitter } from '../../materials.js';
import { scatter } from '../../layout.js';
import { sheep } from './props.js';

export function pasture(g, rand) {
  scatter(rand, 4, { minDist: 0.28 }).forEach(p => {
    const s = sheep(rand);
    s.position.set(p.x, 0, p.z);
    s.rotation.y = rand() * Math.PI * 2;
    g.add(s);
  });
  scatter(rand, 4, { minDist: 0.2, inner: 0.5 }).forEach(p => {
    const b = mesh(jitter(new THREE.IcosahedronGeometry(0.06, 0), 0.02, rand), mat(PALETTE.bush));
    b.position.set(p.x, 0.04, p.z);
    g.add(b);
  });
  // tramo de valla
  const fence = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const post = mesh(new THREE.BoxGeometry(0.02, 0.09, 0.02), mat(PALETTE.fence));
    post.position.set(i * 0.1, 0.045, 0);
    fence.add(post);
  }
  [0.035, 0.07].forEach(y => {
    const rail = mesh(new THREE.BoxGeometry(0.32, 0.015, 0.012), mat(PALETTE.fence));
    rail.position.set(0.15, y, 0);
    fence.add(rail);
  });
  fence.position.set(-0.2, 0, -0.62);
  g.add(fence);
}
