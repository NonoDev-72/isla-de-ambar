// Pantalla de partida. Es el controlador: guarda el estado, recibe las vistas del motor, las
// anima en orden y reparte el dibujado entre los componentes de components/.
// Lo que cambia de una modalidad a otra vive en un objeto «modalidad» (ver modes/README.md).
import { h, dialog } from '../ui/index.js';
import { play } from '../audio/sound.js';
import { waitingFor } from '../../../shared/core/turn.ts';
import { renderToolbar } from './components/toolbar.js';
import { buildChronicle, writeLog, addChatLine } from './components/chronicle.js';
import { renderPlayers } from './components/players.js';
import { renderPrompt, say, tick } from './components/prompt.js';
import { renderOffer } from './components/trade-offer.js';
import { renderDock } from './components/dock.js';
import { setTip, placeTip } from './components/tooltip.js';
import { effect } from './components/effects.js';
import { showWinner } from './dialogs/winner.js';

/** Huella del estado sin el plazo, que cambia solo; sirve para ignorar reenvíos idénticos. */
const fingerprint = v => JSON.stringify({ ...v, deadline: 0 });

export class GameScreen {
  /**
   * opts: { root, scene, act(p, acción), colors, hotseat, seatNote, online, onExit, onAgain, onChat }
   * variant: la modalidad (modes/index.js).
   */
  constructor(opts, variant) {
    Object.assign(this, opts);
    this.variant = variant;
    this.view = null; this.seen = 0; this.latest = 0; this.shown = ''; this.queue = []; this.busy = false; this.mode = null;
    this.chatOpen = innerWidth > 1100; this.unread = 0; this.offset = 0;
    this.guide = localStorage.getItem('ambar.guia') !== '0'; this.hint = null; this.tipFor = null;
    this.build();
    this.scene.onHover = i => setTip(this, i);
    this.scene.onFrame = () => placeTip(this);
    this.onKey = e => this.key(e);
    addEventListener('keydown', this.onKey);
    this.clock = setInterval(() => tick(this), 500);
  }
  destroy() {
    this.variant.detach?.(this);
    removeEventListener('keydown', this.onKey); clearInterval(this.clock);
    this.dead = true; this.scene.onHover = this.scene.onFrame = null; this.dockSize.disconnect(); setTip(this, null); this.modal?.close(); this.winModal?.close(); this.scene.clearChoice(); this.root.replaceChildren();
  }

  build() {
    this.el = {
      players: h('section.players', { 'aria-label': 'Jugadores' }),
      prompt: h('section.prompt', { 'aria-live': 'polite' }),
      tools: h('nav.tools', { 'aria-label': 'Opciones' }),
      log: h('div.log', { tabindex: 0, 'aria-label': 'Crónica de la partida' }),
      side: null, table: h('section.offer'), dock: h('section.dock', { 'aria-label': 'Tu mano y acciones' }), fly: h('div.fly', { 'aria-hidden': 'true' }), tip: h('div.tip', { hidden: true, role: 'status' }),
    };
    this.el.side = buildChronicle(this);
    this.root.replaceChildren(h('div.game', this.el.players, this.el.prompt, this.el.tools, this.el.side, this.el.table, this.el.dock, this.el.tip, this.el.fly));
    // los paneles flotantes se apoyan sobre la mano, cuya altura cambia con las cartas
    this.dockSize = new ResizeObserver(() => { for (const k of ['dock', 'prompt']) this.root.style.setProperty(`--${k}`, `${this.el[k].offsetHeight}px`); });
    this.dockSize.observe(this.el.dock); this.dockSize.observe(this.el.prompt);
    renderToolbar(this);
  }

  // ---------------------------------------------------------------- llegada de estados
  push(view, now) {
    if (now) this.offset = now - Date.now();
    const id = view.log.at(-1)?.id ?? 0, same = this.view && view.seed === this.view.seed;
    if (same && id < this.latest) return; // llegó fuera de orden: ya se ha visto algo más reciente
    if (same && id === this.latest && !this.queue.length && this.view.you === view.you && fingerprint(view) === this.shown) { this.view.deadline = view.deadline; return; } // nada ha cambiado
    this.latest = id;
    this.queue.push(view);
    this.drain();
  }
  async drain() {
    if (this.busy) return;
    this.busy = true;
    try { while (this.queue.length && !this.dead) await this.take(this.queue.shift()); } finally { this.busy = false; }
  }
  async take(v) {
    const first = !this.view, swapped = !first && this.view.you !== v.you;
    const news = first ? [] : v.log.filter(e => e.id > this.seen);
    if (first) { this.syncBoard(v); if (v.dice) this.scene.setDice(v.dice.v); v.log.forEach(e => writeLog(this, e, v)); }
    this.seen = v.log.at(-1)?.id ?? 0;
    if (swapped) { this.modal?.close(); this.mode = null; }
    const late = this.queue.length > 4; // si se acumulan jugadas, no esperes a las animaciones
    for (const e of news) {
      if (e.t === 'roll' || e.t === 'nudge') {
        play('dice');
        say(this, e.t === 'roll' ? `${this.who(v, e.p)} ${e.p === v.you ? 'tiras' : 'tira'} los dados…` : `${this.who(v, e.p)} ${e.p === v.you ? 'pules' : 'pule'} el destino…`);
        if (late) this.scene.setDice(e.v); else await this.scene.rollDice(e.v);
        if (this.dead) return;
      }
      writeLog(this, e, v);
    }
    this.view = v; this.hint = null; this.shown = fingerprint(v);
    if (news.some(e => e.t === 'turn' || e.t === 'roll') && v.phase !== 'raider') this.mode = null;
    this.syncBoard(v);
    this.render();
    this.variant.reap(this, v, news, late);
    for (const e of news) effect(this, e, v);
  }
  syncBoard(v) { this.variant.syncBoard(this, v); }

  // ---------------------------------------------------------------- estado y acciones
  who(v, p) { return p === v.you ? 'Tú' : v.players[p].name; }
  get mine() { return waitingFor(this.view).includes(this.view.you); }
  get hand() { return this.view.players[this.view.you].hand; }
  do(action) { this.mode = null; this.act(this.view.you, action); }
  setMode(m) { this.hint = null; this.mode = this.mode && m && this.mode.kind === m.kind && !m.card ? null : m; this.render(); }
  /** Abre un diálogo y cierra el anterior. */
  open(...args) { this.modal?.close(); const m = this.modal = dialog(...args); return m; }

  renderPlayers() { renderPlayers(this); }

  render() {
    const key = document.activeElement?.dataset?.k;
    renderPlayers(this); renderPrompt(this); renderOffer(this); renderDock(this); this.variant.renderTargets(this);
    if (key) this.root.querySelector(`[data-k="${key}"]`)?.focus({ preventScroll: true });
    if (this.view.phase === 'over' && !this.winModal) showWinner(this);
  }

  chat(msg) { addChatLine(this, msg); }
  key(e) {
    if (e.target.closest?.('input,select,dialog,button')) { if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return; if (e.target.closest('input,select,dialog')) return; }
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { this.scene.step(e.key === 'ArrowRight' ? 1 : -1); document.activeElement?.blur(); }
    else if (e.key === 'Enter') this.scene.confirm();
    else if (e.key === 'Escape' && this.mode) this.setMode(null);
  }
}
