// Qué toca ahora en el mar: ficha de ayuda, marea y texto del aviso de turno.
import { h, icon } from '../../ui/index.js';
import { currentPlayer } from '../../../../shared/core/turn.js';
import { RES, RES_NAME } from '../../../../shared/core/resources.js';
import { TIDES } from '../../../../shared/modes/tides/constants.js';
import { shipRange } from '../../../../shared/modes/tides/queries.js';
import { showWinner } from '../../game/dialogs/winner.js';

export function topic(game) {
  const v = game.view, me = v.you;
  if (v.trade && v.trade.from !== me && v.trade.replies[me] === null) return 'reply';
  if (currentPlayer(v) !== me || v.phase === 'over') return 'wait';
  if (v.phase === 'setup') return v.setup.last === null ? 'setupRefuge' : 'setupShip';
  if (v.phase === 'main') return v.trade ? 'trade' : game.mode?.kind ?? 'main';
  return v.phase;
}

/** Indicador de marea bajo el aviso de turno. */
export function badge(game) {
  const v = game.view, t = TIDES[v.tide], mine = shipRange(v, v.you);
  return h('div.tide', { title: 'La marea decide cuánto avanzan los barcos' }, h('span.level', [0, 1, 2].map(i => h(`i${i <= v.tide ? '.in' : ''}`))), h('span', h('b', t.name), h('small', `Tus barcos avanzan ${mine}`)));
}

export function situation(game, v, btn, { me, cur, name }) {
  let text, extra = [];
  if (v.phase === 'over') { text = `${v.players[v.winner].name} gana la partida`; extra = [btn('res', 'Ver resultado', () => showWinner(game))]; }
  else if (game.mode && cur === me) {
    text = { refuge: '¿Dónde fundas el refugio?', farm: '¿Qué refugio será hacienda?', market: '¿Qué refugio será lonja?', shipyard: '¿Qué refugio será astillero?', watch: '¿Qué refugio será atalaya?', ship: '¿Dónde botas el barco?', sail: '¿Hacia dónde navegas?', pickShip: '¿Qué barco mueves?' }[game.mode.kind];
    extra = [btn('cancel', 'Cancelar', () => game.setMode(null), 'ghost')];
  } else if (v.phase === 'setup') {
    const ship = v.setup.last !== null, n = v.setup.i < v.players.length ? 'primer' : 'segundo';
    text = cur === me ? (ship ? 'Bota tu barco' : `Funda tu ${n} refugio`) : `${name} ${ship ? 'bota su barco' : `funda su ${n} refugio`}`;
  } else if (cur !== me) text = `Turno de ${name}`;
  else if (v.phase === 'roll') { text = 'Te toca: tira los dados'; extra = [h('button.primary.go', { 'data-k': 'roll', onclick: () => game.do({ type: 'roll' }) }, icon('dice'), 'Tirar los dados')]; }
  else if (v.phase === 'fish') { text = 'Pesca 1 recurso'; extra = [h('div.catch', RES.filter(r => r !== 'amber').map(r => h(`button.r-${r}`, { 'data-k': `fish${r}`, onclick: () => game.do({ type: 'fish', res: r }) }, icon(r, 'big'), RES_NAME[r])))]; }
  else { text = v.trade ? 'Esperando respuestas' : 'Elige qué hacer'; extra = v.trade ? [] : [btn('end', 'Terminar turno', () => game.do({ type: 'endTurn' }))]; }
  return { text, extra, at: { roll: 0, fish: 1, main: 2 }[v.phase], names: ['Dados', 'Faena', 'Acciones'] };
}
