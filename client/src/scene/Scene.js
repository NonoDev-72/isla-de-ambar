// Escena 3D del tablero. No conoce las reglas: recibe la vista de la partida y la dibuja.
// Los módulos de esta carpeta añaden sus métodos a Scene (ver el final de este archivo).

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import * as A from '../assets3d/index.js';
import { GAP, SQ, SEA, calm } from './constants.js';

import { islandBoard } from './island-board.js';
import { seaChart } from './sea-chart.js';
import { pieceFactory } from './piece-factory.js';
import { diceTray } from './dice.js';
import { selection } from './selection.js';
import { pointer } from './pointer.js';
import { camera } from './camera.js';
import { tweens } from './tween.js';

export { COLORS, RES_COLOR } from './colors.js';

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

  vert(v) { const p = this.data.verts[v]; return new THREE.Vector3(p.x * SQ * GAP, A.TILE_TOP, p.z / 2 * GAP); }

  tile(t) { const { q, r } = this.data.tiles[t]; const p = A.axialToWorld(q, r); p.y = A.TILE_TOP; return p; }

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

Object.assign(Scene.prototype, islandBoard, seaChart, pieceFactory, diceTray, selection, pointer, camera, tweens);
