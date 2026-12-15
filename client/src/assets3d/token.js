// Ficha con el número de producción.

import * as THREE from 'three';
import { PALETTE } from './constants.js';
import { mat, mesh } from './materials.js';

// ---------------------------------------------------------------- API: ficha numérica
const PIPS = { 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 8: 5, 9: 4, 10: 3, 11: 2, 12: 1 };

function tokenTexture(n) {
  if (typeof document === 'undefined') return null; // en Node no hay canvas
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#f3e6c8'; x.fillRect(0, 0, 256, 256);
  const hot = n === 6 || n === 8;
  x.fillStyle = hot ? '#a85a0c' : '#2b2420'; // 6 y 8, los más probables: en ámbar, el color propio del juego
  x.font = `700 ${n >= 10 ? 104 : 120}px Georgia, 'Times New Roman', serif`;
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(String(n), 128, 112);
  const pips = PIPS[n] ?? 0;
  for (let i = 0; i < pips; i++) {
    x.beginPath();
    x.arc(128 + (i - (pips - 1) / 2) * 22, 196, 7.5, 0, Math.PI * 2);
    x.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Ficha con el número de producción (2-12, sin 7). Base en y=0. */
export function createNumberToken(n) {
  const g = new THREE.Group();
  const rim = mesh(new THREE.CylinderGeometry(0.27, 0.28, 0.04, 28), mat(PALETTE.tokenRim));
  rim.position.y = 0.02;
  const tex = tokenTexture(n);
  const faceMat = tex
    ? new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 })
    : mat(PALETTE.token);
  const face = mesh(new THREE.CircleGeometry(0.24, 28), faceMat, { cast: false });
  face.rotation.x = -Math.PI / 2; // la parte superior del número apunta hacia -Z
  face.position.y = 0.041;
  g.add(rim, face);
  g.name = `token_${n}`;
  g.userData = { kind: 'token', value: n, pips: PIPS[n] };
  return g;
}
