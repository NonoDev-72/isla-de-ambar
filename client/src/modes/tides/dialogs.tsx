// Diálogos del mar: elegir qué encargo entregar y a qué corsario abordar.
import { BOARD_TARGET } from '../../../../shared/modes/tides/constants.ts';
import { Chips } from '../../ui/Chip.tsx';
import type { Game } from '../../game/controller.ts';

export function chooseDelivery(game: Game, l: { port: number }[]) {
  if (l.length === 1) { game.do({ type: 'deliver', port: l[0].port }); return; }
  game.open('¿Qué encargo entregas?', close => (
    <div className="choices">{l.map(d => <button key={d.port} onClick={() => { close(); game.do({ type: 'deliver', port: d.port }); }}><Chips bag={game.view.ports[d.port].order} /></button>)}</div>
  ));
}

export function chooseFight(game: Game, l: { ship: number; corsair: number; power: number }[]) {
  const odds = (f: { power: number }) => Math.max(0, Math.min(6, 7 - (BOARD_TARGET - f.power)));
  game.open('Abordar a un corsario', close => <>
    <p>Pagas 1 de grano y tiras un dado.</p>
    <div className="choices">{l.map(f => (
      <button key={`${f.ship}-${f.corsair}`} onClick={() => { close(); game.do({ type: 'board', ship: f.ship, corsair: f.corsair }); }}>
        <b>{`Ganas con ${odds(f)} de 6 caras`}</b><small>{`Dado + ${f.power} · botín: ${game.view.corsairs[f.corsair].loot} y 1 de ámbar`}</small>
      </button>
    ))}</div>
  </>);
}
