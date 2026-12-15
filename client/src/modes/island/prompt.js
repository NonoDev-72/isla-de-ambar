// Qué toca ahora en la isla: ficha de ayuda y texto del aviso de turno.
import { h, icon, chip, bagChips, list } from '../../ui/index.js';
import { currentPlayer } from '../../../../shared/core/turn.js';
import { total } from '../../../../shared/core/resources.js';
import { yieldFor } from '../../../../shared/modes/island/queries.js';
import { showWinner } from '../../game/dialogs/winner.js';

/** Ficha de ayuda que corresponde a lo que pasa ahora. */
export function topic(game) {
  const v = game.view, me = v.you;
  if (v.phase === 'discard') return v.discards[me] ? 'discard' : 'wait';
  if (v.trade && v.trade.from !== me && v.trade.replies[me] === null) return 'reply';
  if (currentPlayer(v) !== me || v.phase === 'over') return 'wait';
  if (v.phase === 'setup') return v.setup.last === null ? 'setupSettlement' : 'setupRoad';
  if (v.phase === 'main') return v.trade ? 'trade' : game.mode?.kind ?? 'main';
  return v.phase;
}

/** Lo que ganarías tú con esa suma. */
function preview(game, sum) {
  if (sum === 7) return h('small', 'Encapuchado');
  const got = yieldFor(game.view, sum)[game.view.you];
  return total(got) ? h('span.chips', bagChips(got)) : h('small', 'no te da nada');
}

export function situation(game, v, btn, { me, cur, name, sum }) {
  let text, extra = [];
  if (v.phase === 'over') { text = `${v.players[v.winner].name} gana la partida`; extra = [btn('res', 'Ver resultado', () => showWinner(game))]; }
  else if (game.mode && cur === me) {
    text = { road: '¿Dónde va el camino?', settlement: '¿Dónde fundas el poblado?', city: '¿Qué poblado crece a villa?', lighthouse: '¿Qué poblado tendrá faro?', raider: '¿Adónde va el Encapuchado?', season: '¿Qué casilla producirá?', shortcut: '¿Dónde va el camino gratis?' }[game.mode.kind];
    extra = [btn('cancel', 'Cancelar', () => game.setMode(null), 'ghost')];
  } else if (v.phase === 'setup') {
    const road = v.setup.last !== null, n = v.setup.i < v.players.length ? 'primer' : 'segundo';
    text = cur === me ? (road ? 'Tiende un camino' : `Funda tu ${n} poblado`) : `${name} coloca su ${n} ${road ? 'camino' : 'poblado'}`;
  } else if (v.phase === 'discard') text = v.discards[me] ? `Descarta ${v.discards[me]}` : `Esperando los descartes de ${list(Object.keys(v.discards).map(i => v.players[i].name))}`;
  else if (cur !== me) text = { roll: `Turno de ${name}`, fate: `${name} saca un ${sum}`, raider: `${name} mueve al Encapuchado`, main: `Turno de ${name}` }[v.phase];
  else if (v.phase === 'roll') { text = 'Te toca: tira los dados'; extra = [h('button.primary.go', { 'data-k': 'roll', onclick: () => game.do({ type: 'roll' }) }, icon('dice'), 'Tirar los dados')]; }
  else if (v.phase === 'fate') {
    text = `Has sacado un ${sum}`;
    const move = delta => { const die = v.dice.v.findIndex(d => d + delta >= 1 && d + delta <= 6); return die < 0 ? null : h('button.fate', { 'data-k': `f${delta}`, onclick: () => game.do({ type: 'fate', die, delta }) }, h('b', `Cambiar a ${sum + delta}`), preview(game, sum + delta), h('small.price', 'cuesta ', chip('amber', 1))); };
    extra = [move(-1), h('button.primary.fate', { 'data-k': 'keep', onclick: () => game.do({ type: 'fate' }) }, h('b', `Dejar el ${sum}`), preview(game, sum), h('small.price', 'gratis')), move(1)];
  } else if (v.phase === 'raider') text = 'Mueve al Encapuchado';
  else { text = v.trade ? 'Esperando respuestas' : v.turn.wind ? 'Viento a favor: banco a 2:1' : 'Elige qué hacer'; extra = v.trade ? [] : [btn('end', 'Terminar turno', () => game.do({ type: 'endTurn' }))]; }

  return { text, extra, at: { roll: 0, fate: 1, discard: 1, raider: 1, main: 2 }[v.phase], names: ['Dados', 'Resultado', 'Acciones'] };
}
