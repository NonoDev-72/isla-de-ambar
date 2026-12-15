// Bandeja y dados.

import * as THREE from 'three';
import * as A from '../assets3d/index.js';
import { ease } from './constants.js';

export const diceTray = {
  makeDice() {
    const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.85, 0.14, 10), A.mat(A.PALETTE.wood));
    tray.position.y = 0.1; tray.castShadow = tray.receiveShadow = true;
    const felt = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 0.02, 10), A.mat(0x1d4a4a));
    felt.position.y = 0.175; felt.receiveShadow = true;
    this.dice = [[0xf1e7d0, 0x8c2a1c], [0xf0a52c, 0x3b2410]].map(([color, pipColor], i) => {
      const d = A.createDie({ color, pipColor, size: 0.42 });
      d.position.set(i ? 0.34 : -0.34, 0.185, 0);
      return d;
    });
    this.tray = new THREE.Group(); this.tray.add(tray, felt, ...this.dice); this.tray.visible = false;
    this.scene.add(this.tray);
  },

  setDice(v) { this.dice.forEach((d, i) => d.userData.body.rotation.copy(A.dieRotationFor(v[i]))); },

  rollDice(v) {
    const from = this.dice.map(d => d.userData.body.quaternion.clone()), y0 = 0.185;
    const to = v.map(n => new THREE.Quaternion().setFromEuler(A.dieRotationFor(n)));
    const axis = v.map(() => new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize());
    const spin = new THREE.Quaternion();
    return this.tween(1050, t => this.dice.forEach((d, i) => {
      const e = ease(t);
      spin.setFromAxisAngle(axis[i], (1 - e) * 16);
      d.userData.body.quaternion.copy(from[i]).slerp(to[i], e).premultiply(spin);
      d.position.y = y0 + Math.abs(Math.sin(t * Math.PI * (2.5 + i * 0.5))) * 0.9 * (1 - t);
    }));
  },
};
