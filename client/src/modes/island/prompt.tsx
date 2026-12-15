// Qué toca ahora en la isla: ficha de ayuda y texto del aviso de turno.
import type { ReactNode } from 'react';
import { currentPlayer } from '../../../../shared/core/turn.ts';
import { total } from '../../../../shared/core/resources.ts';
import { yieldFor } from '../../../../shared/modes/island/queries.ts';
import { Icon } from '../../ui/icons.tsx';
import { Chip, Chips } from '../../ui/Chip.tsx';
import type { Game } from '../../game/controller.ts';
import { showWinner } from '../../game/dialogs/Winner.tsx';
import type { PromptButton, Situation, View } from '../../types.ts';

/** Ficha de ayuda que corresponde a lo que pasa ahora. */
export function topic(game: Game): string {
  const v = game.view, me = v.you;
  if (v.trade && v.trade.from !== me && v.trade.replies[me] === null) return 'reply';
  if (currentPlayer(v) !== me || v.phase === 'over') return 'wait';
  if (v.phase === 'setup') return v.setup.last === null ? 'setupSettlement' : 'setupRoad';
  if (v.phase === 'main') return v.trade ? 'trade' : game.mode?.kind ?? 'main';
  return v.phase;
}

/** Lo que ganarías tú con esa suma. */
function Preview({ game, sum }: { game: Game; sum: number }) {
  if (sum === 7) return <small>Encapuchado</small>;
  const got = yieldFor(game.view, sum)[game.view.you];
  return total(got) ? <Chips bag={got} /> : <small>no te da nada</small>;
}

const ASK: Record<string, string> = { road: '¿Dónde va el camino?', settlement: '¿Dónde fundas el poblado?', city: '¿Qué poblado crece a villa?', lighthouse: '¿Qué poblado tendrá faro?', raider: '¿Adónde va el Encapuchado?', season: '¿Qué casilla producirá?', shortcut: '¿Dónde va el camino gratis?' };

export function situation(game: Game, v: View, btn: PromptButton, { me, cur, name, sum }: { me: number; cur: number; name: string; sum: number | null }): Situation {
  let text: string, extra: ReactNode[] = [];
  if (v.phase === 'over') { text = `${v.players[v.winner].name} gana la partida`; extra = [btn('res', 'Ver resultado', () => { game.winModal = showWinner(game); })]; }
  else if (game.mode && cur === me) { text = ASK[game.mode.kind]; extra = [btn('cancel', 'Cancelar', () => game.setMode(null), 'ghost')]; }
  else if (v.phase === 'setup') {
    const road = v.setup.last !== null, n = v.setup.i < v.players.length ? 'primer' : 'segundo';
    text = cur === me ? (road ? 'Tiende un camino' : `Funda tu ${n} poblado`) : `${name} coloca su ${n} ${road ? 'camino' : 'poblado'}`;
  } else if (cur !== me) text = ({ roll: `Turno de ${name}`, fate: `${name} saca un ${sum}`, raider: `${name} mueve al Encapuchado`, main: `Turno de ${name}` } as Record<string, string>)[v.phase];
  else if (v.phase === 'roll') {
    text = 'Te toca: tira los dados';
    extra = [<button key="roll" className="primary go" data-k="roll" onClick={() => game.do({ type: 'roll' })}><Icon name="dice" />Tirar los dados</button>];
  } else if (v.phase === 'fate') {
    text = `Has sacado un ${sum}`;
    const move = (delta: number) => {
      const die = v.dice.v.findIndex((d: number) => d + delta >= 1 && d + delta <= 6);
      return die < 0 ? null : (
        <button key={`f${delta}`} className="fate" data-k={`f${delta}`} onClick={() => game.do({ type: 'fate', die, delta })}>
          <b>{`Cambiar a ${sum! + delta}`}</b><Preview game={game} sum={sum! + delta} /><small className="price">cuesta <Chip res="amber" n={1} /></small>
        </button>
      );
    };
    extra = [move(-1), <button key="keep" className="primary fate" data-k="keep" onClick={() => game.do({ type: 'fate' })}><b>{`Dejar el ${sum}`}</b><Preview game={game} sum={sum!} /><small className="price">gratis</small></button>, move(1)];
  } else if (v.phase === 'raider') text = 'Mueve al Encapuchado';
  else { text = v.trade ? 'Esperando respuestas' : v.turn.wind ? 'Viento a favor: banco a 2:1' : 'Elige qué hacer'; extra = v.trade ? [] : [btn('end', 'Terminar turno', () => game.do({ type: 'endTurn' }))]; }

  return { text, extra, at: ({ roll: 0, fate: 1, raider: 1, main: 2 } as Record<string, number>)[v.phase], names: ['Dados', 'Resultado', 'Acciones'] };
}
