// Utilidades que comparten los bots.

import { RES } from './resources.ts';
import type { Bag, Cost } from './types.ts';

export const best = <T>(list: Iterable<T>, f: (x: T) => number): T | null => {
  let top: T | null = null, max = -Infinity;
  for (const x of list) { const n = f(x); if (n > max) { max = n; top = x; } }
  return top;
};

export const missing = (hand: Bag, cost: Cost): number => RES.reduce((s, r) => s + Math.max(0, (cost[r] ?? 0) - hand[r]), 0);
