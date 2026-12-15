// Archipiélago: sincroniza la escena y anima lo que producen las casillas de la tirada.
import { currentPlayer } from '../../../../shared/core/turn.ts';
import { resAt } from '../../../../shared/modes/tides/queries.ts';
import { flyResource, skipMotion } from '../../game/effects.ts';
import type { Game } from '../../game/controller.ts';
import type { LogEvent, Spot, View } from '../../types.ts';

export function syncBoard(game: Game, v: View) {
  game.scene.syncSea(v, game.colors);
  game.scene.onTap = (i: Spot | null) => tapped(game, i);
}
export const detach = (game: Game) => { game.scene.onTap = null; };

/** Tocar un barco propio empieza a navegar. */
function tapped(game: Game, i: Spot | null) {
  const v = game.view; if (!i || v?.phase !== 'main' || v.trade || game.mode || currentPlayer(v) !== v.you) return;
  const x = v.ships.find((s: { at: number; p: number; used?: boolean }) => s.at === i.id && s.p === v.you && !s.used);
  if (x) game.setMode({ kind: 'sail', ship: x.id, card: true });
}

export function reap(game: Game, v: View, news: LogEvent[], late: boolean) {
  if (!news.some(e => e.t === 'roll')) return;
  const num = v.dice.v[0]; game.scene.pulse(num);
  if (late || skipMotion()) return;
  let n = 0;
  for (const hex of v.hexes) {
    const b = v.buildings[hex.id]; if (!b || hex.num !== num) continue;
    flyResource(game, resAt(hex)!, game.scene.project(game.scene.tile(hex.id)), b.p, n++);
  }
}
