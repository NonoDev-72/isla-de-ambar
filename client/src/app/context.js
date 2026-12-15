// Estado compartido de la aplicación: la escena, la partida en curso y la conexión.
import { h } from '../ui/index.js';

export const app = document.getElementById('app');
export const ctx = { scene: null, game: null, table: null, net: null, room: null };
export const COLOR_NAMES = ['Rojo', 'Azul', 'Marfil', 'Violeta'];

export const myName = () => localStorage.getItem('ambar.nombre') ?? '';
export const keepName = n => localStorage.setItem('ambar.nombre', n.trim());

/** Cierra la partida y la conexión actuales. */
export function stopAll() {
  ctx.game?.destroy(); ctx.game = null; ctx.table?.close(); ctx.table = null; ctx.room = null;
  if (ctx.net) { ctx.net.close(); ctx.net = null; }
}

/** Muestra una pantalla de menú sobre la isla que gira. */
export function screen(...kids) {
  ctx.scene.setMode('menu'); ctx.scene.clearChoice();
  app.replaceChildren(h('div.menu', kids));
}
export const back = fn => h('button.ghost.back', { onclick: fn }, 'Volver');
