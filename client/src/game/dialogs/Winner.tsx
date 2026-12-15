// Resultado final con el desglose de puntos de cada jugador.
import type { CSSProperties } from 'react';
import { openDialog } from '../../ui/dialog.tsx';
import type { Game } from '../controller.ts';

/** Confeti de papel: solo CSS, con colores de la paleta de los jugadores. */
const Confetti = () => (
  <div className="confetti" aria-hidden="true">
    {Array.from({ length: 36 }, (_, i) => <i key={i} style={{ '--x': `${(i * 37) % 100}%`, '--d': `${(i % 9) * 0.12}s`, '--r': `${(i * 53) % 360}deg`, '--c': `var(--p${i % 4})` } as CSSProperties} />)}
  </div>
);

export function showWinner(game: Game) {
  const v = game.view, order = v.players.map((_: unknown, i: number) => i).sort((a: number, b: number) => v.players[b].points - v.players[a].points);
  const columns = Object.keys(game.variant.tally(game, 0));
  return openDialog(v.winner === v.you && !game.hotseat ? '¡Has ganado!' : `Gana ${v.players[v.winner].name}`, close => (
    <>
      <Confetti />
      <div className="scroll">
        <table>
          <thead><tr>{['', 'Total', ...columns].map((x, i) => <th key={i}>{x}</th>)}</tr></thead>
          <tbody>{order.map((i: number) => (
            <tr key={i} style={{ '--c': `var(--p${game.colors(i)})` } as CSSProperties}>
              <th>{v.players[i].name}</th><td className="tot">{v.players[i].points}</td>
              {Object.values(game.variant.tally(game, i)).map((n, k) => <td key={k}>{n}</td>)}
            </tr>
          ))}</tbody>
        </table>
      </div>
      <div className="acts">
        {game.onAgain && <button className="primary" onClick={() => { close(); game.onAgain!(); }}>Jugar otra</button>}
        <button onClick={() => { close(); game.onExit(true); }}>Volver al inicio</button>
      </div>
    </>
  ), { cls: 'wide' });
}
