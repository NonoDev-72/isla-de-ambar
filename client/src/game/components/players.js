// Panel de jugadores: puntos, estado y marcadores propios de cada modalidad.
import { h, icon } from '../../ui/index.js';
import { currentPlayer, waitingFor } from '../../../../shared/core/turn.js';

export function renderPlayers(game) {
  const v = game.view, now = waitingFor(v);
  game.el.players.replaceChildren(...v.players.map((p, i) => h(`button.player${i === currentPlayer(v) && v.phase !== 'over' ? '.active' : ''}`, { 'data-k': `p${i}`, title: `Ver la ficha de ${p.name}`, onclick: () => showPlayer(game, i), style: { '--c': `var(--p${game.colors(i)})`, '--w': `${Math.min(100, p.points / v.target * 100)}%` } },
    h('span.avatar', icon(i === v.you ? 'star' : 'settlement')),
    h('span.who', h('strong', p.name), h('em', now.includes(i) && v.phase !== 'over' ? (i === v.you ? 'te toca' : 'pensando…') : game.seatNote?.(i) || (i === v.you ? 'tú' : ''))),
    h('span.points', { title: `${p.points} de ${v.target} puntos` }, String(p.points), h('small', `/${v.target}`)),
    h('span.bar', h('i')),
    h('span.stats',
      h('span', { title: 'Recursos en la mano' }, icon('hand'), String(p.handCount)),
      game.variant.stats(game, p, i, v)))));
}

/** Ficha de un jugador: las filas las aporta la modalidad. */
export function showPlayer(game, i) {
  const v = game.view, p = v.players[i];
  const row = (ic, name, val, note) => h('div.fact', icon(ic, 'big'), h('div', h('b', name), h('small', note)), h('strong', String(val)));
  game.open(p.name, () => h('div.facts', game.variant.playerFacts(game, i, row)));
}
