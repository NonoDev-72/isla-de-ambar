// Casilla de mar.

import * as THREE from 'three';
import { HEX_RADIUS, SEA_TOP, PALETTE } from '../constants.js';
import { mat, mesh, rng } from '../materials.js';
import { scatter } from '../layout.js';

export function createSeaTile({ seed = 1 } = {}) {
  const rand = rng(seed * 31 + 7);
  const g = new THREE.Group();
  const bed = mesh(new THREE.CylinderGeometry(HEX_RADIUS * 0.985, HEX_RADIUS * 0.94, SEA_TOP - 0.02, 6), mat(PALETTE.seaDeep), { cast: false });
  bed.position.y = (SEA_TOP - 0.02) / 2;
  const water = mesh(new THREE.CylinderGeometry(HEX_RADIUS * 0.985, HEX_RADIUS * 0.985, 0.03, 6),
    mat(PALETTE.sea, { roughness: 0.25, metalness: 0.05, transparent: true, opacity: 0.92 }), { cast: false });
  water.position.y = SEA_TOP - 0.015;
  g.add(bed, water);
  // crestas de espuma
  for (let i = 0; i < 4; i++) {
    const p = scatter(rand, 1, { inner: 0.1 })[0];
    if (!p) continue;
    const crest = mesh(new THREE.TorusGeometry(0.06 + rand() * 0.05, 0.008, 3, 10, Math.PI * 0.9), mat(PALETTE.foam), { cast: false });
    crest.rotation.x = -Math.PI / 2;
    crest.rotation.z = rand() * Math.PI * 2;
    crest.position.set(p.x, SEA_TOP + 0.002, p.z);
    g.add(crest);
  }
  g.name = 'tile_sea';
  g.userData = { kind: 'tile', terrain: 'sea' };
  return g;
}
