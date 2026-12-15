// Una mesa de juego: estado + asientos + bots. La usan el navegador (local) y el
// servidor (online), de modo que ambos modos comparten exactamente el mismo flujo.

import { waitingFor } from './core/turn.ts';
import { rulesFor } from './modes/index.ts';
import type { Action, GameState, Level, Rand, Rules } from './core/types.ts';

const PACE: Record<string, number> = { roll: 700, fate: 1900, setup: 650, reply: 800, endTurn: 900, main: 1000, raider: 1500 };

export interface Seat { name: string; kind: 'human' | 'bot'; level?: Level; away?: boolean }

export interface TableOptions {
  seats: Seat[]; seed: number; mode?: string; target?: number; rand?: Rand;
  /** Segundos por decisión humana (0 = sin límite). */
  turnLimit?: number; speed?: number;
  /** Partida guardada que se retoma. */
  state?: GameState | null;
  onChange?: (table: Table) => void;
}

export class Table {
  seats: Seat[];
  rand: Rand;
  turnLimit: number;
  speed: number;
  onChange?: (table: Table) => void;
  rules: Rules<any, any>;
  state: GameState;
  timers = new Map<number, ReturnType<typeof setTimeout>>();
  deadline: number | null = null;
  closed = false;

  constructor({ seats, seed, mode, target, rand = Math.random, turnLimit = 0, speed = 1, state = null, onChange }: TableOptions) {
    this.seats = seats; this.rand = rand; this.turnLimit = turnLimit; this.speed = speed; this.onChange = onChange;
    this.rules = rulesFor(state?.mode ?? mode);
    this.state = state ?? this.rules.createGame({ players: seats.map(s => s.name), seed, mode, target, rand });
  }

  start() { this.schedule(); this.onChange?.(this); }
  view(p: number | null) { return { ...this.rules.viewFor(this.state, p), deadline: this.deadline }; }

  act(p: number, action: Action) {
    if (this.closed) return;
    this.state = this.rules.applyAction(this.state, p, action, this.rand);
    this.schedule();
    this.onChange?.(this);
  }

  isAuto(p: number): boolean { return this.seats[p].kind === 'bot' || !!this.seats[p].away; }

  /** Programa la siguiente jugada de bots, ausentes y personas sin tiempo. */
  schedule() {
    for (const t of this.timers.values()) clearTimeout(t);
    this.timers.clear();
    this.deadline = null;
    if (this.closed) return;
    const s = this.state, n = this.seats.length;
    waitingFor(s).forEach((p, i) => {
      let ms: number;
      if (this.isAuto(p)) {
        ms = ((s.trade ? PACE.reply : PACE[s.phase] ?? 900) + i * 250 + ((p * 137) % n) * 40) * this.speed;
      } else if (this.turnLimit) {
        ms = this.turnLimit * 1000;
        this.deadline = Date.now() + ms;
      } else return;
      this.timers.set(p, setTimeout(() => this.autoplay(p), ms));
    });
  }

  autoplay(p: number) {
    if (this.closed || !waitingFor(this.state).includes(p)) return;
    const timedOut = !this.isAuto(p);
    let action: Action | null;
    if (timedOut && this.state.phase === 'main' && !this.state.trade) action = { type: 'endTurn' }; // no construye por ti
    else action = this.rules.botAction(this.rules.viewFor(this.state, p), p, this.seats[p].level);
    try {
      this.act(p, action as Action); // si el bot no devuelve jugada, el motor la rechaza y entra la red de seguridad
    } catch (err) { // red de seguridad: un bot nunca debe bloquear la mesa
      console.error('Jugada automática rechazada:', (err as Error).message, JSON.stringify(action));
      const pass = this.state.trade?.from === p ? { type: 'closeTrade' } : { type: 'endTurn' };
      if (this.state.phase === 'main') this.act(p, pass);
    }
  }

  close() { this.closed = true; for (const t of this.timers.values()) clearTimeout(t); this.timers.clear(); }
}
