// assets.js — Set de assets 3D procedurales (estilo "diorama low-poly") para un juego
// de tablero hexagonal. Diseño original. Requiere Three.js (r187+).
//
// Uso:
//   import * as THREE from 'three';
//   import { createTile, createSettlement, ... } from './assets.js';
//   scene.add(createTile('forest', { seed: 3 }));
//
// Convenciones:
//   - Unidad: radio del hexágono (centro→vértice) = 1. Hexágono "pointy-top" (vértice hacia +Z).
//   - La cara superior de una casilla queda en y = TILE_TOP. Las piezas tienen su base en y = 0,
//     así que se colocan con position.y = TILE_TOP.
//   - Todo usa MeshStandardMaterial con flatShading, sin texturas externas (salvo las fichas
//     numéricas, que dibujan su número en un <canvas>).

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const HEX_RADIUS = 1;
export const TILE_HEIGHT = 0.22;
export const TILE_TOP = TILE_HEIGHT + 0.05;
export const SEA_TOP = 0.12;
const SQ3 = Math.sqrt(3);

// ---------------------------------------------------------------- paleta
export const PALETTE = {
  soil: 0x6b4f3a, soilDark: 0x4e3929,
  forest: 0x4f7a3a, pine: 0x2f5d3a, pine2: 0x3d7046, leaf: 0x6f9a3c, trunk: 0x6a4528,
  hills: 0xc9774a, clay: 0xb5532f, brick: 0xa8442a, kiln: 0x8c5a43,
  pasture: 0x8cc152, bush: 0x5f9a3a, wool: 0xf4f1ea, sheepFace: 0x2b2522, fence: 0x9a7650,
  fields: 0xe3b54a, wheat: 0xf0cc5c, wheatDark: 0xc99a2e, hay: 0xd9b04a,
  mountains: 0x8a8f96, rock: 0x6f747c, rockDark: 0x575b62, snow: 0xf3f6f8, ore: 0x5c8fd6,
  desert: 0xe8cf94, dune: 0xdcbf7f, cactus: 0x5d8f4e, bone: 0xece3cf,
  sea: 0x2f8fb8, seaDeep: 0x23708f, foam: 0xe6f4f8, wood: 0x8a6240, woodDark: 0x5e3f27,
  token: 0xf3e6c8, tokenRim: 0xb89563,
  robber: 0x2a2730, robberCloth: 0x3b3644, lantern: 0xffc35a,
};

export const PLAYER_COLORS = {
  rojo: 0xc8402f,
  azul: 0x2f6fd0,
  marfil: 0xeee3c8,
  violeta: 0x7b4bb3,
};

export const PIECE_SCALE = 1.35; // tamaño de poblados/ciudades respecto al hexágono

export const TERRAINS = ['forest', 'hills', 'pasture', 'fields', 'mountains', 'desert'];
export const TERRAIN_INFO = {
  forest:    { nombre: 'Bosque',  recurso: 'Madera' },
  hills:     { nombre: 'Barrizal', recurso: 'Arcilla' },
  pasture:   { nombre: 'Pradera', recurso: 'Lana' },
  fields:    { nombre: 'Trigal',  recurso: 'Grano' },
  mountains: { nombre: 'Cumbres', recurso: 'Mineral' },
  desert:    { nombre: 'Desierto', recurso: '—' },
  sea:       { nombre: 'Mar',     recurso: '—' },
};

// ---------------------------------------------------------------- utilidades
const matCache = new Map();
export function mat(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (!matCache.has(key)) {
    matCache.set(key, new THREE.MeshStandardMaterial({
      color, flatShading: true, roughness: 0.85, metalness: 0, ...opts,
    }));
  }
  return matCache.get(key);
}

function mesh(geo, material, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, material);
  m.castShadow = cast;
  m.receiveShadow = receive;
  return m;
}

export function rng(seed = 1) { // mulberry32, determinista
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function jitter(geo, amount, rand) { // deforma vértices para un look más orgánico
  const pos = geo.attributes.position;
  const seen = new Map();
  for (let i = 0; i < pos.count; i++) {
    const k = `${pos.getX(i).toFixed(3)},${pos.getY(i).toFixed(3)},${pos.getZ(i).toFixed(3)}`;
    if (!seen.has(k)) seen.set(k, [(rand() - 0.5) * amount, (rand() - 0.5) * amount, (rand() - 0.5) * amount]);
    const d = seen.get(k);
    pos.setXYZ(i, pos.getX(i) + d[0], pos.getY(i) + d[1], pos.getZ(i) + d[2]);
  }
  geo.computeVertexNormals();
  return geo;
}

export function insideHex(x, z, r = 1) {
  const ri = r * SQ3 / 2;
  const ax = Math.abs(x), az = Math.abs(z);
  return ax <= ri && ax * 0.5 + az * SQ3 / 2 <= ri;
}

// Reparte puntos dentro del hexágono, fuera del círculo central (reservado a la ficha numérica).
function scatter(rand, count, { minDist = 0.22, outer = 0.8, inner = 0.36, tries = 400 } = {}) {
  const pts = [];
  for (let t = 0; t < tries && pts.length < count; t++) {
    const x = (rand() * 2 - 1) * outer, z = (rand() * 2 - 1) * outer;
    if (!insideHex(x, z, outer)) continue;
    if (Math.hypot(x, z) < inner) continue;
    if (pts.some(p => Math.hypot(p.x - x, p.z - z) < minDist)) continue;
    pts.push({ x, z });
  }
  return pts;
}

// Coordenadas axiales (q, r) → mundo, para hexágonos pointy-top.
export function axialToWorld(q, r, size = HEX_RADIUS, gap = 0.02) {
  const s = size + gap;
  return new THREE.Vector3(s * SQ3 * (q + r / 2), 0, s * 1.5 * r);
}

// Vértices (esquinas) de un hexágono en mundo: donde van poblados y ciudades.
export function hexCorners(center, size = HEX_RADIUS) {
  return [...Array(6)].map((_, i) => {
    const a = Math.PI / 180 * (60 * i);
    return new THREE.Vector3(center.x + size * Math.sin(a), 0, center.z + size * Math.cos(a));
  });
}

// ---------------------------------------------------------------- base de casilla
function tileBase(topColor, rand) {
  const g = new THREE.Group();
  const base = mesh(new THREE.CylinderGeometry(HEX_RADIUS * 0.985, HEX_RADIUS * 0.94, TILE_HEIGHT, 6), mat(PALETTE.soil));
  base.position.y = TILE_HEIGHT / 2;
  g.add(base);
  // capa superior con un ligero bisel
  const top = mesh(new THREE.CylinderGeometry(HEX_RADIUS * 0.95, HEX_RADIUS * 0.985, 0.05, 6), mat(topColor));
  top.position.y = TILE_HEIGHT + 0.025;
  g.add(top);
  // vetas de estrato en el lateral
  const strata = mesh(new THREE.CylinderGeometry(HEX_RADIUS * 0.965, HEX_RADIUS * 0.955, 0.03, 6), mat(PALETTE.soilDark), { cast: false });
  strata.position.y = TILE_HEIGHT * 0.45;
  g.add(strata);
  return g;
}

// ---------------------------------------------------------------- decoraciones por terreno
function pineTree(rand, s = 1) {
  const g = new THREE.Group();
  const trunk = mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.12, 5), mat(PALETTE.trunk));
  trunk.position.y = 0.06;
  g.add(trunk);
  const col = rand() < 0.5 ? PALETTE.pine : PALETTE.pine2;
  [[0.15, 0.2, 0.13], [0.12, 0.17, 0.23], [0.08, 0.14, 0.32]].forEach(([r, h, y]) => {
    const c = mesh(jitter(new THREE.ConeGeometry(r, h, 6), 0.015, rand), mat(col));
    c.position.y = y;
    c.rotation.y = rand() * Math.PI;
    g.add(c);
  });
  g.scale.setScalar(s);
  return g;
}

function roundTree(rand, s = 1) {
  const g = new THREE.Group();
  const trunk = mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.14, 5), mat(PALETTE.trunk));
  trunk.position.y = 0.07;
  g.add(trunk);
  const crown = mesh(jitter(new THREE.IcosahedronGeometry(0.12, 0), 0.03, rand), mat(PALETTE.leaf));
  crown.position.y = 0.2;
  crown.scale.y = 1.15;
  g.add(crown);
  g.scale.setScalar(s);
  return g;
}

function rock(rand, r = 0.06, color = PALETTE.rock) {
  const m = mesh(jitter(new THREE.DodecahedronGeometry(r, 0), r * 0.35, rand), mat(color));
  m.scale.y = 0.6 + rand() * 0.3;
  m.rotation.set(rand(), rand() * 6, rand());
  m.position.y = r * 0.3;
  return m;
}

const DECOR = {
  forest(g, rand) {
    scatter(rand, 11, { minDist: 0.2 }).forEach((p, i) => {
      const t = i % 4 === 3 ? roundTree(rand, 0.9 + rand() * 0.3) : pineTree(rand, 0.85 + rand() * 0.45);
      t.position.set(p.x, 0, p.z);
      g.add(t);
    });
    // tocón cortado: pista visual de "madera"
    const stump = mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.05, 7), mat(PALETTE.trunk));
    stump.position.set(0.05, 0.025, -0.42);
    g.add(stump);
    const log = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 6), mat(PALETTE.trunk));
    log.rotation.z = Math.PI / 2; log.rotation.y = 0.5;
    log.position.set(-0.12, 0.03, -0.44);
    g.add(log);
  },

  hills(g, rand) {
    // lomas de barro
    scatter(rand, 4, { minDist: 0.4, inner: 0.4 }).forEach(p => {
      const m = mesh(jitter(new THREE.SphereGeometry(0.22, 7, 5, 0, Math.PI * 2, 0, Math.PI / 2), 0.03, rand), mat(PALETTE.clay));
      m.position.set(p.x, -0.01, p.z);
      m.scale.set(1, 0.55 + rand() * 0.3, 0.9);
      g.add(m);
    });
    // pilas de ladrillos
    const pile = (x, z, rot) => {
      const pg = new THREE.Group();
      for (let row = 0; row < 3; row++) for (let i = 0; i < 3 - row; i++) {
        const b = mesh(new THREE.BoxGeometry(0.07, 0.035, 0.035), mat(PALETTE.brick));
        b.position.set((i - (2 - row) / 2) * 0.075, 0.018 + row * 0.036, 0);
        pg.add(b);
      }
      pg.position.set(x, 0, z); pg.rotation.y = rot;
      g.add(pg);
    };
    pile(0.42, 0.15, 0.4);
    pile(-0.38, -0.3, -0.8);
    // horno de adobe
    const kiln = mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.12, 8), mat(PALETTE.kiln));
    kiln.position.set(-0.1, 0.06, 0.5);
    const dome = mesh(new THREE.SphereGeometry(0.07, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), mat(PALETTE.kiln));
    dome.position.set(-0.1, 0.12, 0.5);
    const mouth = mesh(new THREE.BoxGeometry(0.04, 0.05, 0.02), mat(0x2a1a12));
    mouth.position.set(-0.1, 0.04, 0.585);
    g.add(kiln, dome, mouth);
  },

  pasture(g, rand) {
    scatter(rand, 4, { minDist: 0.28 }).forEach(p => {
      const s = sheep(rand);
      s.position.set(p.x, 0, p.z);
      s.rotation.y = rand() * Math.PI * 2;
      g.add(s);
    });
    scatter(rand, 4, { minDist: 0.2, inner: 0.5 }).forEach(p => {
      const b = mesh(jitter(new THREE.IcosahedronGeometry(0.06, 0), 0.02, rand), mat(PALETTE.bush));
      b.position.set(p.x, 0.04, p.z);
      g.add(b);
    });
    // tramo de valla
    const fence = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const post = mesh(new THREE.BoxGeometry(0.02, 0.09, 0.02), mat(PALETTE.fence));
      post.position.set(i * 0.1, 0.045, 0);
      fence.add(post);
    }
    [0.035, 0.07].forEach(y => {
      const rail = mesh(new THREE.BoxGeometry(0.32, 0.015, 0.012), mat(PALETTE.fence));
      rail.position.set(0.15, y, 0);
      fence.add(rail);
    });
    fence.position.set(-0.2, 0, -0.62);
    g.add(fence);
  },

  fields(g, rand) {
    // surcos de trigo, recortados al hexágono
    const rows = 7, step = 0.13;
    for (let i = 0; i < rows; i++) {
      const z = (i - (rows - 1) / 2) * step;
      for (let x = -0.78; x <= 0.78; x += 0.075) {
        if (!insideHex(x, z, 0.82) || Math.hypot(x, z) < 0.36) continue;
        const h = 0.07 + rand() * 0.04;
        const stalk = mesh(new THREE.ConeGeometry(0.03, h, 4), mat(rand() < 0.25 ? PALETTE.wheatDark : PALETTE.wheat));
        stalk.position.set(x + (rand() - 0.5) * 0.02, h / 2, z + (rand() - 0.5) * 0.02);
        stalk.rotation.y = rand();
        g.add(stalk);
      }
    }
    // pacas de heno
    [[0.25, 0.08], [-0.28, -0.04]].forEach(([x, z]) => {
      const bale = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.09, 8), mat(PALETTE.hay));
      bale.rotation.z = Math.PI / 2; bale.rotation.y = rand() * 3;
      bale.position.set(x, 0.06, z);
      g.add(bale);
    });
  },

  mountains(g, rand) {
    const peaks = [[-0.3, -0.25, 0.32, 0.55], [0.35, -0.2, 0.28, 0.45], [0.02, 0.48, 0.26, 0.4], [-0.45, 0.25, 0.2, 0.3]];
    peaks.forEach(([x, z, r, h]) => {
      const peak = mesh(jitter(new THREE.ConeGeometry(r, h, 6, 2), 0.04, rand), mat(rand() < 0.5 ? PALETTE.rock : PALETTE.mountains));
      peak.position.set(x, h / 2 - 0.01, z);
      peak.rotation.y = rand() * Math.PI;
      g.add(peak);
      if (h > 0.4) {
        const cap = mesh(new THREE.ConeGeometry(r * 0.38, h * 0.36, 6), mat(PALETTE.snow));
        cap.position.set(x, h * 0.84, z);
        cap.rotation.y = peak.rotation.y;
        g.add(cap);
      }
    });
    // cristales de mineral
    [[0.42, 0.28], [0.3, 0.4], [-0.05, -0.55]].forEach(([x, z]) => {
      const c = mesh(new THREE.OctahedronGeometry(0.05, 0), mat(PALETTE.ore, { roughness: 0.35, metalness: 0.2, emissive: 0x1a3a6a, emissiveIntensity: 0.4 }));
      c.scale.y = 1.8;
      c.position.set(x, 0.07, z);
      c.rotation.z = (rand() - 0.5) * 0.6;
      g.add(c);
    });
    scatter(rand, 3, { inner: 0.4 }).forEach(p => { const r = rock(rand, 0.05, PALETTE.rockDark); r.position.x = p.x; r.position.z = p.z; g.add(r); });
  },

  desert(g, rand) {
    scatter(rand, 4, { minDist: 0.35, inner: 0.38 }).forEach(p => {
      const d = mesh(new THREE.SphereGeometry(0.2, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), mat(PALETTE.dune));
      d.scale.set(1.3, 0.28, 0.7);
      d.rotation.y = rand() * Math.PI;
      d.position.set(p.x, -0.005, p.z);
      g.add(d);
    });
    [[0.45, -0.2], [-0.4, 0.35]].forEach(([x, z]) => { const c = cactus(rand); c.position.set(x, 0, z); g.add(c); });
    for (let i = 0; i < 4; i++) {
      const p = scatter(rand, 1, { inner: 0.45 })[0];
      if (!p) continue;
      const r = rock(rand, 0.04, PALETTE.bone);
      r.position.x = p.x; r.position.z = p.z;
      g.add(r);
    }
  },
};

function sheep(rand) {
  const g = new THREE.Group();
  const body = mesh(jitter(new THREE.IcosahedronGeometry(0.07, 0), 0.02, rand), mat(PALETTE.wool));
  body.scale.set(1.25, 0.9, 0.95);
  body.position.y = 0.085;
  const head = mesh(new THREE.BoxGeometry(0.045, 0.045, 0.05), mat(PALETTE.sheepFace));
  head.position.set(0.09, 0.1, 0);
  g.add(body, head);
  [[0.04, 0.03], [0.04, -0.03], [-0.04, 0.03], [-0.04, -0.03]].forEach(([x, z]) => {
    const leg = mesh(new THREE.BoxGeometry(0.018, 0.05, 0.018), mat(PALETTE.sheepFace));
    leg.position.set(x, 0.025, z);
    g.add(leg);
  });
  return g;
}

function cactus(rand) {
  const g = new THREE.Group();
  const trunk = mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.22, 6), mat(PALETTE.cactus));
  trunk.position.y = 0.11;
  g.add(trunk);
  [[1, 0.1, 0.08], [-1, 0.13, 0.06]].forEach(([side, y, h]) => {
    const arm = mesh(new THREE.CylinderGeometry(0.022, 0.022, h, 6), mat(PALETTE.cactus));
    arm.position.set(side * 0.06, y + h / 2, 0);
    const elbow = mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.05, 6), mat(PALETTE.cactus));
    elbow.rotation.z = Math.PI / 2;
    elbow.position.set(side * 0.04, y, 0);
    g.add(arm, elbow);
  });
  g.rotation.y = rand() * Math.PI;
  return g;
}

// ---------------------------------------------------------------- API: casillas
/**
 * Crea una casilla de terreno.
 * @param {'forest'|'hills'|'pasture'|'fields'|'mountains'|'desert'} type
 * @param {{seed?: number}} [opts] semilla para variar la distribución de elementos
 */
export function createTile(type, { seed = 1 } = {}) {
  if (type === 'sea') return createSeaTile({ seed });
  if (!DECOR[type]) throw new Error(`Terreno desconocido: ${type}`);
  const rand = rng(seed * 97 + TERRAINS.indexOf(type) * 13 + 1);
  const g = tileBase(PALETTE[type], rand);
  const deco = new THREE.Group();
  deco.position.y = TILE_TOP;
  DECOR[type](deco, rand);
  g.add(deco);
  g.name = `tile_${type}`;
  g.userData = { kind: 'tile', terrain: type };
  return g;
}

export function createSeaTile({ seed = 1 } = {}) {
  const rand = rng(seed * 31 + 7);
  const g = new THREE.Group();
  const bed = mesh(new THREE.CylinderGeometry(HEX_RADIUS * 0.985, HEX_RADIUS * 0.94, SEA_TOP - 0.02, 6), mat(PALETTE.seaDeep), { cast: false });
  bed.position.y = (SEA_TOP - 0.02) / 2;
  const water = mesh(new THREE.CylinderGeometry(HEX_RADIUS * 0.985, HEX_RADIUS * 0.985, 0.03, 6),
    mat(PALETTE.sea, { roughness: 0.25, metalness: 0.05, transparent: true, opacity: 0.92 }), { cast: false });
  water.position.y = SEA_TOP - 0.015;
  g.add(bed, water);
  // crestas de espuma
  for (let i = 0; i < 4; i++) {
    const p = scatter(rand, 1, { inner: 0.1 })[0];
    if (!p) continue;
    const crest = mesh(new THREE.TorusGeometry(0.06 + rand() * 0.05, 0.008, 3, 10, Math.PI * 0.9), mat(PALETTE.foam), { cast: false });
    crest.rotation.x = -Math.PI / 2;
    crest.rotation.z = rand() * Math.PI * 2;
    crest.position.set(p.x, SEA_TOP + 0.002, p.z);
    g.add(crest);
  }
  g.name = 'tile_sea';
  g.userData = { kind: 'tile', terrain: 'sea' };
  return g;
}

/**
 * Casilla de mar con muelle comercial. `resource` colorea el banderín
 * (null = puerto genérico 3:1). `facing` = índice de lado (0-5) hacia el que mira el muelle.
 */
export function createHarbor(resource = null, { facing = 0, seed = 1 } = {}) {
  const g = createSeaTile({ seed });
  const dock = new THREE.Group();
  const deck = mesh(new THREE.BoxGeometry(0.22, 0.03, 0.62), mat(PALETTE.wood));
  deck.position.set(0, SEA_TOP + 0.05, 0.55);
  dock.add(deck);
  for (let i = 0; i < 6; i++) { // tablones marcados
    const plank = mesh(new THREE.BoxGeometry(0.23, 0.006, 0.012), mat(PALETTE.woodDark), { cast: false });
    plank.position.set(0, SEA_TOP + 0.068, 0.3 + i * 0.1);
    dock.add(plank);
  }
  [[-0.1, 0.28], [0.1, 0.28], [-0.1, 0.8], [0.1, 0.8]].forEach(([x, z]) => {
    const pile = mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.14, 6), mat(PALETTE.woodDark));
    pile.position.set(x, SEA_TOP + 0.02, z);
    dock.add(pile);
  });
  const mast = mesh(new THREE.CylinderGeometry(0.01, 0.012, 0.3, 6), mat(PALETTE.woodDark));
  mast.position.set(0.07, SEA_TOP + 0.21, 0.32);
  const flagColor = resource ? (PALETTE[{ forest: 'pine', hills: 'brick', pasture: 'wool', fields: 'wheat', mountains: 'ore' }[resource]] ?? 0xffffff) : 0xf2efe6;
  const flag = mesh(new THREE.BoxGeometry(0.004, 0.08, 0.12), mat(flagColor), { cast: false });
  flag.position.set(0.07, SEA_TOP + 0.31, 0.26);
  dock.add(mast, flag);
  // barril de mercancías
  const barrel = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.07, 8), mat(PALETTE.wood));
  barrel.position.set(-0.05, SEA_TOP + 0.1, 0.6);
  dock.add(barrel);
  dock.rotation.y = Math.PI / 6 + facing * Math.PI / 3; // lado 0 = arista entre los vértices 0 y 1
  g.add(dock);
  g.name = `harbor_${resource ?? 'generic'}`;
  g.userData = { kind: 'harbor', resource, ratio: resource ? '2:1' : '3:1' };
  return g;
}

// ---------------------------------------------------------------- API: ficha numérica
const PIPS = { 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 8: 5, 9: 4, 10: 3, 11: 2, 12: 1 };
function tokenTexture(n) {
  if (typeof document === 'undefined') return null; // en Node no hay canvas
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#f3e6c8'; x.fillRect(0, 0, 256, 256);
  const hot = n === 6 || n === 8;
  x.fillStyle = hot ? '#b8321f' : '#2b2420';
  x.font = `700 ${n >= 10 ? 104 : 120}px Georgia, 'Times New Roman', serif`;
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(String(n), 128, 112);
  const pips = PIPS[n] ?? 0;
  for (let i = 0; i < pips; i++) {
    x.beginPath();
    x.arc(128 + (i - (pips - 1) / 2) * 22, 196, 7.5, 0, Math.PI * 2);
    x.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Ficha con el número de producción (2-12, sin 7). Base en y=0. */
export function createNumberToken(n) {
  const g = new THREE.Group();
  const rim = mesh(new THREE.CylinderGeometry(0.27, 0.28, 0.04, 28), mat(PALETTE.tokenRim));
  rim.position.y = 0.02;
  const tex = tokenTexture(n);
  const faceMat = tex
    ? new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 })
    : mat(PALETTE.token);
  const face = mesh(new THREE.CircleGeometry(0.24, 28), faceMat, { cast: false });
  face.rotation.x = -Math.PI / 2; // la parte superior del número apunta hacia -Z
  face.position.y = 0.041;
  g.add(rim, face);
  g.name = `token_${n}`;
  g.userData = { kind: 'token', value: n, pips: PIPS[n] };
  return g;
}

// ---------------------------------------------------------------- API: piezas de jugador
function shade(color, k) { return new THREE.Color(color).multiplyScalar(k).getHex(); }

function houseBody(w, h, roofH, depth, color) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(0, h + roofH); s.lineTo(-w / 2, h); s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 1 });
  geo.translate(0, 0, -depth / 2);
  return mesh(geo, mat(color));
}

function roof(w, h, roofH, depth, color, overhang = 0.02) {
  const g = new THREE.Group();
  const slope = Math.hypot(w / 2, roofH);
  const ang = Math.atan2(roofH, w / 2);
  [-1, 1].forEach(side => {
    const p = mesh(new THREE.BoxGeometry(slope + overhang, 0.022, depth + overhang * 2), mat(color));
    p.position.set(side * w / 4, h + roofH / 2 + 0.012, 0);
    p.rotation.z = -side * ang;
    g.add(p);
  });
  return g;
}

/** Poblado (casa pequeña). Base en y=0, ~0.27 de alto (con PIECE_SCALE). */
export function createSettlement(color = PLAYER_COLORS.rojo) {
  const g = new THREE.Group();
  const w = 0.14, h = 0.1, rh = 0.07, d = 0.17;
  g.add(houseBody(w, h, rh, d, color));
  g.add(roof(w, h, rh, d, shade(color, 0.62)));
  const door = mesh(new THREE.BoxGeometry(0.035, 0.055, 0.01), mat(0x3a2a20));
  door.position.set(0, 0.0275, d / 2 + 0.006);
  const win = mesh(new THREE.BoxGeometry(0.01, 0.03, 0.03), mat(0xffe3a0, { emissive: 0xffb84a, emissiveIntensity: 0.35 }));
  win.position.set(w / 2 + 0.006, 0.06, 0);
  const chimney = mesh(new THREE.BoxGeometry(0.025, 0.06, 0.025), mat(shade(color, 0.5)));
  chimney.position.set(-0.035, h + rh * 0.75, -0.04);
  g.add(door, win, chimney);
  g.scale.setScalar(PIECE_SCALE);
  g.name = 'settlement';
  g.userData = { kind: 'settlement', color };
  return g;
}

/** Ciudad (casa grande + torre). Base en y=0, ~0.57 de alto (con PIECE_SCALE). */
export function createCity(color = PLAYER_COLORS.rojo) {
  const g = new THREE.Group();
  const hall = new THREE.Group();
  const w = 0.17, h = 0.12, rh = 0.08, d = 0.2;
  hall.add(houseBody(w, h, rh, d, color), roof(w, h, rh, d, shade(color, 0.62)));
  hall.position.x = -0.05;
  g.add(hall);
  const tw = 0.11, th = 0.24;
  const tower = mesh(new RoundedBoxGeometry(tw, th, tw, 1, 0.006), mat(shade(color, 0.92)));
  tower.position.set(0.085, th / 2, -0.02);
  const cap = mesh(new THREE.ConeGeometry(tw * 0.78, 0.1, 4), mat(shade(color, 0.55)));
  cap.rotation.y = Math.PI / 4;
  cap.position.set(0.085, th + 0.05, -0.02);
  g.add(tower, cap);
  // almenas decorativas: franja
  const band = mesh(new THREE.BoxGeometry(tw + 0.012, 0.018, tw + 0.012), mat(shade(color, 0.7)));
  band.position.set(0.085, th - 0.02, -0.02);
  g.add(band);
  const glow = mat(0xffe3a0, { emissive: 0xffb84a, emissiveIntensity: 0.35 });
  [[0.085, 0.17, tw / 2 + 0.004 - 0.02], [0.085, 0.09, tw / 2 + 0.004 - 0.02]].forEach(([x, y, z]) => {
    const win = mesh(new THREE.BoxGeometry(0.028, 0.035, 0.01), glow);
    win.position.set(x, y, z);
    g.add(win);
  });
  const door = mesh(new THREE.BoxGeometry(0.04, 0.065, 0.01), mat(0x3a2a20));
  door.position.set(-0.05, 0.0325, d / 2 + 0.006);
  g.add(door);
  const flagPole = mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.08, 4), mat(0x3a2a20));
  flagPole.position.set(0.085, th + 0.13, -0.02);
  const flag = mesh(new THREE.BoxGeometry(0.05, 0.03, 0.004), mat(color));
  flag.position.set(0.11, th + 0.155, -0.02);
  g.add(flagPole, flag);
  g.scale.setScalar(PIECE_SCALE);
  g.name = 'city';
  g.userData = { kind: 'city', color };
  return g;
}

/**
 * Camino. Va a lo largo del eje X, centrado. Para colocarlo en una arista,
 * ponlo en el punto medio de las dos esquinas y gíralo con rotation.y = -atan2(dz, dx).
 */
export function createRoad(color = PLAYER_COLORS.rojo, length = 0.62) {
  const g = new THREE.Group();
  const beam = mesh(new RoundedBoxGeometry(length, 0.075, 0.11, 2, 0.018), mat(color));
  beam.position.y = 0.0375;
  g.add(beam);
  // líneas de tablones sobre el camino
  const n = 5;
  for (let i = 0; i < n; i++) {
    const p = mesh(new THREE.BoxGeometry(0.008, 0.004, 0.112), mat(shade(color, 0.6)), { cast: false });
    p.position.set((i - (n - 1) / 2) * (length / n), 0.076, 0);
    g.add(p);
  }
  g.name = 'road';
  g.userData = { kind: 'road', color };
  return g;
}

// ---------------------------------------------------------------- API: ladrón (diseño original: "el Encapuchado")
export function createRobber() {
  const g = new THREE.Group();
  // capa con silueta torneada
  const pts = [[0, 0], [0.12, 0], [0.125, 0.02], [0.1, 0.12], [0.075, 0.24], [0.08, 0.3], [0.06, 0.36], [0, 0.4]]
    .map(([x, y]) => new THREE.Vector2(x, y));
  const cloak = mesh(new THREE.LatheGeometry(pts, 9), mat(PALETTE.robberCloth));
  g.add(cloak);
  // capucha
  const hood = mesh(new THREE.SphereGeometry(0.075, 9, 6, 0, Math.PI * 2, 0, Math.PI * 0.62), mat(PALETTE.robber));
  hood.position.y = 0.36;
  hood.scale.set(1, 1.15, 1.05);
  const face = mesh(new THREE.CircleGeometry(0.045, 10), mat(0x0b0a0e));
  face.position.set(0, 0.35, 0.068);
  face.rotation.x = -0.1;
  // ojos brillantes
  const eyeMat = mat(0xffd27a, { emissive: 0xffaa33, emissiveIntensity: 1.2 });
  [-0.017, 0.017].forEach(x => {
    const e = mesh(new THREE.SphereGeometry(0.007, 6, 4), eyeMat, { cast: false });
    e.position.set(x, 0.355, 0.072);
    g.add(e);
  });
  // cinturón y saco al hombro
  const belt = mesh(new THREE.TorusGeometry(0.083, 0.008, 4, 12), mat(0x7a5a2e));
  belt.rotation.x = Math.PI / 2; belt.position.y = 0.2;
  const sack = mesh(new THREE.IcosahedronGeometry(0.055, 1), mat(0xa88a5a));
  sack.scale.set(1, 1.2, 0.9);
  sack.position.set(-0.08, 0.3, -0.06);
  // farol
  const lanternGroup = new THREE.Group();
  const cage = mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.045, 6), mat(0x3a3430, { metalness: 0.4, roughness: 0.5 }));
  const flame = mesh(new THREE.OctahedronGeometry(0.016), mat(PALETTE.lantern, { emissive: PALETTE.lantern, emissiveIntensity: 2 }), { cast: false });
  const topCap = mesh(new THREE.ConeGeometry(0.026, 0.02, 6), mat(0x3a3430));
  topCap.position.y = 0.032;
  lanternGroup.add(cage, flame, topCap);
  lanternGroup.position.set(0.11, 0.16, 0.04);
  const light = new THREE.PointLight(PALETTE.lantern, 0.5, 0.8, 2);
  light.position.copy(lanternGroup.position);
  g.add(hood, face, belt, sack, lanternGroup, light);
  g.name = 'robber';
  g.userData = { kind: 'robber' };
  return g;
}

// ---------------------------------------------------------------- API: dados
// Caras: +Y=1, -Y=6, +X=2, -X=5, +Z=3, -Z=4 (opuestas suman 7)
const PIP_LAYOUT = {
  1: [[0, 0]],
  2: [[-1, -1], [1, 1]],
  3: [[-1, -1], [0, 0], [1, 1]],
  4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
  6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
};
const FACES = { // valor → [normal, eje u, eje v]
  1: [[0, 1, 0], [1, 0, 0], [0, 0, 1]],
  6: [[0, -1, 0], [1, 0, 0], [0, 0, 1]],
  2: [[1, 0, 0], [0, 0, 1], [0, 1, 0]],
  5: [[-1, 0, 0], [0, 0, 1], [0, 1, 0]],
  3: [[0, 0, 1], [1, 0, 0], [0, 1, 0]],
  4: [[0, 0, -1], [1, 0, 0], [0, 1, 0]],
};

/** Dado de lado 0.3. Centro en y = size/2. */
export function createDie({ color = 0xf1e7d0, pipColor = 0x8c2a1c, size = 0.3 } = {}) {
  const g = new THREE.Group();
  const body = mesh(new RoundedBoxGeometry(size, size, size, 3, size * 0.14), mat(color, { roughness: 0.45, flatShading: false }));
  g.add(body);
  const pipGeo = new THREE.SphereGeometry(size * 0.075, 10, 6);
  const half = size / 2, sp = size * 0.26;
  for (const [val, [n, u, v]] of Object.entries(FACES)) {
    for (const [a, b] of PIP_LAYOUT[val]) {
      const pip = mesh(pipGeo, mat(pipColor, { roughness: 0.6, flatShading: false }), { cast: false });
      pip.position.set(
        n[0] * (half - size * 0.012) + u[0] * a * sp + v[0] * b * sp,
        n[1] * (half - size * 0.012) + u[1] * a * sp + v[1] * b * sp,
        n[2] * (half - size * 0.012) + u[2] * a * sp + v[2] * b * sp,
      );
      pip.scale.set(1 - Math.abs(n[0]) * 0.65, 1 - Math.abs(n[1]) * 0.65, 1 - Math.abs(n[2]) * 0.65);
      g.add(pip);
    }
  }
  const wrapper = new THREE.Group();
  g.position.y = size / 2;
  wrapper.add(g);
  wrapper.name = 'die';
  wrapper.userData = { kind: 'die', body: g };
  return wrapper;
}

/** Rotación (Euler) que deja `value` mirando hacia arriba. Aplícala a die.userData.body. */
export function dieRotationFor(value) {
  const r = {
    1: [0, 0, 0], 6: [Math.PI, 0, 0],
    2: [0, 0, Math.PI / 2], 5: [0, 0, -Math.PI / 2],
    3: [-Math.PI / 2, 0, 0], 4: [Math.PI / 2, 0, 0],
  }[value];
  return new THREE.Euler(...r);
}

// ---------------------------------------------------------------- optimización
/**
 * Fusiona todas las mallas estáticas de un objeto que comparten material en una sola malla
 * por material. Reduce las draw calls de ~100 a ~10 por casilla. Devuelve un Group nuevo
 * con el mismo transform; luces y mallas multimaterial se conservan tal cual.
 */
export function bakeStatic(root) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const buckets = new Map();
  const out = new THREE.Group();
  out.name = root.name; out.userData = { ...root.userData };
  out.position.copy(root.position); out.quaternion.copy(root.quaternion); out.scale.copy(root.scale);
  root.traverse(o => {
    if (o === root) return;
    const local = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
    if (o.isMesh && !Array.isArray(o.material)) {
      let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
      if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      if (o.material.flatShading) g.computeVertexNormals(); // normales planas también en el GLB
      g.clearGroups();
      g.applyMatrix4(local);
      const key = o.material.uuid + (o.castShadow ? 'c' : '');
      if (!buckets.has(key)) buckets.set(key, { material: o.material, cast: o.castShadow, geos: [] });
      buckets.get(key).geos.push(g);
    } else if (o.isMesh || o.isLight) {
      const c = o.clone(false);
      local.decompose(c.position, c.quaternion, c.scale);
      out.add(c);
    }
  });
  for (const { material, cast, geos } of buckets.values()) {
    out.add(mesh(mergeGeometries(geos, false), material, { cast }));
  }
  return out;
}

// ---------------------------------------------------------------- tablero de ejemplo
/** Disposición estándar de 19 casillas (3-4-5-4-3) en coordenadas axiales. */
export function standardLayout() {
  const cells = [];
  for (let q = -2; q <= 2; q++) for (let r = -2; r <= 2; r++) {
    if (Math.abs(q + r) <= 2) cells.push({ q, r });
  }
  return cells;
}
export function seaRing() {
  const cells = [];
  for (let q = -3; q <= 3; q++) for (let r = -3; r <= 3; r++) {
    const d = Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r));
    if (d === 3) cells.push({ q, r });
  }
  return cells;
}
