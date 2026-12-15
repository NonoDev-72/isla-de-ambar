// Efectos sobre la partida: sonidos, avisos y recursos que vuelan del tablero a la mano.
import { h, icon, bagChips } from '../../ui/index.js';
import { play } from '../../audio/sound.js';

/** Sonido y avisos de un suceso. Lo propio de cada modalidad va en variant.effect. */
export function effect(game, e, v) {
  const fx = { ...game.variant.sounds, build: 'build', raider: 'raider', playCard: 'card', buyCard: 'card', trade: 'trade', bankTrade: 'trade', offering: 'amber', bribe: 'amber', win: 'win' }[e.t];
  if (fx) play(fx);
  if (e.t === 'turn' && e.p === v.you) { play('turn'); banner(game, '¡Te toca!'); }
  if (e.t === 'gain') { if (e.p === v.you) play('gain'); float(game, e.p, e.got); }
  game.variant.effect?.(game, e, v);
}

/** Lo ganado flota junto a la ficha del jugador. */
export function float(game, p, got) {
  const card = game.el.players.children[p]; if (!card) return;
  const r = card.getBoundingClientRect(), small = innerWidth < 760;
  const f = h('div.gain', bagChips(got));
  f.style.left = `${small ? r.left + 6 : r.right + 8}px`; f.style.top = `${small ? r.bottom + 4 : r.top + 10}px`;
  game.el.fly.append(f); setTimeout(() => f.remove(), 1900);
}

export function banner(game, text) { const b = h('div.banner', text); game.el.fly.append(b); setTimeout(() => b.remove(), 1500); }

/** Un recurso sale volando de su casilla (`from`, en píxeles) a la mano de quien lo recibe. */
export function flyResource(game, res, from, player, delay) {
  const dest = (player === game.view.you ? game.el.dock.querySelector(`.res.r-${res}`) : game.el.players.children[player])?.getBoundingClientRect();
  if (!dest) return;
  const f = h(`span.seed.r-${res}`, icon(res)); game.el.fly.append(f);
  const x = dest.left + dest.width / 2, y = dest.top + dest.height / 2;
  f.animate([{ transform: `translate(${from.x}px,${from.y}px) scale(.3)`, opacity: 0 }, { transform: `translate(${from.x}px,${from.y - 46}px) scale(1.25)`, opacity: 1, offset: 0.3 }, { transform: `translate(${x}px,${y}px) scale(.6)`, opacity: 0.9 }], { duration: 1000, delay: delay * 90, easing: 'cubic-bezier(.4,0,.3,1)', fill: 'both' }).onfinish = () => f.remove();
}

/** Las animaciones se omiten con movimiento reducido o con la pestaña oculta. */
export const skipMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.hidden;
