// Comerciar: con el banco y los muelles, o con la mesa.
import { h, chip } from '../../ui/index.js';
import { RES, RES_NAME, bag as emptyBag, total } from '../../../../shared/core/resources.js';
import { steppers } from './steppers.js';

export function showTrade(game) {
  const v = game.view, give = emptyBag(), want = emptyBag(), body = h('div');
  let tab = 'bank', from = RES.find(r => game.hand[r] >= game.variant.rate(game, r)) ?? null, to = null;
  const rate = r => game.variant.rate(game, r);
  const draw = () => {
    const tabs = h('div.tabs', { role: 'tablist' }, [['bank', 'Banco y muelles'], ['players', 'Con la mesa']].map(([k, t]) => h('button', { role: 'tab', 'aria-selected': String(tab === k), onclick: () => { tab = k; draw(); } }, t)));
    if (tab === 'bank') {
      const pick = (sel, ok, set, label) => h('div.picks', game.variant.resources(v).map(r => h('button', { 'aria-pressed': String(sel === r), disabled: !ok(r), onclick: () => { set(r); draw(); } }, chip(r), h('small', label(r)))));
      body.replaceChildren(tabs, h('h3', 'Entregas'), pick(from, r => game.hand[r] >= rate(r), r => { from = r; if (to === r) to = null; }, r => `${rate(r)} de ${game.hand[r]}`),
        h('h3', 'Recibes 1'), pick(to, r => r !== from && (!v.bank || v.bank[r] > 0), r => { to = r; }, r => RES_NAME[r]),
        h('div.acts', h('button.primary', { disabled: !from || !to, onclick: () => { game.modal.close(); game.do({ type: 'bankTrade', give: from, want: to }); } }, from && to ? `Cambiar ${rate(from)} de ${RES_NAME[from].toLowerCase()} por 1 de ${RES_NAME[to].toLowerCase()}` : 'Elige qué cambias')));
    } else {
      body.replaceChildren(tabs, h('div.two', h('div', h('h3', 'Das'), steppers(game, give, r => want[r] ? 0 : game.hand[r], draw)), h('div', h('h3', 'Pides'), steppers(game, want, r => give[r] ? 0 : 9, draw))),
        h('div.acts', h('button.primary', { disabled: !total(give) || !total(want), onclick: () => { game.modal.close(); game.do({ type: 'offer', give, want }); } }, 'Proponer a la mesa')), h('p.note', `Ofertas de este turno: ${v.turn.offers ?? 0} de 5.`));
    }
  };
  draw();
  game.open('Comerciar', () => body, { cls: 'wide' });
}
