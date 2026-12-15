// Archipiélago: sincroniza la escena y anima lo que producen las casillas de la tirada.
import { currentPlayer } from '../../../../shared/core/turn.js';
import { resAt } from '../../../../shared/modes/tides/queries.js';
import { flyResource, skipMotion } from '../../game/components/effects.js';

export function syncBoard(game, v) {
  game.scene.syncSea(v, game.colors);
  game.scene.onTap = i => tapped(game, i);
}
export const detach = game => { game.scene.onTap = null; };

/** Tocar un barco propio empieza a navegar. */
function tapped(game, i) {
  const v = game.view; if (!i || v?.phase !== 'main' || v.trade || game.mode || currentPlayer(v) !== v.you) return;
  const x = v.ships.find(s => s.at === i.id && s.p === v.you && !s.used);
  if (x) game.setMode({ kind: 'sail', ship: x.id, card: true });
}

export function reap(game, v, news, late) {
  if (!news.some(e => e.t === 'roll')) return;
  const num = v.dice.v[0]; game.scene.pulse(num);
  if (late || skipMotion()) return;
  let n = 0;
  for (const hex of v.hexes) {
    const b = v.buildings[hex.id]; if (!b || hex.num !== num) continue;
    flyResource(game, resAt(hex), game.scene.project(game.scene.tile(hex.id)), b.p, n++);
  }
}
