// Qué sitios del tablero se pueden pulsar ahora y qué ocurre al pulsarlos.
import { currentPlayer } from '../../../../shared/core/turn.ts';
import { PIECES } from '../../../../shared/modes/island/constants.ts';
import { targets } from '../../../../shared/modes/island/queries.ts';
import { vertexScore } from '../../../../shared/modes/island/bot/index.ts';
import { COLORS } from '../../scene/colors.js';
import type { Game } from '../../game/controller.ts';
import { pickResource } from './dialogs.tsx';

export function renderTargets(game: Game) {
  const v = game.view, me = v.you;
  let kind: string | null = null, pick: ((id: number) => void) | null = null;
  if (currentPlayer(v) === me && v.phase !== 'over') {
    if (v.phase === 'setup') { kind = v.setup.last === null ? 'settlement' : 'road'; pick = (at: number) => game.do({ type: 'place', at }); }
    else if (v.phase === 'raider') { kind = 'raider'; pick = (tile: number) => game.do({ type: 'raider', tile }); }
    else if (v.phase === 'main' && game.mode) {
      const m = game.mode; kind = m.kind === 'shortcut' ? 'road' : m.kind;
      if (m.kind === 'raider') pick = (tile: number) => game.do({ type: 'playCard', card: 'lookout', tile });
      else if (m.kind === 'season') pick = (tile: number) => game.do({ type: 'playCard', card: 'season', tile });
      else if (m.kind === 'shortcut') pick = (edge: number) => pickResource(game, res => game.do({ type: 'playCard', card: 'shortcut', edge, res }));
      else pick = (at: number) => game.do({ type: 'build', piece: m.kind, at });
    }
  }
  const ids = kind ? targets(v, me, kind) : [];
  if (v.phase === 'raider' && pick && !ids.length) { game.do({ type: 'raider' }); return; } // la isla entera está protegida por faros
  if (!ids.length) { game.scene.clearChoice(); return; }
  const piece = PIECES[kind as keyof typeof PIECES] ? { type: kind, color: COLORS[game.colors(me)] } : null;
  const stars = game.guide && kind === 'settlement' && ids.length > 3 ? [...ids].sort((a: number, b: number) => vertexScore(v, me, b) - vertexScore(v, me, a)).slice(0, 3) : [];
  game.scene.choose(({ road: 'edge', raider: 'tile', season: 'tile' } as Record<string, string>)[kind!] ?? 'vert', ids, (id: number) => pick!(id), { ghost: piece, stars });
}
