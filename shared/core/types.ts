// Tipos que comparten todas las modalidades: recursos, estado base, acciones y crónica.

export type Res = 'wood' | 'clay' | 'wool' | 'grain' | 'ore' | 'amber';
export type Bag = Record<Res, number>;
/** Coste parcial: solo los recursos que pide. */
export type Cost = Partial<Bag>;
export type Rand = () => number;
export type Level = 'easy' | 'normal';

/** Jugada que llega de un cliente. Los campos se validan en el motor con `must`, porque vienen de la red. */
export interface Action { type: string; [campo: string]: any }

/** Un suceso de la crónica; la interfaz lo usa para animar y narrar. */
export interface LogEntry { id: number; t: string; [campo: string]: any }

export interface TradeOffer {
  id: number; from: number; give: Bag; want: Bag;
  replies: Record<number, boolean | null>;
}

export interface Turn { p: number; n: number; offers?: number; wind?: boolean; played?: boolean }
export interface Setup { order: number[]; i: number; last: number | null }
export interface Dice { v: number[]; id: number; done: boolean }

export interface BasePlayer { name: string; hand: Bag }

/** Lo que tienen en común los estados de todas las modalidades. */
export interface GameState<P extends BasePlayer = BasePlayer> {
  mode: string; seed: number; target: number;
  players: P[];
  phase: string;
  setup: Setup; turn: Turn; dice: Dice | null;
  trade: TradeOffer | null; winner: number | null;
  log: LogEntry[]; seq: number;
}

/** Lo mínimo del estado para saber de quién es el turno; sirve con el estado y con una vista. */
export interface TurnRead { phase: string; setup: Setup; turn: Turn; trade: TradeOffer | null; players: unknown[] }

/** Jugador tal como lo ve otra persona: la mano y las cartas se ocultan. */
export type ViewPlayer<P extends BasePlayer> = Omit<P, 'hand'> & { hand?: Bag; handCount: number; points: number };

/** Lo que el motor de cada modalidad ofrece a la mesa. */
export interface Rules<S extends GameState = GameState, V = unknown> {
  createGame(opts: { players: string[]; seed: number; mode?: string; target?: number; rand?: Rand }): S;
  applyAction(state: S, p: number, action: Action, rand?: Rand): S;
  viewFor(state: S, p: number | null): V;
  botAction(view: any, p: number, level?: Level): Action | null;
}
