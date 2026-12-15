// Estado compartido de la aplicación: la escena, la partida en curso y la conexión.
import type { Table } from '../../../shared/table.ts';
import type { Game } from '../game/controller.ts';

/* eslint-disable @typescript-eslint/no-explicit-any */
export const ctx = { scene: null as any, game: null as Game | null, table: null as Table | null, net: null as any, room: null as any };
export const COLOR_NAMES = ['Rojo', 'Azul', 'Marfil', 'Violeta'];

export const myName = () => localStorage.getItem('ambar.nombre') ?? '';
export const keepName = (n: string) => localStorage.setItem('ambar.nombre', n.trim());

/** Cierra la partida y la conexión actuales. */
export function stopAll() {
  ctx.game?.destroy(); ctx.game = null; ctx.table?.close(); ctx.table = null; ctx.room = null;
  if (ctx.net) { ctx.net.close(); ctx.net = null; }
}
