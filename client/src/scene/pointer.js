// Del puntero a lo que hay debajo, y de un punto del mundo a la pantalla.

import * as THREE from 'three';
import * as A from '../assets3d/index.js';

export const pointer = {
  /** Punto del mundo → píxeles de la ventana. */
  project(pos) {
    const v = pos.clone().project(this.camera), r = this.stage.getBoundingClientRect();
    return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height };
  },

  spot(info) {
    if (info.type === 'mark') return this.marks.children.find(g => g.userData.id === info.id)?.position ?? null;
    if (info.type === 'harbor') { const o = this.data.harbors[info.id], p = A.axialToWorld(o.q, o.r); p.y = 0.6; return p; }
    if (info.type === 'lagoon') return new THREE.Vector3(0, 0.5, 0);
    return this.tile(info.id);
  },

  bindPointer() {
    const el = this.renderer.domElement, ray = new THREE.Raycaster(), p = new THREE.Vector2(), floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), -A.TILE_TOP), hit = new THREE.Vector3();
    const aim = e => {
      const r = el.getBoundingClientRect();
      p.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
      ray.setFromCamera(p, this.camera);
    };
    const mark = () => ray.intersectObjects(this.marks.children, true).find(h => h.object.userData.id !== undefined)?.object.parent ?? null;
    const place = () => { // casilla, muelle o laguna bajo el puntero
      if (!this.data || !ray.ray.intersectPlane(floor, hit)) return null;
      const near = c => { const w = A.axialToWorld(c.q, c.r); return Math.hypot(w.x - hit.x, w.z - hit.z) < 0.88; };
      const t = this.data.tiles.find(near); if (t) return { type: 'tile', id: t.id };
      const h = this.data.harbors.findIndex(near); if (h >= 0) return { type: 'harbor', id: h };
      return near({ q: 0, r: 0 }) ? { type: 'lagoon' } : null;
    };
    let down = null;
    el.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
    el.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { this.setHover(null); this.onHover?.(null); } });
    el.addEventListener('pointermove', e => {
      if (this.mode !== 'game' || e.buttons || e.pointerType !== 'mouse') return;
      aim(e);
      const g = mark();
      this.setHover(g); this.stage.style.cursor = g ? 'pointer' : '';
      if (!g) this.onHover?.(place());
    });
    el.addEventListener('pointerup', e => {
      if (this.mode === 'game' && down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 8) {
        aim(e);
        const g = mark();
        // en pantalla táctil el primer toque enseña y el segundo confirma
        if (g && (e.pointerType === 'mouse' || g === this.hover)) this.onPick?.(g.userData.id);
        else if (g) this.setHover(g);
        else { const i = place(); this.setHover(null); this.onHover?.(i); this.onTap?.(i); }
      }
      down = null;
    });
  },
};
