// Tablero de la isla: sincroniza la escena y anima la cosecha de cada tirada.
import { getBoard } from '../../../../shared/modes/island/board.ts';
import { produces } from '../../../../shared/modes/island/constants.ts';
import { flyResource, skipMotion } from '../../game/effects.ts';
import type { Game } from '../../game/controller.ts';
import type { LogEvent, View } from '../../types.ts';

export const syncBoard = (game: Game, v: View) => game.scene.sync(v, game.colors);

/** Anima la producción de esta tirada. */
export function reap(game: Game, v: View, news: LogEvent[], late: boolean) {
  if (v.dice?.done && news.some((e: LogEvent) => ['roll', 'nudge', 'gain', 'seven'].includes(e.t)) && (news.some((e: LogEvent) => e.t === 'gain' || e.t === 'seven') || v.phase === 'main')) game.scene.pulse(v.dice.v[0] + v.dice.v[1]);
  const rolled = news.some((e: LogEvent) => e.t === 'gain') && v.dice?.done && !news.some((e: LogEvent) => e.t === 'playCard' || e.t === 'build') ? v.dice.v[0] + v.dice.v[1] : null;
  if (rolled && rolled !== 7 && !late) harvest(game, rolled);
}

/** Cada recurso sale volando de su casilla a la mano de quien lo recibe. */
function harvest(game: Game, sum: number) {
  if (skipMotion()) return;
  const v = game.view!; let n = 0;
  for (const t of getBoard(v.seed).tiles) {
    if (t.num !== sum || t.id === v.raider) continue;
    const res = produces(v, t); if (!res) continue;
    const from = game.scene.project(game.scene.tile(t.id));
    for (const x of t.verts as number[]) {
      const b = v.buildings[x]; if (!b) continue;
      for (let k = 0; k < (b.type === 'city' ? 2 : 1); k++) flyResource(game, res, from, b.p, n++);
    }
  }
}
