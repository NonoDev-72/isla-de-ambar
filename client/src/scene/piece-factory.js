// Crea la pieza 3D que corresponde a cada construcción.

import * as A from '../assets3d/index.js';
import { SEA_MAKE, createLighthouse } from '../assets3d/index.js';

export const pieceFactory = {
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
  },
};
