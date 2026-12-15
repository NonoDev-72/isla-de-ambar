// Tipos de la interfaz. La vista que llega del motor es distinta en cada modalidad (IslandView o
// TidesView), y las modalidades acceden a campos propios, así que aquí se trata como `any`.
import type { ReactNode } from 'react';
import type { Action, Bag, Cost, Res } from '../../shared/core/types.ts';
import type { Game } from './game/controller.ts';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type View = any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type LogEvent = any;

/** Modo de selección en el tablero: qué pieza se está colocando. */
export interface Mode { kind: string; card?: boolean; ship?: number }
/** Pista que el bot propone al jugador. */
export interface Hint { text: string; run?: () => void; label?: string }
/** Elemento del tablero bajo el puntero. */
export interface Spot { type: string; id: number }

export interface HelpEntry { title: string; icon: string; lead?: string; what: string; how: string[]; tip: string }

/** `action(clave, etiqueta, coste, motivo, ejecutar, listo)`: tarjeta de acción de la mano. */
export type MakeAction = (k: string, label: string, cost: Cost | null | undefined, why: string, run: () => void, ready?: string) => ReactNode;
/** Botón de las acciones del aviso de turno. */
export type PromptButton = (k: string, text: string, onClick: () => void, cls?: string) => ReactNode;
export interface Situation { text: string; extra: ReactNode[]; at?: number; names: string[] }
export type Row = (ic: string, name: string, val: string | number, note: string) => ReactNode;

/** Lo que una modalidad aporta a la pantalla de partida (ver modes/README.md). */
export interface Variant {
  help: Record<string, HelpEntry>;
  noSum: boolean;
  sounds: Record<string, string>;
  resources(view: View): readonly Res[];
  costOf(view: View, key: string): Cost | undefined;
  rate(game: Game, res: Res): number;
  bot(view: View): Action | null;
  showRules(view?: View): void;
  showCosts(view?: View): void;
  syncBoard(game: Game, view: View): void;
  detach?(game: Game): void;
  reap(game: Game, view: View, news: LogEvent[], late: boolean): void;
  effect?(game: Game, e: LogEvent, view: View): void;
  logLines(e: LogEvent, N: (p: number) => ReactNode, view: View): Record<string, () => ReactNode[] | null>;
  topic(game: Game): string;
  badge?(game: Game): ReactNode;
  situation(game: Game, view: View, btn: PromptButton, ctx: { me: number; cur: number; name: string; sum: number | null }): Situation;
  stats(game: Game, p: View, i: number, view: View): ReactNode;
  playerFacts(game: Game, i: number, row: Row): ReactNode;
  tally(game: Game, i: number): Record<string, number>;
  sources(game: Game, res: Res): ReactNode;
  uses(game: Game, res: Res): string[];
  actions(game: Game, action: MakeAction, free: boolean): ReactNode;
  cards?(game: Game, free: boolean): ReactNode;
  renderTargets(game: Game): void;
  describe(game: Game, a: Action): string | undefined;
  hint(game: Game, a: Action): { mode: Mode | null; spot?: number | null };
  tipContent(game: Game, spot: Spot): ReactNode;
}

export type { Bag };
