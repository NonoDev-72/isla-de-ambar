// Sitios elegibles sobre el tablero: marcas, sombra de la pieza y recorrido con teclado.

import * as THREE from 'three';
import { starMaterial } from './sprites.js';

export const selection = {
  /**
   * Marca sitios elegibles. kind: 'vert' | 'edge' | 'tile'.
   * ghost: { type, color } enseña la pieza antes de colocarla. stars: ids recomendados.
   */
  choose(kind, ids, onPick, { ghost = null, stars = [] } = {}) {
    const keep = this.hover && this.kind === kind && ids.includes(this.hover.userData.id) ? this.hover.userData.id : null;
    this.clearChoice();
    Object.assign(this, { onPick, kind, ghostOf: ghost });
    const paint = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthTest: kind === 'tile', toneMapped: false });
    const plain = paint(0xffffff, 0.8), best = paint(0xffb32e, 1), hitMat = new THREE.MeshBasicMaterial({ visible: false });
    for (const id of ids) {
      const g = new THREE.Group(), star = stars.includes(id), glow = star || !stars.length ? best : plain;
      let shape, hit;
      if (kind === 'vert') {
        shape = new THREE.Mesh(new THREE.TorusGeometry(star ? 0.2 : 0.15, star ? 0.05 : 0.035, 8, 24), glow); shape.rotation.x = Math.PI / 2;
        hit = new THREE.Mesh(new THREE.SphereGeometry(0.34, 8, 6), hitMat); g.position.copy(this.vert(id));
      } else if (kind === 'edge') {
        const e = this.data.edges[id], a = this.vert(e.a), b = this.vert(e.b);
        shape = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.05, 0.15), glow);
        hit = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.3, 0.42), hitMat);
        g.position.copy(a).lerp(b, 0.5); g.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
      } else {
        shape = new THREE.Mesh(new THREE.RingGeometry(0.8, 0.93, 6, 1, Math.PI / 6), glow); shape.rotation.x = -Math.PI / 2;
        hit = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 0.3, 6), hitMat); g.position.copy(this.tile(id));
      }
      g.position.y += 0.06; shape.renderOrder = 5;
      hit.userData.id = id; g.userData = { id, shape }; g.add(shape, hit);
      if (star && kind !== 'edge') {
        const s = new THREE.Sprite(starMaterial()); s.scale.setScalar(0.4); s.position.y = 0.48; s.renderOrder = 6; g.add(s);
      }
      this.marks.add(g);
    }
    if (keep !== null) this.focus(keep);
  },

  clearChoice() { this.setHover(null); this.empty(this.marks); this.onPick = null; this.kind = null; this.stage.style.cursor = ''; },

  setHover(g) {
    if (this.hover === g) return;
    this.hover = g;
    if (this.ghost) { this.empty(this.ghost); this.scene.remove(this.ghost); this.ghost = null; }
    if (g && this.ghostOf) {
      this.ghost = this.makePiece(this.ghostOf.type, g.userData.id, this.ghostOf.color);
      this.ghost.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.75; o.castShadow = false; } });
      this.scene.add(this.ghost);
    }
    this.onHover?.(g ? { type: 'mark', id: g.userData.id } : null);
  },

  focus(id) { this.setHover(this.marks.children.find(g => g.userData.id === id) ?? null); },

  /** Recorrido con teclado por los sitios marcados. */
  step(d) {
    const l = this.marks.children; if (!l.length) return;
    const i = l.indexOf(this.hover);
    this.setHover(l[i < 0 ? (d > 0 ? 0 : l.length - 1) : (i + d + l.length) % l.length]);
  },

  confirm() { if (this.hover) this.onPick?.(this.hover.userData.id); },
};
