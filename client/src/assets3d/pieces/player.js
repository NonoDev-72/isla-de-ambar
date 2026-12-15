// Piezas de jugador: poblado, ciudad y camino.

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PLAYER_COLORS, PIECE_SCALE } from '../constants.js';
import { mat, mesh, shade } from '../materials.js';

function houseBody(w, h, roofH, depth, color) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(0, h + roofH); s.lineTo(-w / 2, h); s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 1 });
  geo.translate(0, 0, -depth / 2);
  return mesh(geo, mat(color));
}

function roof(w, h, roofH, depth, color, overhang = 0.02) {
  const g = new THREE.Group();
  const slope = Math.hypot(w / 2, roofH);
  const ang = Math.atan2(roofH, w / 2);
  [-1, 1].forEach(side => {
    const p = mesh(new THREE.BoxGeometry(slope + overhang, 0.022, depth + overhang * 2), mat(color));
    p.position.set(side * w / 4, h + roofH / 2 + 0.012, 0);
    p.rotation.z = -side * ang;
    g.add(p);
  });
  return g;
}

/** Poblado (casa pequeña). Base en y=0, ~0.27 de alto (con PIECE_SCALE). */
export function createSettlement(color = PLAYER_COLORS.rojo) {
  const g = new THREE.Group();
  const w = 0.14, h = 0.1, rh = 0.07, d = 0.17;
  g.add(houseBody(w, h, rh, d, color));
  g.add(roof(w, h, rh, d, shade(color, 0.62)));
  const door = mesh(new THREE.BoxGeometry(0.035, 0.055, 0.01), mat(0x3a2a20));
  door.position.set(0, 0.0275, d / 2 + 0.006);
  const win = mesh(new THREE.BoxGeometry(0.01, 0.03, 0.03), mat(0xffe3a0, { emissive: 0xffb84a, emissiveIntensity: 0.35 }));
  win.position.set(w / 2 + 0.006, 0.06, 0);
  const chimney = mesh(new THREE.BoxGeometry(0.025, 0.06, 0.025), mat(shade(color, 0.5)));
  chimney.position.set(-0.035, h + rh * 0.75, -0.04);
  g.add(door, win, chimney);
  g.scale.setScalar(PIECE_SCALE);
  g.name = 'settlement';
  g.userData = { kind: 'settlement', color };
  return g;
}

/** Ciudad (casa grande + torre). Base en y=0, ~0.57 de alto (con PIECE_SCALE). */
export function createCity(color = PLAYER_COLORS.rojo) {
  const g = new THREE.Group();
  const hall = new THREE.Group();
  const w = 0.17, h = 0.12, rh = 0.08, d = 0.2;
  hall.add(houseBody(w, h, rh, d, color), roof(w, h, rh, d, shade(color, 0.62)));
  hall.position.x = -0.05;
  g.add(hall);
  const tw = 0.11, th = 0.24;
  const tower = mesh(new RoundedBoxGeometry(tw, th, tw, 1, 0.006), mat(shade(color, 0.92)));
  tower.position.set(0.085, th / 2, -0.02);
  const cap = mesh(new THREE.ConeGeometry(tw * 0.78, 0.1, 4), mat(shade(color, 0.55)));
  cap.rotation.y = Math.PI / 4;
  cap.position.set(0.085, th + 0.05, -0.02);
  g.add(tower, cap);
  // almenas decorativas: franja
  const band = mesh(new THREE.BoxGeometry(tw + 0.012, 0.018, tw + 0.012), mat(shade(color, 0.7)));
  band.position.set(0.085, th - 0.02, -0.02);
  g.add(band);
  const glow = mat(0xffe3a0, { emissive: 0xffb84a, emissiveIntensity: 0.35 });
  [[0.085, 0.17, tw / 2 + 0.004 - 0.02], [0.085, 0.09, tw / 2 + 0.004 - 0.02]].forEach(([x, y, z]) => {
    const win = mesh(new THREE.BoxGeometry(0.028, 0.035, 0.01), glow);
    win.position.set(x, y, z);
    g.add(win);
  });
  const door = mesh(new THREE.BoxGeometry(0.04, 0.065, 0.01), mat(0x3a2a20));
  door.position.set(-0.05, 0.0325, d / 2 + 0.006);
  g.add(door);
  const flagPole = mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.08, 4), mat(0x3a2a20));
  flagPole.position.set(0.085, th + 0.13, -0.02);
  const flag = mesh(new THREE.BoxGeometry(0.05, 0.03, 0.004), mat(color));
  flag.position.set(0.11, th + 0.155, -0.02);
  g.add(flagPole, flag);
  g.scale.setScalar(PIECE_SCALE);
  g.name = 'city';
  g.userData = { kind: 'city', color };
  return g;
}

/**
 * Camino. Va a lo largo del eje X, centrado. Para colocarlo en una arista,
 * ponlo en el punto medio de las dos esquinas y gíralo con rotation.y = -atan2(dz, dx).
 */
export function createRoad(color = PLAYER_COLORS.rojo, length = 0.62) {
  const g = new THREE.Group();
  const beam = mesh(new RoundedBoxGeometry(length, 0.075, 0.11, 2, 0.018), mat(color));
  beam.position.y = 0.0375;
  g.add(beam);
  // líneas de tablones sobre el camino
  const n = 5;
  for (let i = 0; i < n; i++) {
    const p = mesh(new THREE.BoxGeometry(0.008, 0.004, 0.112), mat(shade(color, 0.6)), { cast: false });
    p.position.set((i - (n - 1) / 2) * (length / n), 0.076, 0);
    g.add(p);
  }
  g.name = 'road';
  g.userData = { kind: 'road', color };
  return g;
}
