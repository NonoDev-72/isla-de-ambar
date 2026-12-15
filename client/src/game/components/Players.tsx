// Panel de jugadores: puntos, estado y marcadores propios de cada modalidad.
import type { CSSProperties } from 'react';
import { currentPlayer, waitingFor } from '../../../../shared/core/turn.ts';
import { Icon } from '../../ui/icons.tsx';
import type { Row, View } from '../../types.ts';
import type { Game } from '../controller.ts';

export function Players({ game }: { game: Game }) {
  const v = game.view as View, now = waitingFor(v);
  return (
    <section className="players" aria-label="Jugadores">
      {v.players.map((p: View, i: number) => (
        <button key={i} className={`player${i === currentPlayer(v) && v.phase !== 'over' ? ' active' : ''}`} title={`Ver la ficha de ${p.name}`} onClick={() => showPlayer(game, i)}
          style={{ '--c': `var(--p${game.colors(i)})`, '--w': `${Math.min(100, p.points / v.target * 100)}%` } as CSSProperties}>
          <span className="avatar"><Icon name={i === v.you ? 'star' : 'settlement'} /></span>
          <span className="who"><strong>{p.name}</strong><em>{now.includes(i) && v.phase !== 'over' ? (i === v.you ? 'te toca' : 'pensando…') : game.seatNote?.(i) || (i === v.you ? 'tú' : '')}</em></span>
          <span className="points" title={`${p.points} de ${v.target} puntos`}><span key={p.points} className="num">{p.points}</span><small>/{v.target}</small></span>
          <span className="bar"><i /></span>
          <span className="stats">
            <span title="Recursos en la mano"><Icon name="hand" />{p.handCount}</span>
            {game.variant.stats(game, p, i, v)}
          </span>
        </button>
      ))}
    </section>
  );
}

/** Ficha de un jugador: las filas las aporta la modalidad. */
export function showPlayer(game: Game, i: number) {
  const p = game.view.players[i];
  const row: Row = (ic, name, val, note) => <div className="fact" key={name}><Icon name={ic} size="big" /><div><b>{name}</b><small>{note}</small></div><strong>{val}</strong></div>;
  game.open(p.name, () => <div className="facts">{game.variant.playerFacts(game, i, row)}</div>);
}
