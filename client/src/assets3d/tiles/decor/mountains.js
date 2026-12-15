// Cumbres: picos nevados y cristales de mineral.

import * as THREE from 'three';
import { PALETTE } from '../../constants.js';
import { mat, mesh, jitter } from '../../materials.js';
import { scatter } from '../../layout.js';
import { rock } from './props.js';

export function mountains(g, rand) {
  const peaks = [[-0.3, -0.25, 0.32, 0.55], [0.35, -0.2, 0.28, 0.45], [0.02, 0.48, 0.26, 0.4], [-0.45, 0.25, 0.2, 0.3]];
  peaks.forEach(([x, z, r, h]) => {
    const peak = mesh(jitter(new THREE.ConeGeometry(r, h, 6, 2), 0.04, rand), mat(rand() < 0.5 ? PALETTE.rock : PALETTE.mountains));
    peak.position.set(x, h / 2 - 0.01, z);
    peak.rotation.y = rand() * Math.PI;
    g.add(peak);
    if (h > 0.4) {
      const cap = mesh(new THREE.ConeGeometry(r * 0.38, h * 0.36, 6), mat(PALETTE.snow));
      cap.position.set(x, h * 0.84, z);
      cap.rotation.y = peak.rotation.y;
      g.add(cap);
    }
  });
  // cristales de mineral
  [[0.42, 0.28], [0.3, 0.4], [-0.05, -0.55]].forEach(([x, z]) => {
    const c = mesh(new THREE.OctahedronGeometry(0.05, 0), mat(PALETTE.ore, { roughness: 0.35, metalness: 0.2, emissive: 0x1a3a6a, emissiveIntensity: 0.4 }));
    c.scale.y = 1.8;
    c.position.set(x, 0.07, z);
    c.rotation.z = (rand() - 0.5) * 0.6;
    g.add(c);
  });
  scatter(rand, 3, { inner: 0.4 }).forEach(p => { const r = rock(rand, 0.05, PALETTE.rockDark); r.position.x = p.x; r.position.z = p.z; g.add(r); });
}
