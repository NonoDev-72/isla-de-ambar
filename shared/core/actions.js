// Despachador de acciones: validaciones comunes, copia del estado y comprobación de victoria.

import { must } from './errors.js';
import { currentPlayer } from './turn.js';
import { say } from './log.js';

export const inMain = s => must(s.phase === 'main', 'Ahora no puedes hacer eso.');

/**
 * @param actions  { tipo: (estado, jugador, acción, rand) => void }
 * @param offTurn  tipos que se pueden hacer fuera del turno propio
 * @param score    (estado, jugador) => puntos
 * @param prepare  adapta la acción recibida antes de ejecutarla
 */
export function makeApplyAction({ actions, offTurn, score, prepare = a => a }) {
  return function applyAction(state, p, action, rand = Math.random) {
    must(action && typeof action === 'object' && Object.hasOwn(actions, action.type), 'Acción desconocida.');
    must(state.phase !== 'over', 'La partida ha terminado.');
    must(Number.isInteger(p) && state.players[p], 'Jugador desconocido.');
    const kind = action.type;
    if (!offTurn.includes(kind)) must(currentPlayer(state) === p, 'No es tu turno.');
    if (state.trade) must(kind === 'reply' || kind === 'closeTrade', 'Cierra antes la oferta de comercio.');
    const s = structuredClone(state);
    actions[kind](s, p, prepare(action), rand);
    const me = currentPlayer(s);
    if (s.phase !== 'setup' && score(s, me) >= s.target) {
      s.phase = 'over'; s.winner = me; s.trade = null;
      say(s, 'win', { p: me });
    }
    return s;
  };
}
