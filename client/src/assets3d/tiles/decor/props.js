// Objetos sueltos que decoran las casillas.

import * as THREE from 'three';
import { PALETTE } from '../../constants.js';
import { mat, mesh, jitter } from '../../materials.js';

// ---------------------------------------------------------------- decoraciones por terreno
export function pineTree(rand, s = 1) {
  const g = new THREE.Group();
  const trunk = mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.12, 5), mat(PALETTE.trunk));
  trunk.position.y = 0.06;
  g.add(trunk);
  const col = rand() < 0.5 ? PALETTE.pine : PALETTE.pine2;
  [[0.15, 0.2, 0.13], [0.12, 0.17, 0.23], [0.08, 0.14, 0.32]].forEach(([r, h, y]) => {
    const c = mesh(jitter(new THREE.ConeGeometry(r, h, 6), 0.015, rand), mat(col));
    c.position.y = y;
    c.rotation.y = rand() * Math.PI;
    g.add(c);
  });
  g.scale.setScalar(s);
  return g;
}

export function roundTree(rand, s = 1) {
  const g = new THREE.Group();
  const trunk = mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.14, 5), mat(PALETTE.trunk));
  trunk.position.y = 0.07;
  g.add(trunk);
  const crown = mesh(jitter(new THREE.IcosahedronGeometry(0.12, 0), 0.03, rand), mat(PALETTE.leaf));
  crown.position.y = 0.2;
  crown.scale.y = 1.15;
  g.add(crown);
  g.scale.setScalar(s);
  return g;
}

export function rock(rand, r = 0.06, color = PALETTE.rock) {
  const m = mesh(jitter(new THREE.DodecahedronGeometry(r, 0), r * 0.35, rand), mat(color));
  m.scale.y = 0.6 + rand() * 0.3;
  m.rotation.set(rand(), rand() * 6, rand());
  m.position.y = r * 0.3;
  return m;
}

export function sheep(rand) {
  const g = new THREE.Group();
  const body = mesh(jitter(new THREE.IcosahedronGeometry(0.07, 0), 0.02, rand), mat(PALETTE.wool));
  body.scale.set(1.25, 0.9, 0.95);
  body.position.y = 0.085;
  const head = mesh(new THREE.BoxGeometry(0.045, 0.045, 0.05), mat(PALETTE.sheepFace));
  head.position.set(0.09, 0.1, 0);
  g.add(body, head);
  [[0.04, 0.03], [0.04, -0.03], [-0.04, 0.03], [-0.04, -0.03]].forEach(([x, z]) => {
    const leg = mesh(new THREE.BoxGeometry(0.018, 0.05, 0.018), mat(PALETTE.sheepFace));
    leg.position.set(x, 0.025, z);
    g.add(leg);
  });
  return g;
}

export function cactus(rand) {
  const g = new THREE.Group();
  const trunk = mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.22, 6), mat(PALETTE.cactus));
  trunk.position.y = 0.11;
  g.add(trunk);
  [[1, 0.1, 0.08], [-1, 0.13, 0.06]].forEach(([side, y, h]) => {
    const arm = mesh(new THREE.CylinderGeometry(0.022, 0.022, h, 6), mat(PALETTE.cactus));
    arm.position.set(side * 0.06, y + h / 2, 0);
    const elbow = mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.05, 6), mat(PALETTE.cactus));
    elbow.rotation.z = Math.PI / 2;
    elbow.position.set(side * 0.04, y, 0);
    g.add(arm, elbow);
  });
  g.rotation.y = rand() * Math.PI;
  return g;
}
