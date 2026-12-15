// Boyas con número y carteles de encargo. Dibujan sobre un canvas.

import * as THREE from 'three';
import { mat } from '../materials.js';
import { PATHS } from '../../ui/icons.js';

const texture = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
/** Boya con el número del dado que activa la casilla. */
export function createBuoy(n) {
  const g = new THREE.Group(), rim = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.23, 0.07, 20), mat(0xe2912a)); rim.position.y = 0.035; rim.castShadow = true;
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
