// «Dame una pista»: el bot propone una jugada y la guía la explica.
import { RES, RES_NAME } from '../../../shared/core/resources.ts';
import type { Action } from '../../../shared/core/types.ts';
import type { Game } from './controller.ts';

const low = (r: keyof typeof RES_NAME) => RES_NAME[r].toLowerCase();
const LABELS: Record<string, string> = { endTurn: 'Terminar turno', place: 'Colocar aquí', sail: 'Navegar aquí' };

export function askHint(game: Game) {
  const m = game.variant, a = m.bot(game.view)!, { mode, spot } = m.hint(game, a);
  if (mode) game.mode = mode;
  game.hint = { text: describe(game, a), run: () => game.do(a), label: LABELS[a.type] ?? 'Hacerlo' };
  game.render();
  if (spot !== undefined && spot !== null) game.scene.focus(spot);
}

/** Frase que explica una jugada. La modalidad responde a la suya; el resto es común. */
export function describe(game: Game, a: Action): string {
  const own = game.variant.describe(game, a);
  if (own) return own;
  if (a.type === 'offer') return `Propón a la mesa 1 de ${low(RES.find(r => a.give[r])!)} por 1 de ${low(RES.find(r => a.want[r])!)}.`;
  if (a.type === 'endTurn') return 'No hay nada mejor ahora. Guarda tus recursos y termina el turno.';
  return 'Sigue adelante.';
}
