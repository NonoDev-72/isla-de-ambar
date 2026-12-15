// Conexión con el servidor de partidas, con reconexión automática al mismo asiento.
// Al bloquear el móvil o cambiar de pestaña la conexión puede morir sin avisar: por eso hay un
// latido (ping/pong) y, al volver a la pestaña, se reconecta o se pide el estado actual.
const BEAT_MS = 10_000, DEAD_MS = 25_000;
const KEY = 'ambar.sala';
const read = store => { try { return JSON.parse(store.getItem(KEY)); } catch { return null; } };

export class Net {
  constructor(on) {
    this.on = on; this.queue = []; this.tries = 0; this.seat = read(sessionStorage); this.lastRx = Date.now();
    this.wake = () => { if (!document.hidden) this.resync(); };
    document.addEventListener('visibilitychange', this.wake); addEventListener('online', this.wake); addEventListener('pageshow', this.wake);
    this.beat = setInterval(() => this.check(), BEAT_MS);
  }
  /** Sala guardada: la de esta pestaña, o la última de este navegador. */
  static saved() { return read(sessionStorage) ?? read(localStorage); }
  static savedHere() { return read(sessionStorage); }
  static forget() { sessionStorage.removeItem(KEY); localStorage.removeItem(KEY); }

  open(first) {
    this.closed = false;
    const ws = this.ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
    ws.onopen = () => {
      this.tries = 0; this.lastRx = Date.now(); this.on.online?.(true);
      if (this.seat) this.send({ t: 'rejoin', ...this.seat }); else if (first) this.send(first);
    };
    ws.onmessage = e => {
      if (ws !== this.ws) return; // un socket antiguo ya no cuenta
      this.lastRx = Date.now();
      const m = JSON.parse(e.data);
      if (m.t === 'seat') {
        this.seat = { code: m.code, token: m.token };
        sessionStorage.setItem(KEY, JSON.stringify(this.seat)); localStorage.setItem(KEY, JSON.stringify(this.seat));
      }
      if (m.t === 'gone') { Net.forget(); this.close(); }
      if (m.t === 'replaced') { sessionStorage.removeItem(KEY); this.close(); }
      if (m.t === 'error' && !this.seat) this.close();
      this.on[m.t]?.(m);
    };
    ws.onclose = () => {
      if (this.closed || ws !== this.ws) return;
      if (!this.seat) { this.close(); this.on.error?.({ msg: 'No se puede conectar con el servidor de partidas.' }); return; }
      this.on.online?.(false);
      setTimeout(() => { if (!this.closed) this.open(); }, Math.min(8000, 500 * 2 ** this.tries++));
    };
  }
  rejoin(seat) { this.seat = seat; this.open(); }
  /** Devuelve false si no había conexión: la jugada no ha llegado. */
  send(m) {
    if (this.ws?.readyState === 1) { this.ws.send(JSON.stringify(m)); return true; }
    if (this.ws?.readyState !== 0) { this.on.online?.(false); this.reconnect(); } // 0 = ya está conectando
    return false;
  }
  /** Latido: si el servidor lleva demasiado callado, la conexión está muerta aunque no lo parezca. */
  check() {
    if (this.closed || !this.seat || document.hidden) return;
    if (Date.now() - this.lastRx > DEAD_MS) { this.on.online?.(false); this.reconnect(); } else if (this.ws?.readyState === 1) this.ws.send(JSON.stringify({ t: 'ping' }));
  }
  /** Al volver a la pestaña: reconecta si hace falta o pide el estado actual para comprobarlo. */
  resync() {
    if (this.closed || !this.seat) return;
    if (this.ws?.readyState === 1 && Date.now() - this.lastRx < DEAD_MS) this.ws.send(JSON.stringify({ t: 'sync' })); else this.reconnect();
  }
  /** Descarta el socket actual y abre otro ya, sin esperar a la cuenta atrás. */
  reconnect() {
    if (this.closed || this.reopening) return;
    this.reopening = true; this.tries = 0;
    const old = this.ws; if (old) { old.onclose = null; old.onmessage = null; try { old.close(); } catch { /* ya estaba cerrado */ } }
    setTimeout(() => { this.reopening = false; if (!this.closed) this.open(); }, 300);
  }
  leave() { this.send({ t: 'leave' }); Net.forget(); this.close(); }
  close() {
    this.closed = true; clearInterval(this.beat);
    document.removeEventListener('visibilitychange', this.wake); removeEventListener('online', this.wake); removeEventListener('pageshow', this.wake);
    this.ws?.close();
  }
}
