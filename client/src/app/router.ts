// Las pantallas se llaman entre sí (el menú abre la partida, la partida vuelve al menú).
// Para no crear importaciones circulares, cada pantalla se registra aquí al arrancar (main.tsx).
import type { Action } from '../../../shared/core/types.ts';

export interface LocalOptions {
  seats: { name: string; kind: 'human' | 'bot'; level?: string; color?: number }[];
  mode: string; target: number;
  state?: { phase: string; mode: string; target: number } | null;
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
export interface Go {
  home(): void;
  localSetup(): void;
  playLocal(o: LocalOptions | Any): void;
  onlineMenu(code?: string): void;
  connect(first: { t: string; [k: string]: Any } | null, seat?: { code: string; token: string } | null): void;
}
export const go = {} as Go;
export type { Action };
