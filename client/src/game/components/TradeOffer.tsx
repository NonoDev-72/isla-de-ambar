// Oferta de comercio abierta sobre la mesa: la propia o la que te hacen.
import { covers } from '../../../../shared/core/resources.ts';
import type { Bag } from '../../../../shared/core/types.ts';
import { Icon } from '../../ui/icons.tsx';
import { Chips } from '../../ui/Chip.tsx';
import type { View } from '../../types.ts';
import type { Game } from '../controller.ts';
import { showTrade } from '../dialogs/Trade.tsx';

const Deal = ({ a, A, b, B }: { a: string; A: Bag; b: string; B: Bag }) => (
  <div className="deal"><div><small>{a}</small><Chips bag={A} /></div><Icon name="trade" /><div><small>{b}</small><Chips bag={B} /></div></div>
);

export function TradeOffer({ game }: { game: Game }) {
  const v = game.view as View, t = v.trade;
  if (!t || (t.from !== v.you && t.replies[v.you] === undefined)) return <section className="offer" hidden />;
  if (t.from === v.you) {
    const rejected = Object.values(t.replies).every(r => r === false), left = 5 - (v.turn.offers ?? 0);
    return (
      <section className="offer">
        <h3>Tu oferta</h3><Deal a="Das" A={t.give} b="Recibes" B={t.want} />
        <ul>{Object.entries(t.replies).map(([i, r]) => (
          <li key={i}><b>{v.players[i].name}</b>{r === null ? <span>Pensando…</span> : r ? <button className="primary small" onClick={() => game.do({ type: 'closeTrade', with: Number(i) })}>Cerrar trato</button> : <span>No le interesa</span>}</li>
        ))}</ul>
        {rejected ? (
          <>
            <p>Nadie quiere este trato.</p>
            <div className="acts">
              <button className="primary" disabled={left <= 0} onClick={() => { game.do({ type: 'closeTrade' }); showTrade(game, 'players'); }}>{left > 0 ? 'Hacer otro trato' : 'Sin más ofertas este turno'}</button>
              <button onClick={() => game.do({ type: 'closeTrade' })}>Cerrar</button>
            </div>
          </>
        ) : <button className="ghost" onClick={() => game.do({ type: 'closeTrade' })}>Retirar oferta</button>}
      </section>
    );
  }
  const can = covers(game.hand, t.want), done = t.replies[v.you] !== null;
  return (
    <section className="offer">
      <h3>{`${v.players[t.from].name} te propone un trato`}</h3><Deal a="Recibes" A={t.give} b="Das" B={t.want} />
      {done ? <p>{t.replies[v.you] ? 'Has aceptado. A ver con quién cierra.' : 'Lo has rechazado.'}</p> : (
        <div className="acts">
          <button className="primary" disabled={!can} data-k="yes" onClick={() => game.do({ type: 'reply', id: t.id, yes: true })}>{can ? 'Aceptar' : 'No tienes lo que pide'}</button>
          <button data-k="no" onClick={() => game.do({ type: 'reply', id: t.id, yes: false })}>Rechazar</button>
        </div>
      )}
    </section>
  );
}
