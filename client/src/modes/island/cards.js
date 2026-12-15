// Cartas de expedición: la fila junto a la mano y la ficha de cada carta.
import { h, icon } from '../../ui/index.js';
import { currentPlayer } from '../../../../shared/core/turn.js';
import { CARDS, PIECES } from '../../../../shared/modes/island/constants.js';
import { count, targets } from '../../../../shared/modes/island/queries.js';
import { pickResource } from './dialogs.js';

/** Fila de cartas de la mano, o null si no hay ninguna. */
export function cards(game, free) {
  const v = game.view, p = v.players[v.you];
  const groups = Object.entries((p.cards ?? []).reduce((m, c) => { (m[c.type] ??= []).push(c); return m; }, {}));
  const canPlay = l => free && !v.turn.played && l.some(c => c.turn < v.turn.n && c.type !== 'relic');
  return groups.length ? h('div.cards', groups.map(([type, l]) => h(`button.xcard${type === 'relic' ? '.relic' : ''}${canPlay(l) ? '.ready' : ''}`, { 'data-k': `c${type}`, onclick: () => showCard(game, type) }, icon(type === 'relic' ? 'star' : type === 'lookout' ? 'shield' : 'card'), h('span', CARDS[type].name, h('small', type === 'relic' ? '+1 punto' : canPlay(l) ? 'Se puede jugar' : 'Más tarde')), l.length > 1 && h('b', `×${l.length}`)))) : null;
}

export function showCard(game, type) {
  const v = game.view, me = v.players[v.you], own = me.cards.filter(c => c.type === type);
  const why = type === 'relic' ? 'Ya cuenta en tu puntuación. Nadie más la ve.' : currentPlayer(v) !== v.you || v.phase !== 'main' || v.trade ? 'Podrás jugarla en tu turno, después de tirar.' : v.turn.played ? 'Ya has jugado una carta este turno.' : !own.some(c => c.turn < v.turn.n) ? 'La has comprado este turno. Espera al siguiente.' : '';
  game.open(CARDS[type].name, close => [h('p', CARDS[type].text), why ? h('p.note', why) : h('div.acts', h('button.primary', {
    onclick: () => {
      close();
      if (type === 'lookout') { if (targets(v, v.you, 'raider').length) game.setMode({ kind: 'raider', card: true }); else game.do({ type: 'playCard', card: type }); }
      else if (type === 'season') game.setMode({ kind: 'season', card: true });
      else if (type === 'shortcut') { if (count(v, v.you, 'road') < PIECES.road && targets(v, v.you, 'road').length) game.setMode({ kind: 'shortcut', card: true }); else pickResource(game, res => game.do({ type: 'playCard', card: type, res })); }
      else game.do({ type: 'playCard', card: type });
    } }, 'Jugar carta'))]);
}
