// Ficha de ayuda de una acción o de la situación actual.
import { h, icon, bagChips } from '../../ui/index.js';

export function showHelp(game, key, more) {
  const x = game.variant.help[key]; if (!x) return;
  const cost = game.variant.costOf(game.view, key);
  game.open(x.title, close => h('div.help', h('div.what', icon(x.icon, 'huge'), h('p', x.what)),
    cost && h('p', 'Cuesta ', h('span.chips', bagChips(cost))),
    more,
    h('h3', 'Cómo se hace'), h('ol', x.how.map(s => h('li', s))), h('p.tipbox', icon('bulb'), h('span', h('b', 'Consejo: '), x.tip)),
    h('div.acts', h('button', { onclick: () => { close(); game.variant.showRules(game.view); } }, 'Ver todas las reglas'))));
}
