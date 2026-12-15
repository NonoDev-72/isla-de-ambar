// Despachador de acciones: validaciones comunes, copia del estado y comprobación de victoria.

import { must } from './errors.ts';
import { currentPlayer } from './turn.ts';
import { say } from './log.ts';
import type { Action, GameState, Rand } from './types.ts';

/** Una función por tipo de acción: modifican la copia del estado que reciben. */
export type ActionTable<S extends GameState> = Record<string, (s: S, p: number, a: Action, rand: Rand) => void>;

export function inMain(s: GameState): void { must(s.phase === 'main', 'Ahora no puedes hacer eso.'); }

/**
 * @param actions  { tipo: (estado, jugador, acción, rand) => void }
 * @param offTurn  tipos que se pueden hacer fuera del turno propio
 * @param score    (estado, jugador) => puntos
 * @param prepare  adapta la acción recibida antes de ejecutarla
 */
export function makeApplyAction<S extends GameState>({ actions, offTurn, score, prepare = a => a }: {
  actions: ActionTable<S>; offTurn: string[]; score: (s: S, p: number) => number; prepare?: (a: Action) => Action;
}) {
  return function applyAction(state: S, p: number, action: Action, rand: Rand = Math.random): S {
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
