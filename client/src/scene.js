// Escena 3D del tablero. No conoce las reglas: recibe la vista de la partida y la dibuja.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import * as A from './assets3d/assets.js';
import { createLighthouse, createShrine, amberVein } from './pieces.js';
import { SEA_MAKE, createBuoy, createCorsair, createMist, createPort, orderSign } from './sea-pieces.js';
import { getBoard, seeded } from '../../shared/board.js';
import { PATHS } from './dom.js';

export const COLORS = Object.values(A.PLAYER_COLORS);
export const RES_COLOR = { wood: '#4f9455', clay: '#cf6840', wool: '#ece7da', grain: '#eec24a', ore: '#8fa6c0', amber: '#ff9d1f' };
const RES_TILE = { wood: 'forest', clay: 'hills', wool: 'pasture', grain: 'fields', ore: 'mountains' };
const GAP = 1.02, SQ = Math.sqrt(3) / 2, SEA = 0x23708f;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const ease = t => 1 - (1 - t) ** 3;

export class Scene {
  constructor(stage) {
    this.stage = stage;
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true });
    r.setPixelRatio(Math.min(devicePixelRatio, 2));
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.08;
    stage.append(r.domElement);

    const s = this.scene = new THREE.Scene();
    s.background = new THREE.Color(0x1d5f7c); s.fog = new THREE.Fog(0x1d5f7c, 18, 42);
    this.camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    const c = this.controls = new OrbitControls(this.camera, r.domElement);
    Object.assign(c, { enableDamping: true, maxPolarAngle: Math.PI * 0.44, minDistance: 4, maxDistance: 60, autoRotateSpeed: 0.5, screenSpacePanning: false });

    s.add(new THREE.HemisphereLight(0xfff1d6, 0x2b4a5a, 1.15));
    const sun = new THREE.DirectionalLight(0xffe2b0, 2.5);
    sun.position.set(7, 11, 4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 30 });
    sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.02;
    s.add(sun);
    const ocean = new THREE.Mesh(new THREE.CircleGeometry(70, 48), new THREE.MeshStandardMaterial({ color: SEA, roughness: 0.6 }));
    ocean.rotation.x = -Math.PI / 2; ocean.position.y = 0.04; ocean.receiveShadow = true;
    s.add(ocean);

    this.board = new THREE.Group(); this.pieces = new THREE.Group(); this.marks = new THREE.Group();
    s.add(this.board, this.pieces, this.marks);
    this.placed = new Map(); this.tokens = []; this.tweens = new Set();
    this.raider = A.createRobber(); this.raider.scale.setScalar(1.7); this.raiderAt = undefined;
    s.add(this.raider);
    this.makeDice();
    this.bindPointer();
    new ResizeObserver(() => this.resize()).observe(stage);
    this.resize();
    r.setAnimationLoop(now => this.frame(now));
  }

  // ---------------------------------------------------------------- geometría
  vert(v) { const p = this.data.verts[v]; return new THREE.Vector3(p.x * SQ * GAP, A.TILE_TOP, p.z / 2 * GAP); }
  tile(t) { const { q, r } = this.data.tiles[t]; const p = A.axialToWorld(q, r); p.y = A.TILE_TOP; return p; }
  raiderSpot(t) {
    if (t === null) return new THREE.Vector3(0.42, A.SEA_TOP - 0.02, 0.42);
    return this.tile(t).add(new THREE.Vector3(0.36, 0, -0.16));
  }

  // ---------------------------------------------------------------- tablero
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
  }
  empty(group) {
    group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material?.map && !o.material.userData.shared) { o.material.map.dispose(); o.material.dispose(); } });
    group.clear();
  }

  // ---------------------------------------------------------------- carta de «Mareas y Corsarios»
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
  }
  seaSpot(type, at) { const p = this.tile(at); if (type === 'ship' || type === 'corsair') p.y = A.SEA_TOP - 0.02; return p; }

  makePiece(type, at, color) {
    if (this.chart) {
      const o = A.bakeStatic(SEA_MAKE[type](color));
      o.position.copy(this.seaSpot(type, at)); o.scale.setScalar(type === 'ship' ? 1.25 : 1.35); o.rotation.y = type === 'ship' ? 0.5 : 0.25;
      return o;
    }
    const make = { road: c => A.createRoad(c, 0.66), settlement: A.createSettlement, city: A.createCity, lighthouse: createLighthouse }[type];
    const o = A.bakeStatic(make(color));
    if (type === 'road') {
      const e = this.data.edges[at], a = this.vert(e.a), b = this.vert(e.b);
      o.position.copy(a).lerp(b, 0.5); o.scale.set(1, 1.5, 1.35); o.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
    } else { o.position.copy(this.vert(at)); o.scale.multiplyScalar(1.38); o.rotation.y = 0.35; }
    return o;
  }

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
  }

  /** Salto de las fichas que producen. */
  pulse(num) {
    for (const k of this.tokens) if (k.userData.tile.num === num && !k.userData.blocked)
      this.tween(900, t => { k.position.y = A.TILE_TOP + Math.sin(t * Math.PI) * 0.4; });
  }

  // ---------------------------------------------------------------- dados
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
  }
  setDice(v) { this.dice.forEach((d, i) => d.userData.body.rotation.copy(A.dieRotationFor(v[i]))); }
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
  }

  // ---------------------------------------------------------------- selección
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
  }
  clearChoice() { this.setHover(null); this.empty(this.marks); this.onPick = null; this.kind = null; this.stage.style.cursor = ''; }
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
  }
  focus(id) { this.setHover(this.marks.children.find(g => g.userData.id === id) ?? null); }
  /** Recorrido con teclado por los sitios marcados. */
  step(d) {
    const l = this.marks.children; if (!l.length) return;
    const i = l.indexOf(this.hover);
    this.setHover(l[i < 0 ? (d > 0 ? 0 : l.length - 1) : (i + d + l.length) % l.length]);
  }
  confirm() { if (this.hover) this.onPick?.(this.hover.userData.id); }

  /** Punto del mundo → píxeles de la ventana. */
  project(pos) {
    const v = pos.clone().project(this.camera), r = this.stage.getBoundingClientRect();
    return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height };
  }
  spot(info) {
    if (info.type === 'mark') return this.marks.children.find(g => g.userData.id === info.id)?.position ?? null;
    if (info.type === 'harbor') { const o = this.data.harbors[info.id], p = A.axialToWorld(o.q, o.r); p.y = 0.6; return p; }
    if (info.type === 'lagoon') return new THREE.Vector3(0, 0.5, 0);
    return this.tile(info.id);
  }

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
  }

  // ---------------------------------------------------------------- cámara y bucle
  /** 'menu': gira despacio alrededor de la isla. 'game': encuadre de juego. */
  setMode(mode) {
    this.mode = mode;
    this.controls.autoRotate = mode === 'menu' && !calm.matches;
    this.controls.enabled = mode === 'game';
    this.tray.visible = mode === 'game';
    this.resize(); this.reframe();
  }
  reframe() {
    const menu = this.mode === 'menu', tan = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    const d = Math.max(menu ? 14 : 17.4, (menu ? 6 : innerWidth > 760 ? 8.8 : 6.4) / (tan * Math.max(0.3, this.aspect))) * (menu ? 1 : this.span ?? 1);
    const dir = menu ? new THREE.Vector3(0.3, 0.55, 1) : new THREE.Vector3(0, 1.25, 1);
    this.scene.fog.near = d + 4; this.scene.fog.far = d + 30;
    this.controls.target.copy(this.center ?? new THREE.Vector3()).setY(0); if (!menu) this.controls.target.z += 0.5;
    this.camera.position.copy(dir.normalize().multiplyScalar(Math.min(d, 54))).add(this.controls.target);
  }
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
  }
  tween(ms, fn) {
    return new Promise(done => {
      // con la pestaña oculta no hay fotogramas: se salta la animación para no atascar la partida
      if (calm.matches || document.hidden) { fn(1); done(); return; }
      const tw = { start: performance.now(), ms, fn, done };
      this.tweens.add(tw);
      setTimeout(() => this.endTween(tw), ms + 400);
    });
  }
  endTween(tw) { if (this.tweens.delete(tw)) { tw.fn(1); tw.done(); } }
  frame(now) {
    for (const tw of this.tweens) {
      const t = Math.min(1, Math.max(0, (now - tw.start) / tw.ms));
      if (t >= 1) this.endTween(tw); else tw.fn(t);
    }
    const yaw = Math.atan2(this.camera.position.x - this.controls.target.x, this.camera.position.z - this.controls.target.z);
    for (const k of this.tokens) { // los números siempre miran a cámara
      k.rotation.y = yaw;
      const a = k.userData.anchor; if (a) { k.position.x = a.x + Math.sin(yaw) * 0.6; k.position.z = a.z + Math.cos(yaw) * 0.6; } // delante de la construcción
    } 
    const beat = calm.matches ? 1 : 1 + Math.sin(now / 260) * 0.1;
    for (const g of this.marks.children) g.userData.shape.scale.setScalar(g === this.hover ? 1.35 : beat);
    this.controls.update();
    this.onFrame?.();
    this.renderer.render(this.scene, this.camera);
  }
}

let starMat = null;
function starMaterial() { // se comparte entre todas las marcas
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
function harborBadge(res) {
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
