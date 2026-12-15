// De quién es el turno y de quién se espera una jugada.

// ------------------------------------------------------------------ consultas
import type { TurnRead } from './types.ts';

export const currentPlayer = (s: TurnRead): number => s.phase === 'setup' ? s.setup.order[s.setup.i] : s.turn.p;

/** Jugadores de los que el juego espera algo ahora mismo. */
export function waitingFor(s: TurnRead): number[] {
  if (s.phase === 'over') return [];
  const trade = s.trade;
  if (trade) {
    const open = s.players.map((_, i) => i).filter(i => i !== trade.from && trade.replies[i] === null);
    if (open.length) return open;
  }
  return [currentPlayer(s)];
}
