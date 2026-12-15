// Etiqueta que acompaña al puntero sobre el tablero. El contenido lo decide la modalidad.
import { h } from '../../ui/index.js';

export function setTip(game, i) {
  const same = i && game.tipFor && i.type === game.tipFor.type && i.id === game.tipFor.id;
  if (same || (!i && !game.tipFor)) return;
  game.tipFor = i; game.el.tip.hidden = !i || !game.view;
  if (!i || !game.view) return;
  const touch = matchMedia('(hover: none)').matches;
  game.el.tip.classList.toggle('live', i.type === 'mark');
  game.el.tip.replaceChildren(...game.variant.tipContent(game, i).flat().filter(Boolean), i.type === 'mark' ? (touch ? h('button.primary.small', { onclick: () => game.scene.confirm() }, 'Confirmar') : h('small', 'Pulsa para confirmar')) : '');
  placeTip(game);
}

export function placeTip(game) {
  if (!game.tipFor || game.el.tip.hidden) return;
  const p = game.scene.spot(game.tipFor); if (!p) return;
  const { x, y } = game.scene.project(p), w = game.el.tip.offsetWidth, ht = game.el.tip.offsetHeight, up = y - ht - 34, top = innerWidth < 761 ? game.el.prompt.getBoundingClientRect().bottom : 0;
  game.el.tip.style.transform = `translate(${Math.round(Math.max(8, Math.min(innerWidth - w - 8, x - w / 2)))}px,${Math.round(up > top + 4 ? up : y + 30)}px)`;
}
