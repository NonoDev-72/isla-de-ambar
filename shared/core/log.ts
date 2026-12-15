// Crónica de la partida: la interfaz la lee para animar y narrar lo ocurrido.

import type { GameState } from './types.ts';

export function say(s: GameState, t: string, data: Record<string, unknown> = {}): void {
  s.log.push({ id: ++s.seq, t, ...data });
  if (s.log.length > 80) s.log.shift();
}
