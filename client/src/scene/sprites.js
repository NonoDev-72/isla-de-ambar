// Etiquetas dibujadas sobre un canvas: estrella de recomendación y cartel de muelle.

import * as THREE from 'three';
import { PATHS } from '../ui/icons.js';
import { RES_COLOR } from './colors.js';

let starMat = null;

export function starMaterial() { // se comparte entre todas las marcas
  if (starMat) return starMat;
  const c = document.createElement('canvas'); c.width = c.height = 96;
  const x = c.getContext('2d');
  x.fillStyle = '#ffb32e'; x.beginPath(); x.arc(48, 48, 44, 0, 7); x.fill();
  x.fillStyle = '#2a1800'; x.translate(15, 13); x.scale(2.75, 2.75); x.fill(new Path2D(PATHS.star));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  starMat = new THREE.SpriteMaterial({ map: t, depthTest: false, toneMapped: false, fog: false });
  starMat.userData.shared = true;
  return starMat;
}

export function harborBadge(res) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#0e2732'; x.beginPath(); x.roundRect(8, 16, 240, 96, 48); x.fill();
  x.fillStyle = res ? RES_COLOR[res] : '#f4efe2';
  if (res) { x.save(); x.translate(26, 28); x.scale(3, 3); x.fill(new Path2D(PATHS[res]), 'evenodd'); x.restore(); }
  x.font = '700 62px "Bricolage Grotesque Variable", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(res ? '2:1' : '3:1', res ? 168 : 128, 67);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, toneMapped: false, fog: false }));
  s.scale.set(0.86, 0.43, 1);
  return s;
}
