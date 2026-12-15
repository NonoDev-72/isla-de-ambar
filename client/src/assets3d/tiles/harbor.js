// Muelle comercial sobre una casilla de mar.

import * as THREE from 'three';
import { SEA_TOP, PALETTE } from '../constants.js';
import { mat, mesh } from '../materials.js';
import { createSeaTile } from './sea.js';

/**
 * Casilla de mar con muelle comercial. `resource` colorea el banderín
 * (null = puerto genérico 3:1). `facing` = índice de lado (0-5) hacia el que mira el muelle.
 */
export function createHarbor(resource = null, { facing = 0, seed = 1 } = {}) {
  const g = createSeaTile({ seed });
  const dock = new THREE.Group();
  const deck = mesh(new THREE.BoxGeometry(0.22, 0.03, 0.62), mat(PALETTE.wood));
  deck.position.set(0, SEA_TOP + 0.05, 0.55);
  dock.add(deck);
  for (let i = 0; i < 6; i++) { // tablones marcados
    const plank = mesh(new THREE.BoxGeometry(0.23, 0.006, 0.012), mat(PALETTE.woodDark), { cast: false });
    plank.position.set(0, SEA_TOP + 0.068, 0.3 + i * 0.1);
    dock.add(plank);
  }
  [[-0.1, 0.28], [0.1, 0.28], [-0.1, 0.8], [0.1, 0.8]].forEach(([x, z]) => {
    const pile = mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.14, 6), mat(PALETTE.woodDark));
    pile.position.set(x, SEA_TOP + 0.02, z);
    dock.add(pile);
  });
  const mast = mesh(new THREE.CylinderGeometry(0.01, 0.012, 0.3, 6), mat(PALETTE.woodDark));
  mast.position.set(0.07, SEA_TOP + 0.21, 0.32);
  const flagColor = resource ? (PALETTE[{ forest: 'pine', hills: 'brick', pasture: 'wool', fields: 'wheat', mountains: 'ore' }[resource]] ?? 0xffffff) : 0xf2efe6;
  const flag = mesh(new THREE.BoxGeometry(0.004, 0.08, 0.12), mat(flagColor), { cast: false });
  flag.position.set(0.07, SEA_TOP + 0.31, 0.26);
  dock.add(mast, flag);
  // barril de mercancías
  const barrel = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.07, 8), mat(PALETTE.wood));
  barrel.position.set(-0.05, SEA_TOP + 0.1, 0.6);
  dock.add(barrel);
  dock.rotation.y = Math.PI / 6 + facing * Math.PI / 3; // lado 0 = arista entre los vértices 0 y 1
  g.add(dock);
  g.name = `harbor_${resource ?? 'generic'}`;
  g.userData = { kind: 'harbor', resource, ratio: resource ? '2:1' : '3:1' };
  return g;
}
