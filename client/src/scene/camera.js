// Encuadre de la cámara y tamaño del lienzo.

import * as THREE from 'three';
import { calm } from './constants.js';

export const camera = {
  /** 'menu': gira despacio alrededor de la isla. 'game': encuadre de juego. */
  setMode(mode) {
    this.mode = mode;
    this.controls.autoRotate = mode === 'menu' && !calm.matches;
    this.controls.enabled = mode === 'game';
    this.tray.visible = mode === 'game';
    this.resize(); this.reframe();
  },

  reframe() {
    const menu = this.mode === 'menu', tan = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    const d = Math.max(menu ? 14 : 17.4, (menu ? 6 : innerWidth > 760 ? 8.8 : 6.4) / (tan * Math.max(0.3, this.aspect))) * (menu ? 1 : this.span ?? 1);
    const dir = menu ? new THREE.Vector3(0.3, 0.55, 1) : new THREE.Vector3(0, 1.25, 1);
    this.scene.fog.near = d + 4; this.scene.fog.far = d + 30;
    this.controls.target.copy(this.center ?? new THREE.Vector3()).setY(0); if (!menu) this.controls.target.z += 0.5;
    this.camera.position.copy(dir.normalize().multiplyScalar(Math.min(d, 54))).add(this.controls.target);
  },

  resize() {
    const w = this.stage.clientWidth || 1, h = this.stage.clientHeight || 1, before = this.aspect;
    this.aspect = w / h;
    this.renderer.setSize(w, h); this.camera.aspect = this.aspect;
    // en el menú la isla se desplaza a la derecha para dejar sitio al panel
    if (this.mode === 'menu' && w > 900) this.camera.setViewOffset(w, h, -w * 0.17, 0, w, h);
    else if (this.mode === 'game') this.camera.setViewOffset(w, h, w > 760 ? 30 : 0, h * (this.aspect < 1 ? -0.035 : 0.075), w, h); // la mano tapa la parte baja
    else this.camera.clearViewOffset();
    // bandeja de dados: a un lado en apaisado, delante de la isla en vertical
    const c = this.center ?? { x: 0, z: 0 };
    if (this.aspect < 1) this.tray.position.set(c.x, 0, c.z + 5.6 * (this.span ?? 1) ** 1.3); else this.tray.position.set(c.x - 6.3 * (this.span ?? 1), 0, c.z + 3.6 * (this.span ?? 1));
    this.tray.scale.setScalar(this.span ?? 1);
    this.camera.updateProjectionMatrix();
    if (before && Math.abs(before - this.aspect) > 0.25) this.reframe();
  },
};
