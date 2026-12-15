// Efectos sobre la partida: sonidos, avisos y recursos que vuelan del tablero a la mano.
// Cada efecto se apunta en game.fx y <FxLayer/> lo pinta; aquí solo se decide qué y cuándo.
import { play } from '../audio/sound.js';
import type { Bag, Res } from '../../../shared/core/types.ts';
import type { LogEvent, View } from '../types.ts';
import type { Game } from './controller.ts';

/** Las animaciones se omiten con movimiento reducido o con la pestaña oculta. */
export const skipMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.hidden;

const playerCard = (p: number) => document.querySelector('.players')?.children[p] as HTMLElement | undefined;

/** Sonido y avisos de un suceso. Lo propio de cada modalidad va en variant.effect. */
export function effect(game: Game, e: LogEvent, v: View) {
  const fx = { ...game.variant.sounds, build: 'build', raider: 'raider', playCard: 'card', buyCard: 'card', trade: 'trade', bankTrade: 'trade', offering: 'amber', bribe: 'amber', win: 'win' }[e.t as string];
  if (fx) play(fx);
  if (e.t === 'turn' && e.p === v.you) { play('turn'); banner(game, '¡Te toca!', 'turn'); }
  if (e.t === 'roll' || e.t === 'nudge') banner(game, String(game.variant.noSum ? e.v[0] : e.v[0] + e.v[1]), 'dice');
  if (e.t === 'seven') { banner(game, '¡Un 7!', 'alert'); shake(); }
  if (e.t === 'build' && e.p === v.you) banner(game, '¡Construido!', 'build');
  if (e.t === 'gain') { if (e.p === v.you) play('gain'); float(game, e.p, e.got); }
  game.variant.effect?.(game, e, v);
}

/** Sacude el tablero un momento (un golpe, un saqueo). */
export function shake() {
  if (skipMotion()) return;
  document.body.classList.remove('shake'); void document.body.offsetWidth; document.body.classList.add('shake');
  setTimeout(() => document.body.classList.remove('shake'), 600);
}

/** Lo ganado flota junto a la ficha del jugador. */
export function float(game: Game, p: number, got: Partial<Bag>) {
  const card = playerCard(p); if (!card) return;
  const r = card.getBoundingClientRect(), small = innerWidth < 760;
  game.addFx({ kind: 'gain', got, x: small ? r.left + 6 : r.right + 8, y: small ? r.bottom + 4 : r.top + 10 }, 1900);
}

/** «+1» junto a la ficha de quien suma puntos. */
export function scored(game: Game, p: number, n: number) {
  const card = playerCard(p); if (!card) return;
  const r = card.getBoundingClientRect(), small = innerWidth < 760;
  game.addFx({ kind: 'points', n, x: small ? r.left + r.width / 2 : r.right + 8, y: small ? r.bottom + 4 : r.top + r.height / 2 }, 1700);
}

/** Letrero grande en medio de la pantalla. Solo hay uno a la vez. */
export function banner(game: Game, text: string, tone = '') {
  game.fx = game.fx.filter(f => f.kind !== 'banner');
  game.addFx({ kind: 'banner', text, tone }, tone === 'dice' ? 1100 : 1500);
}

/** Un recurso sale volando de su casilla (`from`, en píxeles) a la mano de quien lo recibe. */
export function flyResource(game: Game, res: Res, from: { x: number; y: number }, player: number, delay: number) {
  const dest = (player === game.view.you ? document.querySelector(`.dock .res.r-${res}`) : playerCard(player))?.getBoundingClientRect();
  if (!dest) return;
  game.addFx({ kind: 'seed', res, from, to: { x: dest.left + dest.width / 2, y: dest.top + dest.height / 2 }, delay }, 1000 + delay * 90 + 200);
}
