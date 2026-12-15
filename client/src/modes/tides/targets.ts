// Qué casillas se pueden pulsar ahora y qué ocurre al pulsarlas.
import { currentPlayer } from '../../../../shared/core/turn.ts';
import { targets } from '../../../../shared/modes/tides/queries.ts';
import type { Ship } from '../../../../shared/modes/tides/types.ts';
import { tileScore } from '../../../../shared/modes/tides/bot/index.ts';
import { COLORS } from '../../scene/colors.js';
import type { Game } from '../../game/controller.ts';

export function renderTargets(game: Game) {
  const v = game.view, me = v.you; let ids: number[] = [], pick: ((at: number) => void) | null = null, ghost: { type: string; color: unknown } | null = null, stars: number[] = [];
  const piece = (type: string) => ({ type, color: COLORS[game.colors(me)] });
  if (currentPlayer(v) === me && v.phase === 'setup') {
    const k = v.setup.last === null ? 'refuge' : 'ship'; ids = targets(v, me, k); ghost = piece(k); pick = (at: number) => game.do({ type: 'place', at });
    if (game.guide && k === 'refuge') stars = [...ids].sort((a: number, b: number) => tileScore(v, me, b) - tileScore(v, me, a)).slice(0, 3);
  } else if (currentPlayer(v) === me && v.phase === 'main' && game.mode) {
    const m = game.mode;
    if (m.kind === 'pickShip') { ids = v.ships.filter((s: Ship) => s.p === me && !s.used).map((s: Ship) => s.at); pick = (at: number) => game.setMode({ kind: 'sail', ship: v.ships.find((s: Ship) => s.at === at).id, card: true }); }
    else if (m.kind === 'sail') { ids = targets(v, me, 'sail', m.ship); ghost = piece('ship'); pick = (at: number) => game.do({ type: 'sail', ship: m.ship, at }); }
    else { ids = targets(v, me, m.kind); if (m.kind === 'refuge' || m.kind === 'ship') ghost = piece(m.kind); pick = (at: number) => game.do({ type: 'build', piece: m.kind, at }); }
  }
  if (!ids.length) { game.scene.clearChoice(); return; }
  game.scene.choose('tile', ids, pick, { ghost, stars });
}
