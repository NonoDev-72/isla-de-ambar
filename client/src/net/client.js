// Conexión con el servidor de partidas, con reconexión automática al mismo asiento.
const KEY = 'ambar.sala';
const read = store => { try { return JSON.parse(store.getItem(KEY)); } catch { return null; } };

export class Net {
  constructor(on) { this.on = on; this.queue = []; this.tries = 0; this.seat = read(sessionStorage); }
  /** Sala guardada: la de esta pestaña, o la última de este navegador. */
  static saved() { return read(sessionStorage) ?? read(localStorage); }
  static savedHere() { return read(sessionStorage); }
  static forget() { sessionStorage.removeItem(KEY); localStorage.removeItem(KEY); }

  open(first) {
    this.closed = false;
    const ws = this.ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
    ws.onopen = () => {
      this.tries = 0; this.on.online?.(true);
      if (this.seat) this.send({ t: 'rejoin', ...this.seat }); else if (first) this.send(first);
    };
    ws.onmessage = e => {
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
  send(m) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(m)); }
  leave() { this.send({ t: 'leave' }); Net.forget(); this.close(); }
  close() { this.closed = true; this.ws?.close(); }
}
