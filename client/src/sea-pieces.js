// Piezas 3D originales de «Mareas y Corsarios». Base en y = 0, pensadas para el centro de una casilla.
import * as THREE from 'three';
import * as A from './assets3d/assets.js';
import { PATHS } from './dom.js';

const WOOD = 0x9a6a3f, DARK = 0x5e3f27, STONE = 0x9aa0a6, CREAM = 0xf4efe2, GLOW = { emissive: 0xffa02e, emissiveIntensity: 1.5 };
const shade = (c, k) => new THREE.Color(c).multiplyScalar(k).getHex();
function kit() {
  const g = new THREE.Group();
  const add = (geo, color, x = 0, y = 0, z = 0, rot, opts) => {
    const m = new THREE.Mesh(geo, A.mat(color, opts)); m.position.set(x, y, z); if (rot) m.rotation.set(...rot);
    m.castShadow = m.receiveShadow = true; g.add(m); return m;
  };
  return { g, add, box: (w, h, d, c, x, y, z, rot) => add(new THREE.BoxGeometry(w, h, d), c, x, y, z, rot), cyl: (a, b, h, n, c, x, y, z, rot, o) => add(new THREE.CylinderGeometry(a, b, h, n), c, x, y, z, rot, o) };
}
const flag = (k, color, x, y, z) => { k.cyl(0.008, 0.008, 0.2, 5, DARK, x, y + 0.1, z); k.box(0.12, 0.07, 0.008, color, x + 0.065, y + 0.16, z); };

/** Cabaña redonda de pescadores sobre plataforma de tablones. */
function refuge(c) {
  const k = kit();
  k.cyl(0.3, 0.3, 0.04, 8, WOOD, 0, 0.05, 0);
  for (let i = 0; i < 4; i++) k.cyl(0.02, 0.02, 0.1, 5, DARK, Math.sin(i * 1.57 + 0.8) * 0.25, 0.02, Math.cos(i * 1.57 + 0.8) * 0.25);
  k.cyl(0.16, 0.18, 0.16, 8, CREAM, -0.03, 0.15, 0);
  k.add(new THREE.ConeGeometry(0.26, 0.22, 8), c, -0.03, 0.34, 0); k.cyl(0.03, 0.03, 0.05, 6, shade(c, 0.6), -0.03, 0.45, 0);
  k.box(0.07, 0.11, 0.02, DARK, -0.03, 0.125, 0.175); k.cyl(0.04, 0.04, 0.08, 7, WOOD, 0.22, 0.11, 0.06);
  return k.g;
}
/** Granero alargado con molino de velas. */
function farm(c) {
  const k = kit();
  k.box(0.3, 0.16, 0.2, CREAM, -0.14, 0.08, 0.04);
  k.add(new THREE.CylinderGeometry(0.13, 0.13, 0.32, 3), c, -0.14, 0.2, 0.04, [0, 0, Math.PI / 2]).scale.set(1, 1, 0.95);
  k.box(0.09, 0.11, 0.01, DARK, -0.14, 0.055, 0.146);
  k.cyl(0.07, 0.12, 0.36, 8, STONE, 0.19, 0.18, -0.06); k.add(new THREE.ConeGeometry(0.1, 0.12, 8), c, 0.19, 0.42, -0.06);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; k.box(0.05, 0.22, 0.012, CREAM, 0.19 - Math.sin(a) * 0.13, 0.36 + Math.cos(a) * 0.13, 0.06, [0, 0, a]); }
  return k.g;
}
/** Muelle de mercado con toldos a rayas. */
function market(c) {
  const k = kit();
  k.cyl(0.33, 0.33, 0.03, 6, 0xcbb389, 0, 0.015, 0);
  [[-0.16, -0.08, 0], [0.15, -0.1, 0.3], [0, 0.16, -0.1]].forEach(([x, z, r], i) => {
    k.box(0.2, 0.07, 0.12, WOOD, x, 0.06, z, [0, r, 0]);
    for (let s = 0; s < 4; s++) k.box(0.055, 0.014, 0.19, s % 2 ? CREAM : c, x + (s - 1.5) * 0.055 * Math.cos(r), 0.23, z - (s - 1.5) * 0.055 * Math.sin(r), [0.35, r, 0]);
    [-0.09, 0.09].forEach(d => k.cyl(0.008, 0.008, 0.2, 5, DARK, x + d, 0.12, z));
    k.add(new THREE.IcosahedronGeometry(0.032, 0), [0xe8a13a, 0x6fae4a, 0xc95a48][i], x, 0.115, z + 0.02);
  });
  flag(k, c, 0, 0.1, -0.2);
  return k.g;
}
/** Grada con el costillar de un barco y una grúa. */
function shipyard(c) {
  const k = kit();
  k.box(0.56, 0.03, 0.3, WOOD, 0, 0.02, 0.02);
  k.box(0.46, 0.03, 0.04, DARK, 0, 0.07, 0.02);
  for (let i = -2; i <= 2; i++) { const w = 0.1 - Math.abs(i) * 0.02; const r = k.add(new THREE.TorusGeometry(w, 0.012, 5, 10, Math.PI), i % 2 ? WOOD : c, i * 0.09, 0.17, 0.02, [Math.PI, Math.PI / 2, 0]); r.scale.y = 1.05; }
  k.box(0.03, 0.42, 0.03, DARK, -0.2, 0.22, -0.17); k.box(0.34, 0.03, 0.03, c, -0.06, 0.42, -0.17); k.cyl(0.005, 0.005, 0.16, 4, 0x2a2a2a, 0.08, 0.34, -0.17); k.box(0.1, 0.04, 0.05, WOOD, 0.08, 0.25, -0.17);
  return k.g;
}
/** Torre de vigilancia con brasero. */
function watch(c) {
  const k = kit();
  k.cyl(0.14, 0.2, 0.34, 6, STONE, 0, 0.17, 0); k.cyl(0.19, 0.15, 0.06, 6, shade(STONE, 0.8), 0, 0.37, 0);
  for (let i = 0; i < 6; i++) k.box(0.06, 0.06, 0.04, c, Math.sin(i * 1.047) * 0.16, 0.43, Math.cos(i * 1.047) * 0.16, [0, i * 1.047, 0]);
  k.cyl(0.07, 0.04, 0.05, 7, 0x3a3430, 0, 0.43, 0); k.add(new THREE.OctahedronGeometry(0.06), 0xffc35a, 0, 0.5, 0, null, GLOW).scale.y = 1.5;
  k.box(0.07, 0.11, 0.02, DARK, 0, 0.055, 0.185); flag(k, c, 0.17, 0.38, 0);
  return k.g;
}
function hull(k, color, trim, s = 1) {
  const sh = new THREE.Shape(); sh.moveTo(-0.3 * s, -0.11 * s); sh.lineTo(0.12 * s, -0.12 * s); sh.quadraticCurveTo(0.3 * s, -0.07 * s, 0.4 * s, 0); sh.quadraticCurveTo(0.3 * s, 0.07 * s, 0.12 * s, 0.12 * s); sh.lineTo(-0.3 * s, 0.11 * s); sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.12 * s, bevelEnabled: false }); geo.rotateX(-Math.PI / 2); k.add(geo, color, 0, 0, 0);
  const rim = new THREE.ExtrudeGeometry(sh, { depth: 0.025, bevelEnabled: false }); rim.rotateX(-Math.PI / 2); rim.scale(1.06, 1, 1.1); k.add(rim, trim, 0, 0.11 * s, 0);
  k.box(0.14 * s, 0.07 * s, 0.17 * s, color, -0.21 * s, 0.17 * s, 0);
}
/** Balandra del jugador: una vela mayor y un foque con su color. La proa mira a +X. */
function ship(c) {
  const k = kit(); hull(k, 0x9c6b42, c, 1.05);
  k.cyl(0.014, 0.018, 0.62, 6, DARK, 0.02, 0.42, 0);
  const sail = (pts, color) => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))); k.add(new THREE.ExtrudeGeometry(s, { depth: 0.014, bevelEnabled: false }), color); };
  sail([[0, 0.22], [-0.3, 0.24], [0, 0.7]], c); sail([[0.04, 0.2], [0.36, 0.17], [0.04, 0.6]], CREAM);
  return k.g;
}
/** Galeota corsaria: casco oscuro, velas cuadras granates y farol verde. */
export function createCorsair() {
  const k = kit(); hull(k, 0x2b2730, 0x8e2f3a, 1.3);
  [[-0.12, 0.62], [0.16, 0.54]].forEach(([x, h]) => {
    k.cyl(0.014, 0.02, h, 6, 0x1c191f, x, 0.13 + h / 2, 0);
    k.box(0.02, 0.2, 0.36, 0x7d2530, x + 0.02, 0.36, 0); k.box(0.02, 0.15, 0.27, 0x94323d, x + 0.02, 0.36 + 0.2, 0);
  });
  k.add(new THREE.OctahedronGeometry(0.035), 0x8dffb0, -0.36, 0.33, 0, null, { emissive: 0x3dff86, emissiveIntensity: 1.6 });
  [-1, 1].forEach(s => [-0.1, 0.08].forEach(x => k.cyl(0.018, 0.022, 0.08, 6, 0x15131a, x, 0.11, s * 0.16, [Math.PI / 2, 0, 0])));
  return k.g;
}
export function createPort() {
  const k = kit();
  k.cyl(0.62, 0.8, 0.22, 9, 0xd8c08a, 0, 0.13, 0); k.cyl(0.5, 0.55, 0.05, 9, 0xbfa36c, 0, 0.25, 0);
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; k.box(0.16, 0.035, 0.5, WOOD, Math.sin(a) * 0.66, 0.23, Math.cos(a) * 0.66, [0, a, 0]); }
  k.box(0.34, 0.2, 0.22, CREAM, -0.08, 0.37, -0.1); k.add(new THREE.CylinderGeometry(0.15, 0.15, 0.38, 3), 0x2f7f86, -0.08, 0.52, -0.1, [0, 0, Math.PI / 2]);
  k.cyl(0.07, 0.09, 0.34, 8, CREAM, 0.24, 0.44, -0.08); k.add(new THREE.ConeGeometry(0.1, 0.12, 8), 0x2f7f86, 0.24, 0.67, -0.08);
  [[0.1, 0.2], [0.23, 0.2], [0.16, 0.29]].forEach(([x, z]) => k.box(0.1, 0.1, 0.1, WOOD, x, 0.32, z, [0, x * 3, 0]));
  return k.g;
}
/** Isla sin descubrir: un banco de niebla. */
export function createMist(rand) {
  const k = kit(); k.cyl(0.95, 0.95, 0.1, 6, 0x54707c, 0, 0.1, 0);
  for (let i = 0; i < 7; i++) { const a = i * 1.05, d = i ? 0.5 : 0; const m = k.add(new THREE.IcosahedronGeometry(0.3 + rand() * 0.12, 1), i % 2 ? 0xd3e0e4 : 0xe7eff1, Math.sin(a) * d, 0.26 + rand() * 0.12, Math.cos(a) * d); m.scale.y = 0.55; }
  return k.g;
}
export const SEA_MAKE = { refuge, farm, market, shipyard, watch, ship };

const texture = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
/** Boya con el número del dado que activa la casilla. */
export function createBuoy(n) {
  const g = new THREE.Group(), rim = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.23, 0.07, 20), A.mat(0xe2912a)); rim.position.y = 0.035; rim.castShadow = true;
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.175, 24), new THREE.MeshStandardMaterial({ roughness: 0.8, map: texture(128, 128, x => {
    x.fillStyle = '#fff8e6'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#17323d'; x.font = '800 92px "Bricolage Grotesque Variable", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(n), 64, 70);
  }) }));
  face.rotation.x = -Math.PI / 2; face.position.y = 0.072; g.add(rim, face); return g;
}
/** Cartel con lo que pide un puerto. */
export function orderSign(order, colors) {
  const items = Object.entries(order), w = items.length * 104 + 24;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ toneMapped: false, fog: false, map: texture(w, 96, x => {
    x.fillStyle = '#fff8e6'; x.beginPath(); x.roundRect(4, 4, w - 8, 88, 22); x.fill();
    items.forEach(([r, n], i) => {
      x.fillStyle = colors[r]; x.beginPath(); x.roundRect(14 + i * 104, 14, 96, 68, 14); x.fill(); x.fillStyle = '#14262e';
      x.save(); x.translate(18 + i * 104, 24); x.scale(2, 2); x.fill(new Path2D(PATHS[r]), 'evenodd'); x.restore();
      x.font = '800 48px "Bricolage Grotesque Variable", sans-serif'; x.textBaseline = 'middle'; x.fillText(String(n), 72 + i * 104, 51);
    });
  }) }));
  s.scale.set(w / 96 * 0.5, 0.5, 1); return s;
}
