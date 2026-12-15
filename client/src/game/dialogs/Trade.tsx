// Comerciar: con el banco y los muelles, o con la mesa.
import { useState } from 'react';
import { RES, RES_NAME, bag as emptyBag, total } from '../../../../shared/core/resources.ts';
import type { Res } from '../../../../shared/core/types.ts';
import { Chip } from '../../ui/Chip.tsx';
import type { Game } from '../controller.ts';
import { Steppers } from './Steppers.tsx';

function Trade({ game, close, start }: { game: Game; close: () => void; start: 'bank' | 'players' }) {
  const v = game.view, rate = (r: Res) => game.variant.rate(game, r);
  const [tab, setTab] = useState<'bank' | 'players'>(start);
  const [from, setFrom] = useState<Res | null>(RES.find(r => game.hand[r] >= rate(r)) ?? null);
  const [to, setTo] = useState<Res | null>(null);
  const [give] = useState(emptyBag), [want] = useState(emptyBag), [, redraw] = useState(0);
  const again = () => redraw(n => n + 1);
  const tabs = (
    <div className="tabs" role="tablist">
      {([['bank', 'Banco y muelles'], ['players', 'Con la mesa']] as const).map(([k, t]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{t}</button>)}
    </div>
  );
  const pick = (sel: Res | null, ok: (r: Res) => boolean, set: (r: Res) => void, label: (r: Res) => string) => (
    <div className="picks">{game.variant.resources(v).map(r => <button key={r} aria-pressed={sel === r} disabled={!ok(r)} onClick={() => set(r)}><Chip res={r} /><small>{label(r)}</small></button>)}</div>
  );
  if (tab === 'bank') {
    return (
      <div>{tabs}
        <h3>Entregas</h3>{pick(from, r => game.hand[r] >= rate(r), r => { setFrom(r); if (to === r) setTo(null); }, r => `${rate(r)} de ${game.hand[r]}`)}
        <h3>Recibes 1</h3>{pick(to, r => r !== from && (!v.bank || v.bank[r] > 0), setTo, r => RES_NAME[r])}
        <div className="acts"><button className="primary" disabled={!from || !to} onClick={() => { close(); game.do({ type: 'bankTrade', give: from, want: to }); }}>
          {from && to ? `Cambiar ${rate(from)} de ${RES_NAME[from].toLowerCase()} por 1 de ${RES_NAME[to].toLowerCase()}` : 'Elige qué cambias'}</button></div>
      </div>
    );
  }
  return (
    <div>{tabs}
      <div className="two">
        <div><h3>Das</h3><Steppers game={game} bag={give} max={r => want[r] ? 0 : game.hand[r]} redraw={again} /></div>
        <div><h3>Pides</h3><Steppers game={game} bag={want} max={r => give[r] ? 0 : 9} redraw={again} /></div>
      </div>
      <div className="acts"><button className="primary" disabled={!total(give) || !total(want)} onClick={() => { close(); game.do({ type: 'offer', give, want }); }}>Proponer a la mesa</button></div>
      <p className="note">{`Ofertas de este turno: ${v.turn.offers ?? 0} de 5.`}</p>
    </div>
  );
}

export function showTrade(game: Game, start: 'bank' | 'players' = 'bank') {
  game.open('Comerciar', close => <Trade game={game} close={close} start={start} />, { cls: 'wide' });
}
