// Qué toca ahora en el mar: ficha de ayuda, marea y texto del aviso de turno.
import type { ReactNode } from 'react';
import { currentPlayer } from '../../../../shared/core/turn.ts';
import { RES, RES_NAME } from '../../../../shared/core/resources.ts';
import { TIDES } from '../../../../shared/modes/tides/constants.ts';
import { shipRange } from '../../../../shared/modes/tides/queries.ts';
import { Icon } from '../../ui/icons.tsx';
import type { Game } from '../../game/controller.ts';
import { showWinner } from '../../game/dialogs/Winner.tsx';
import type { PromptButton, Situation, View } from '../../types.ts';

export function topic(game: Game): string {
  const v = game.view, me = v.you;
  if (v.trade && v.trade.from !== me && v.trade.replies[me] === null) return 'reply';
  if (currentPlayer(v) !== me || v.phase === 'over') return 'wait';
  if (v.phase === 'setup') return v.setup.last === null ? 'setupRefuge' : 'setupShip';
  if (v.phase === 'main') return v.trade ? 'trade' : game.mode?.kind ?? 'main';
  return v.phase;
}

/** Indicador de marea bajo el aviso de turno. */
export function badge(game: Game) {
  const v = game.view, t = TIDES[v.tide], mine = shipRange(v, v.you);
  return (
    <div className="tide" title="La marea decide cuánto avanzan los barcos">
      <span className="level">{[0, 1, 2].map(i => <i key={i} className={i <= v.tide ? 'in' : undefined} />)}</span>
      <span><b>{t.name}</b><small>{`Tus barcos avanzan ${mine}`}</small></span>
    </div>
  );
}

const ASK: Record<string, string> = { refuge: '¿Dónde fundas el refugio?', farm: '¿Qué refugio será hacienda?', market: '¿Qué refugio será lonja?', shipyard: '¿Qué refugio será astillero?', watch: '¿Qué refugio será atalaya?', ship: '¿Dónde botas el barco?', sail: '¿Hacia dónde navegas?', pickShip: '¿Qué barco mueves?' };

export function situation(game: Game, v: View, btn: PromptButton, { me, cur, name }: { me: number; cur: number; name: string; sum: number | null }): Situation {
  let text: string, extra: ReactNode[] = [];
  if (v.phase === 'over') { text = `${v.players[v.winner].name} gana la partida`; extra = [btn('res', 'Ver resultado', () => { game.winModal = showWinner(game); })]; }
  else if (game.mode && cur === me) { text = ASK[game.mode.kind]; extra = [btn('cancel', 'Cancelar', () => game.setMode(null), 'ghost')]; }
  else if (v.phase === 'setup') {
    const ship = v.setup.last !== null, n = v.setup.i < v.players.length ? 'primer' : 'segundo';
    text = cur === me ? (ship ? 'Bota tu barco' : `Funda tu ${n} refugio`) : `${name} ${ship ? 'bota su barco' : `funda su ${n} refugio`}`;
  } else if (cur !== me) text = `Turno de ${name}`;
  else if (v.phase === 'roll') {
    text = 'Te toca: tira los dados';
    extra = [<button key="roll" className="primary go" data-k="roll" onClick={() => game.do({ type: 'roll' })}><Icon name="dice" />Tirar los dados</button>];
  } else if (v.phase === 'fish') {
    text = 'Pesca 1 recurso';
    extra = [<div key="catch" className="catch">{RES.filter(r => r !== 'amber').map(r => <button key={r} className={`r-${r}`} data-k={`fish${r}`} onClick={() => game.do({ type: 'fish', res: r })}><Icon name={r} size="big" />{RES_NAME[r]}</button>)}</div>];
  } else { text = v.trade ? 'Esperando respuestas' : 'Elige qué hacer'; extra = v.trade ? [] : [btn('end', 'Terminar turno', () => game.do({ type: 'endTurn' }))]; }
  return { text, extra, at: ({ roll: 0, fish: 1, main: 2 } as Record<string, number>)[v.phase], names: ['Dados', 'Faena', 'Acciones'] };
}
