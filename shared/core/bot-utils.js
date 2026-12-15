// Utilidades que comparten los bots.

import { RES } from './resources.js';

export const best = (list, f) => {
  let top = null, max = -Infinity;
  for (const x of list) { const n = f(x); if (n > max) { max = n; top = x; } }
  return top;
};

export const missing = (hand, cost) => RES.reduce((s, r) => s + Math.max(0, (cost[r] ?? 0) - hand[r]), 0);
