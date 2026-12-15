// Carta de «Mareas y Corsarios»: archipiélago, barcos y marea.

import * as THREE from 'three';
import * as A from '../assets3d/index.js';
import { amberVein, createPort, createMist, createBuoy, orderSign, createCorsair } from '../assets3d/index.js';
import { seeded } from '../../../shared/core/random.js';
import { COLORS, RES_COLOR } from './colors.js';
import { ease } from './constants.js';

export const seaChart = {
  /** Dibuja el archipiélago. Solo rehace las casillas que cambian, como las recién descubiertas. */
  syncSea(view, colorOf) {
    const id = view.hexes.map(h => h.kind[0]).join('') + view.ports.length;
    if (this.chart !== id) {
      for (const g of [this.board, this.pieces, this.marks]) this.empty(g);
      Object.assign(this, { chart: id, seed: null, span: 1.38, tokens: [], center: new THREE.Vector3(), cells: new Map(), signs: [] });
      this.placed.clear(); this.raider.visible = false;
      this.water = new THREE.Group(); this.board.add(this.water);
    }
    const fresh = this.cells.size > 0, rand = seeded(11);
    this.data = { tiles: view.hexes, harbors: [], verts: [], edges: [] };
    for (const h of view.hexes) {
      const look = h.kind === 'land' ? (h.fog ? 'fog' : h.terrain) : h.kind;
      if (this.cells.get(h.id)?.look === look) continue;
      const old = this.cells.get(h.id); if (old) { this.empty(old.o); old.o.removeFromParent(); }
      const make = h.kind === 'sea' ? A.createSeaTile({ seed: h.id + 1 }) : h.kind === 'port' ? createPort() : h.fog ? createMist(rand) : A.createTile(h.terrain, { seed: h.id + 3 });
      if (look === 'desert') make.add(amberVein(rand));
      const o = A.bakeStatic(make), p = A.axialToWorld(h.q, h.r);
      o.position.set(p.x, 0, p.z); (h.kind === 'sea' ? this.water : this.board).add(o); this.cells.set(h.id, { look, o });
      if (h.num) { const t = createBuoy(h.num); t.userData = { tile: h, anchor: this.tile(h.id) }; t.position.copy(t.userData.anchor); this.board.add(t); this.tokens.push(t); }
      if (old && fresh) this.tween(700, t => { o.position.y = (1 - ease(t)) * -0.5; });
    }
    if (!fresh) { this.resize(); this.reframe(); }
    view.ports.forEach((port, i) => {
      const k = JSON.stringify(port.order); if (this.signs[i]?.k === k) return;
      if (this.signs[i]) { this.empty(this.signs[i].o); this.signs[i].o.removeFromParent(); }
      const o = new THREE.Group(), s = orderSign(port.order, RES_COLOR), p = this.tile(port.at);
      s.position.set(p.x, 1.15, p.z); o.add(s); this.board.add(o); this.signs[i] = { k, o };
    });
    const level = [-0.07, 0, 0.06][view.tide], from = this.water.position.y;
    if (from !== level) this.tween(900, t => { this.water.position.y = from + (level - from) * ease(t); });

    const want = new Map();
    for (const [at, b] of Object.entries(view.buildings)) want.set(`b${at}`, { ...b, at: Number(at) });
    for (const x of view.ships) want.set(`s${x.id}`, { type: 'ship', p: x.p, at: x.at });
    view.corsairs.forEach((c, i) => want.set(`c${i}`, { type: 'corsair', p: -1, at: c.at }));
    for (const [k, o] of this.placed) if (want.get(k)?.type !== o.userData.type) { this.empty(o); this.pieces.remove(o); this.placed.delete(k); }
    for (const [k, w] of want) {
      const o = this.placed.get(k);
      if (o && o.userData.at === w.at) continue;
      if (o) { // travesía: gira la proa y navega
        const a = o.position.clone(), b = this.seaSpot(w.type, w.at), turn = -Math.atan2(b.z - a.z, b.x - a.x);
        o.userData.at = w.at; o.rotation.y = turn;
        this.tween(900, t => { o.position.lerpVectors(a, b, t * t * (3 - 2 * t)); o.rotation.z = Math.sin(t * Math.PI * 3) * 0.07; });
        continue;
      }
      const n = w.type === 'corsair' ? A.bakeStatic(createCorsair()) : this.makePiece(w.type, w.at, COLORS[colorOf(w.p)]);
      if (w.type === 'corsair') { n.scale.setScalar(1.15); n.position.copy(this.seaSpot('corsair', w.at)); n.rotation.y = 0.5; }
      Object.assign(n.userData, w); this.pieces.add(n); this.placed.set(k, n);
      if (fresh) { const y = n.position.y; this.tween(480, t => { n.position.y = y + (1 - ease(t)) * 1.4; }); }
    }
  },

  seaSpot(type, at) { const p = this.tile(at); if (type === 'ship' || type === 'corsair') p.y = A.SEA_TOP - 0.02; return p; },
};
