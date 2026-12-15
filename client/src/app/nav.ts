// Qué pantalla se ve. Las pantallas de menú se dibujan sobre la isla que gira; la partida, sobre el tablero.
import { createStore } from '../ui/store.ts';
import type { Game } from '../game/controller.ts';
import { ctx } from './context.ts';

/* eslint-disable @typescript-eslint/no-explicit-any */
export type Screen =
  | { name: 'home' }
  | { name: 'localSetup' }
  | { name: 'onlineMenu'; code: string }
  | { name: 'lobby'; room: any; net: any; onLeave: () => void }
  | { name: 'game'; game: Game }
  | { name: 'nogl' };

export const nav = createStore<Screen>({ name: 'home' });

/** Muestra una pantalla de menú sobre la isla que gira. */
export function showMenu(s: Exclude<Screen, { name: 'game' }>) {
  ctx.scene?.setMode('menu'); ctx.scene?.clearChoice();
  nav.set(s);
}
