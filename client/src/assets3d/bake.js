// Optimización: fusiona las mallas estáticas de un objeto por material.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mesh } from './materials.js';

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
