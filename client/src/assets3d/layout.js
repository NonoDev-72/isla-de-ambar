// Coordenadas: del hexágono (q, r) al mundo, y utilidades de colocación.

import * as THREE from 'three';
import { HEX_RADIUS, SQ3 } from './constants.js';

export function insideHex(x, z, r = 1) {
  const ri = r * SQ3 / 2;
  const ax = Math.abs(x), az = Math.abs(z);
  return ax <= ri && ax * 0.5 + az * SQ3 / 2 <= ri;
}

// Reparte puntos dentro del hexágono, fuera del círculo central (reservado a la ficha numérica).
export function scatter(rand, count, { minDist = 0.22, outer = 0.8, inner = 0.36, tries = 400 } = {}) {
  const pts = [];
  for (let t = 0; t < tries && pts.length < count; t++) {
    const x = (rand() * 2 - 1) * outer, z = (rand() * 2 - 1) * outer;
    if (!insideHex(x, z, outer)) continue;
    if (Math.hypot(x, z) < inner) continue;
    if (pts.some(p => Math.hypot(p.x - x, p.z - z) < minDist)) continue;
    pts.push({ x, z });
  }
  return pts;
}

// Coordenadas axiales (q, r) → mundo, para hexágonos pointy-top.
export function axialToWorld(q, r, size = HEX_RADIUS, gap = 0.02) {
  const s = size + gap;
  return new THREE.Vector3(s * SQ3 * (q + r / 2), 0, s * 1.5 * r);
}

// Vértices (esquinas) de un hexágono en mundo: donde van poblados y ciudades.
export function hexCorners(center, size = HEX_RADIUS) {
  return [...Array(6)].map((_, i) => {
    const a = Math.PI / 180 * (60 * i);
    return new THREE.Vector3(center.x + size * Math.sin(a), 0, center.z + size * Math.cos(a));
  });
}

// ---------------------------------------------------------------- tablero de ejemplo
/** Disposición estándar de 19 casillas (3-4-5-4-3) en coordenadas axiales. */
export function standardLayout() {
  const cells = [];
  for (let q = -2; q <= 2; q++) for (let r = -2; r <= 2; r++) {
    if (Math.abs(q + r) <= 2) cells.push({ q, r });
  }
  return cells;
}

export function seaRing() {
  const cells = [];
  for (let q = -3; q <= 3; q++) for (let r = -3; r <= 3; r++) {
    const d = Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r));
    if (d === 3) cells.push({ q, r });
  }
  return cells;
}
