// Qué casillas se pueden pulsar ahora y qué ocurre al pulsarlas.
import { currentPlayer } from '../../../../shared/core/turn.ts';
import { targets } from '../../../../shared/modes/tides/queries.ts';
import { tileScore } from '../../../../shared/modes/tides/bot/index.ts';
import { COLORS } from '../../scene/colors.js';

export function renderTargets(game) {
  const v = game.view, me = v.you; let ids = [], pick = null, ghost = null, stars = [];
  const piece = type => ({ type, color: COLORS[game.colors(me)] });
  if (currentPlayer(v) === me && v.phase === 'setup') {
    const k = v.setup.last === null ? 'refuge' : 'ship'; ids = targets(v, me, k); ghost = piece(k); pick = at => game.do({ type: 'place', at });
    if (game.guide && k === 'refuge') stars = [...ids].sort((a, b) => tileScore(v, me, b) - tileScore(v, me, a)).slice(0, 3);
  } else if (currentPlayer(v) === me && v.phase === 'main' && game.mode) {
    const m = game.mode;
    if (m.kind === 'pickShip') { ids = v.ships.filter(s => s.p === me && !s.used).map(s => s.at); pick = at => game.setMode({ kind: 'sail', ship: v.ships.find(s => s.at === at).id, card: true }); }
    else if (m.kind === 'sail') { ids = targets(v, me, 'sail', m.ship); ghost = piece('ship'); pick = at => game.do({ type: 'sail', ship: m.ship, at }); }
    else { ids = targets(v, me, m.kind); if (m.kind === 'refuge' || m.kind === 'ship') ghost = piece(m.kind); pick = at => game.do({ type: 'build', piece: m.kind, at }); }
  }
  if (!ids.length) { game.scene.clearChoice(); return; }
  game.scene.choose('tile', ids, pick, { ghost, stars });
}
