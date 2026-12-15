// Qué sitios del tablero se pueden pulsar ahora y qué ocurre al pulsarlos.
import { currentPlayer } from '../../../../shared/core/turn.js';
import { PIECES } from '../../../../shared/modes/island/constants.js';
import { targets } from '../../../../shared/modes/island/queries.js';
import { vertexScore } from '../../../../shared/modes/island/bot/index.js';
import { COLORS } from '../../scene/colors.js';
import { pickVictim, pickResource } from './dialogs.js';

export function renderTargets(game) {
  const v = game.view, me = v.you;
  let kind = null, pick = null;
  if (currentPlayer(v) === me && v.phase !== 'over') {
    if (v.phase === 'setup') { kind = v.setup.last === null ? 'settlement' : 'road'; pick = at => game.do({ type: 'place', at }); }
    else if (v.phase === 'raider') { kind = 'raider'; pick = tile => pickVictim(game, tile, x => game.do({ type: 'raider', tile, victim: x })); }
    else if (v.phase === 'main' && game.mode) {
      const m = game.mode; kind = m.kind === 'shortcut' ? 'road' : m.kind;
      if (m.kind === 'raider') pick = tile => pickVictim(game, tile, x => game.do({ type: 'playCard', card: 'lookout', tile, victim: x }));
      else if (m.kind === 'season') pick = tile => game.do({ type: 'playCard', card: 'season', tile });
      else if (m.kind === 'shortcut') pick = edge => pickResource(game, res => game.do({ type: 'playCard', card: 'shortcut', edge, res }));
      else pick = at => game.do({ type: 'build', piece: m.kind, at });
    }
  }
  const ids = kind ? targets(v, me, kind) : [];
  if (v.phase === 'raider' && pick && !ids.length) { game.do({ type: 'raider' }); return; } // la isla entera está protegida por faros
  if (!ids.length) { game.scene.clearChoice(); return; }
  const piece = PIECES[kind] ? { type: kind, color: COLORS[game.colors(me)] } : null;
  const stars = game.guide && kind === 'settlement' && ids.length > 3 ? [...ids].sort((a, b) => vertexScore(v, me, b) - vertexScore(v, me, a)).slice(0, 3) : [];
  game.scene.choose({ road: 'edge', raider: 'tile', season: 'tile' }[kind] ?? 'vert', ids, id => pick(id), { ghost: piece, stars });
}
