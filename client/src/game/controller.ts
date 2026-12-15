// Controlador de la partida. Guarda el estado, recibe las vistas del motor, las anima en orden y
// avisa a los componentes de React cuando algo cambia (useGame). No dibuja nada: eso lo hacen
// los componentes de game/. Lo que cambia entre modalidades vive en un objeto «variante».
import type { ReactNode } from 'react';
import { play } from '../audio/sound.js';
import { waitingFor } from '../../../shared/core/turn.ts';
import type { Action, Bag, Res } from '../../../shared/core/types.ts';
import { toast } from '../ui/toast.tsx';
import { openDialog, type DialogHandle, type DialogOptions } from '../ui/dialog.tsx';
import type { Hint, LogEvent, Mode, Spot, Variant, View } from '../types.ts';
import { effect, scored, skipMotion } from './effects.ts';
import { logLine, chatLine, type Line } from './log-lines.tsx';
import { showWinner } from './dialogs/Winner.tsx';

/** Efecto visual temporal sobre el tablero (ver <FxLayer/>). */
export type Fx = { id?: number } & (
  | { kind: 'gain'; got: Partial<Bag>; x: number; y: number }
  | { kind: 'points'; n: number; x: number; y: number }
  | { kind: 'banner'; text: string; tone: string }
  | { kind: 'seed'; res: Res; from: { x: number; y: number }; to: { x: number; y: number }; delay: number });

export interface GameOptions {
  scene: any; // la escena 3D (scene/Scene.js)
  act: (p: number, action: Action) => void;
  colors: (i: number) => number;
  hotseat?: boolean;
  seatNote?: (i: number) => string;
  onChat?: (text: string) => void;
  onExit: (force?: boolean) => void;
  onAgain?: (() => void) | null;
}

type NewFx = Fx extends infer T ? (T extends unknown ? Omit<T, 'id'> : never) : never;

/** Huella del estado sin el plazo, que cambia solo; sirve para ignorar reenvíos idénticos. */
const fingerprint = (v: View) => JSON.stringify({ ...v, deadline: 0 });
let fxId = 0;

export class Game {
  scene: any; act!: GameOptions['act']; colors!: GameOptions['colors']; hotseat?: boolean; seatNote?: GameOptions['seatNote'];
  onChat?: GameOptions['onChat']; onExit!: GameOptions['onExit']; onAgain?: GameOptions['onAgain'];
  variant: Variant;
  view: View | null = null;
  seen = 0; latest = 0; shown = ''; queue: View[] = []; busy = false; dead = false;
  mode: Mode | null = null; hint: Hint | null = null; tipFor: Spot | null = null;
  chatOpen = innerWidth > 1100; unread = 0; offset = 0;
  guide = localStorage.getItem('ambar.guia') !== '0';
  lines: Line[] = []; fx: Fx[] = [];
  modal: DialogHandle | null = null; winModal: DialogHandle | null = null;
  lastHand: { you: number; hand: Bag } | null = null;
  private rev = 0;
  private subs = new Set<() => void>();
  private onKey = (e: KeyboardEvent) => this.key(e);

  constructor(opts: GameOptions, variant: Variant) {
    Object.assign(this, opts);
    this.scene = opts.scene; this.variant = variant;
    this.scene.onHover = (i: Spot | null) => this.setTip(i);
    addEventListener('keydown', this.onKey);
  }

  // ---------------------------------------------------------------- suscripción (React)
  subscribe = (f: () => void) => { this.subs.add(f); return () => { this.subs.delete(f); }; };
  snapshot = () => this.rev;
  /** Avisa a los componentes de que algo ha cambiado. */
  emit() { this.rev++; this.subs.forEach(f => f()); }

  destroy() {
    this.variant.detach?.(this);
    removeEventListener('keydown', this.onKey);
    this.dead = true; this.scene.onHover = this.scene.onFrame = null;
    this.modal?.close(); this.winModal?.close(); this.scene.clearChoice(); this.subs.clear();
  }

  // ---------------------------------------------------------------- llegada de estados
  push(view: View, now?: number) {
    if (now) this.offset = now - Date.now();
    const id = view.log.at(-1)?.id ?? 0, same = this.view && view.seed === this.view.seed;
    if (same && id < this.latest) return; // llegó fuera de orden: ya se ha visto algo más reciente
    if (same && id === this.latest && !this.queue.length && this.view!.you === view.you && fingerprint(view) === this.shown) { this.view!.deadline = view.deadline; return; } // nada ha cambiado
    this.latest = id;
    this.queue.push(view);
    this.drain();
  }
  private async drain() {
    if (this.busy) return;
    this.busy = true;
    try { while (this.queue.length && !this.dead) await this.take(this.queue.shift()!); } finally { this.busy = false; }
  }
  private async take(v: View) {
    const prev = this.view, first = !prev, swapped = !first && prev.you !== v.you;
    const news: LogEvent[] = first ? [] : v.log.filter((e: LogEvent) => e.id > this.seen);
    if (first) { this.syncBoard(v); if (v.dice) this.scene.setDice(v.dice.v); v.log.forEach((e: LogEvent) => this.write(e, v)); }
    this.seen = v.log.at(-1)?.id ?? 0;
    if (swapped) { this.modal?.close(); this.mode = null; }
    const late = this.queue.length > 4; // si se acumulan jugadas, no esperes a las animaciones
    for (const e of news) {
      if (e.t === 'roll' || e.t === 'nudge') {
        play('dice');
        this.say(`${this.who(v, e.p)} ${e.p === v.you ? (e.t === 'roll' ? 'tiras' : 'pules') : (e.t === 'roll' ? 'tira' : 'pule')} ${e.t === 'roll' ? 'los dados…' : 'el destino…'}`);
        if (late) this.scene.setDice(e.v); else await this.scene.rollDice(e.v);
        if (this.dead) return;
      }
      this.write(e, v);
    }
    this.view = v; this.hint = null; this.shown = fingerprint(v); this.saying = null;
    if (news.some(e => e.t === 'turn' || e.t === 'roll') && v.phase !== 'raider') this.mode = null;
    this.syncBoard(v);
    this.render();
    this.variant.reap(this, v, news, late);
    for (const e of news) effect(this, e, v);
    if (prev && !swapped && !skipMotion()) v.players.forEach((p: View, i: number) => { const d = p.points - prev.players[i].points; if (d > 0) scored(this, i, d); });
  }
  syncBoard(v: View) { this.variant.syncBoard(this, v); }

  // ---------------------------------------------------------------- texto del aviso y crónica
  /** Texto provisional del aviso mientras ruedan los dados. */
  saying: string | null = null;
  say(text: string) { this.saying = text; this.emit(); }
  private write(e: LogEvent, v: View) {
    const line = logLine(this, e, v);
    if (line) { this.lines = [...this.lines, line].slice(-120); this.emit(); }
  }
  /** Mensaje de chat de otra persona. */
  chat(msg: { from: number; text: string }) {
    this.lines = [...this.lines, chatLine(this, msg)].slice(-120);
    if (!this.chatOpen) { this.unread++; toast(`${this.view.players[msg.from].name}: ${msg.text}`); }
    this.emit();
  }

  // ---------------------------------------------------------------- estado y acciones
  who(v: View, p: number) { return p === v.you ? 'Tú' : v.players[p].name; }
  get mine() { return waitingFor(this.view).includes(this.view.you); }
  get hand(): Bag { return this.view.players[this.view.you].hand; }
  do(action: Action) { this.mode = null; this.act(this.view.you, action); }
  setMode(m: Mode | null) { this.hint = null; this.mode = this.mode && m && this.mode.kind === m.kind && !m.card ? null : m; this.render(); }
  /** Abre un diálogo y cierra el anterior. */
  open(title: string, build: (close: () => void) => ReactNode, opts?: DialogOptions) { this.modal?.close(); return this.modal = openDialog(title, build, opts); }

  /** Vuelve a pintar: sincroniza los sitios elegibles del tablero y avisa a los componentes. */
  render() {
    this.variant.renderTargets(this);
    this.emit();
    if (this.view.phase === 'over' && !this.winModal) this.winModal = showWinner(this);
  }
  /** Para cambios que solo afectan a la interfaz (ausencias, guía, crónica abierta). */
  refresh() { this.emit(); }

  // ---------------------------------------------------------------- efectos temporales
  addFx(fx: NewFx, ms: number) {
    const item = { ...fx, id: ++fxId } as Fx;
    this.fx = [...this.fx, item]; this.emit();
    setTimeout(() => { this.fx = this.fx.filter(f => f !== item); if (!this.dead) this.emit(); }, ms);
  }

  // ---------------------------------------------------------------- etiqueta del tablero
  setTip(i: Spot | null) {
    const same = i && this.tipFor && i.type === this.tipFor.type && i.id === this.tipFor.id;
    if (same || (!i && !this.tipFor)) return;
    this.tipFor = i; this.emit();
  }

  private key(e: KeyboardEvent) {
    const t = e.target as HTMLElement | null;
    if (t?.closest?.('input,select,dialog,button')) { if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return; if (t.closest('input,select,dialog')) return; }
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { this.scene.step(e.key === 'ArrowRight' ? 1 : -1); (document.activeElement as HTMLElement | null)?.blur(); }
    else if (e.key === 'Enter') this.scene.confirm();
    else if (e.key === 'Escape' && this.mode) this.setMode(null);
  }
}

/** Hook: vuelve a pintar el componente cuando la partida cambia. */
export { useGame } from './useGame.ts';
