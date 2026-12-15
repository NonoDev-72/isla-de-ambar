// El Encapuchado (diseño original).

import * as THREE from 'three';
import { PALETTE } from '../constants.js';
import { mat, mesh } from '../materials.js';

// ---------------------------------------------------------------- API: ladrón (diseño original: "el Encapuchado")
export function createRobber() {
  const g = new THREE.Group();
  // capa con silueta torneada
  const pts = [[0, 0], [0.12, 0], [0.125, 0.02], [0.1, 0.12], [0.075, 0.24], [0.08, 0.3], [0.06, 0.36], [0, 0.4]]
    .map(([x, y]) => new THREE.Vector2(x, y));
  const cloak = mesh(new THREE.LatheGeometry(pts, 9), mat(PALETTE.robberCloth));
  g.add(cloak);
  // capucha
  const hood = mesh(new THREE.SphereGeometry(0.075, 9, 6, 0, Math.PI * 2, 0, Math.PI * 0.62), mat(PALETTE.robber));
  hood.position.y = 0.36;
  hood.scale.set(1, 1.15, 1.05);
  const face = mesh(new THREE.CircleGeometry(0.045, 10), mat(0x0b0a0e));
  face.position.set(0, 0.35, 0.068);
  face.rotation.x = -0.1;
  // ojos brillantes
  const eyeMat = mat(0xffd27a, { emissive: 0xffaa33, emissiveIntensity: 1.2 });
  [-0.017, 0.017].forEach(x => {
    const e = mesh(new THREE.SphereGeometry(0.007, 6, 4), eyeMat, { cast: false });
    e.position.set(x, 0.355, 0.072);
    g.add(e);
  });
  // cinturón y saco al hombro
  const belt = mesh(new THREE.TorusGeometry(0.083, 0.008, 4, 12), mat(0x7a5a2e));
  belt.rotation.x = Math.PI / 2; belt.position.y = 0.2;
  const sack = mesh(new THREE.IcosahedronGeometry(0.055, 1), mat(0xa88a5a));
  sack.scale.set(1, 1.2, 0.9);
  sack.position.set(-0.08, 0.3, -0.06);
  // farol
  const lanternGroup = new THREE.Group();
  const cage = mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.045, 6), mat(0x3a3430, { metalness: 0.4, roughness: 0.5 }));
  const flame = mesh(new THREE.OctahedronGeometry(0.016), mat(PALETTE.lantern, { emissive: PALETTE.lantern, emissiveIntensity: 2 }), { cast: false });
  const topCap = mesh(new THREE.ConeGeometry(0.026, 0.02, 6), mat(0x3a3430));
  topCap.position.y = 0.032;
  lanternGroup.add(cage, flame, topCap);
  lanternGroup.position.set(0.11, 0.16, 0.04);
  const light = new THREE.PointLight(PALETTE.lantern, 0.5, 0.8, 2);
  light.position.copy(lanternGroup.position);
  g.add(hood, face, belt, sack, lanternGroup, light);
  g.name = 'robber';
  g.userData = { kind: 'robber' };
  return g;
}
