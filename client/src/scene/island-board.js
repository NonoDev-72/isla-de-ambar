// Tablero de Isla de Ámbar: la isla, sus piezas y el Encapuchado.

import * as THREE from 'three';
import * as A from '../assets3d/index.js';
import { createShrine, amberVein } from '../assets3d/index.js';
import { seeded } from '../../../shared/core/random.ts';
import { getBoard } from '../../../shared/modes/island/board.ts';
import { COLORS, RES_TILE } from './colors.js';
import { ease } from './constants.js';
import { harborBadge } from './sprites.js';

export const islandBoard = {
  raiderSpot(t) {
    if (t === null) return new THREE.Vector3(0.42, A.SEA_TOP - 0.02, 0.42);
    return this.tile(t).add(new THREE.Vector3(0.36, 0, -0.16));
  },

  setBoard(seed, classic = false) {
    if (this.seed === seed && this.classic === classic) return;
    this.chart = null; this.span = 1; this.raider.visible = true;
    this.seed = seed; this.classic = classic; this.data = getBoard(seed);
    for (const g of [this.board, this.pieces, this.marks]) this.empty(g);
    this.placed.clear(); this.tokens = []; this.raiderAt = undefined;
    const at = this.data.verts.map(v => this.vert(v.id)), mid = k => (Math.min(...at.map(p => p[k])) + Math.max(...at.map(p => p[k]))) / 2;
    this.center = new THREE.Vector3(mid('x'), 0, mid('z')); // cada isla tiene otra forma: se encuadra por su centro
    const rand = seeded(seed + 1), put = (obj, q, r) => { const p = A.axialToWorld(q, r); obj.position.set(p.x, 0, p.z); this.board.add(obj); return obj; };
    put(A.bakeStatic(createShrine()), 0, 0);
    for (const t of this.data.tiles) {
      const g = A.createTile(t.terrain, { seed: seed % 9973 + t.id });
      if (t.terrain === 'desert' && !classic) g.add(amberVein(rand));
      put(A.bakeStatic(g), t.q, t.r).rotation.y = Math.floor(rand() * 6) * Math.PI / 3;
      if (t.terrain === 'desert' && classic) continue; // en la clásica el desierto no produce
      const token = A.createNumberToken(t.num);
      token.position.copy(this.tile(t.id)); token.scale.setScalar(1.15);
      token.userData.tile = t;
      this.board.add(token); this.tokens.push(token);
    }
    this.data.sea.forEach((c, i) => put(A.bakeStatic(A.createSeaTile({ seed: i + 1 })), c.q, c.r));
    this.data.harbors.forEach((o, i) => {
      put(A.bakeStatic(A.createHarbor(RES_TILE[o.res] ?? null, { facing: o.facing, seed: i + 40 })), o.q, o.r);
      const p = A.axialToWorld(o.q, o.r), b = harborBadge(o.res);
      b.position.set(p.x, 0.62, p.z); this.board.add(b);
      for (const v of o.verts) { // pasarela hasta los dos vértices del muelle
        const to = this.vert(v), from = p.clone().lerp(to, 0.45), plank = new THREE.Mesh(new THREE.BoxGeometry(from.distanceTo(to) * 0.95, 0.025, 0.07), A.mat(A.PALETTE.wood));
        plank.position.set((from.x + to.x) / 2, 0.19, (from.z + to.z) / 2);
        plank.rotation.y = -Math.atan2(to.z - from.z, to.x - from.x); plank.castShadow = true;
        this.board.add(plank);
      }
    });
    if (this.mode) { this.resize(); this.reframe(); }
  },

  empty(group) {
    group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material?.map && !o.material.userData.shared) { o.material.map.dispose(); o.material.dispose(); } });
    group.clear();
  },

  /** Ajusta las piezas a la vista: solo toca lo que ha cambiado. */
  sync(view, colorOf) {
    this.setBoard(view.seed, view.mode === 'classic');
    const want = new Map();
    for (const [v, b] of Object.entries(view.buildings)) want.set(`v${v}`, { ...b, at: Number(v) });
    for (const [e, p] of Object.entries(view.roads)) want.set(`e${e}`, { type: 'road', p, at: Number(e) });
    for (const [k, o] of this.placed) if (want.get(k)?.type !== o.userData.type || want.get(k)?.p !== o.userData.p) { this.empty(o); this.pieces.remove(o); this.placed.delete(k); }
    const fresh = this.placed.size > 0 || want.size < 3;
    for (const [k, w] of want) {
      if (this.placed.has(k)) continue;
      const o = this.makePiece(w.type, w.at, COLORS[colorOf(w.p)]);
      Object.assign(o.userData, { type: w.type, p: w.p });
      this.pieces.add(o); this.placed.set(k, o);
      if (fresh) { const y = o.position.y; this.tween(480, t => { o.position.y = y + (1 - ease(t)) * 1.6 + Math.sin(t * Math.PI) * 0.05; }); }
    }
    if (this.raiderAt !== view.raider) {
      const to = this.raiderSpot(view.raider), from = this.raider.position.clone(), first = this.raiderAt === undefined;
      this.raiderAt = view.raider;
      if (first) this.raider.position.copy(to);
      else this.tween(800, t => { this.raider.position.lerpVectors(from, to, ease(t)); this.raider.position.y += Math.sin(t * Math.PI) * 1.3; });
      for (const k of this.tokens) k.userData.blocked = k.userData.tile.id === view.raider;
    }
  },

  /** Salto de las fichas que producen. */
  pulse(num) {
    for (const k of this.tokens) if (k.userData.tile.num === num && !k.userData.blocked)
      this.tween(900, t => { k.position.y = A.TILE_TOP + Math.sin(t * Math.PI) * 0.4; });
  },
};
