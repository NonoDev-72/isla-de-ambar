// De quién es el turno y de quién se espera una jugada.

// ------------------------------------------------------------------ consultas
export const currentPlayer = s => s.phase === 'setup' ? s.setup.order[s.setup.i] : s.turn.p;

/** Jugadores de los que el juego espera algo ahora mismo. */
export function waitingFor(s) {
  if (s.phase === 'over') return [];
  if (s.phase === 'discard') return Object.keys(s.discards).map(Number);
  if (s.trade) {
    const open = s.players.map((_, i) => i).filter(i => i !== s.trade.from && s.trade.replies[i] === null);
    if (open.length) return open;
  }
  return [currentPlayer(s)];
}
