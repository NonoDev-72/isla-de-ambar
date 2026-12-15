// Conexiones WebSocket: límite de mensajes, latido y reparto de cada mensaje a su manejador.
import { WebSocketServer } from 'ws';
import { must, isUserFacing } from './errors.ts';
import { send } from './rooms.ts';
import type { Hub } from './rooms.ts';
import type { Server } from 'node:http';
import type { ClientMessage, LobbyHandlers, SeatedHandlers } from './types.ts';

export function attachSockets(server: Server, { hub, lobby, seated }: { hub: Hub; lobby: LobbyHandlers; seated: SeatedHandlers }) {
  const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 4096 });
  wss.on('connection', ws => {
    ws.ctx = null; ws.alive = true;
    let budget = 40, last = Date.now();
    ws.on('pong', () => { ws.alive = true; });
    ws.on('error', () => {});
    ws.on('message', raw => {
      const now = Date.now(); // límite: ráfagas de 40 mensajes, 10 por segundo sostenidos
      budget = Math.min(40, budget + (now - last) / 100); last = now;
      if (--budget < 0) { ws.close(1008, 'Demasiados mensajes'); return; }
      let m: ClientMessage;
      try { m = JSON.parse(raw.toString()); } catch { return; }
      if (!m || typeof m !== 'object') return;
      try {
        if (Object.hasOwn(lobby, m.t)) { must(!ws.ctx, 'Ya estás en una sala.'); lobby[m.t](ws, m); }
        else if (Object.hasOwn(seated, m.t)) { must(ws.ctx, 'No estás en ninguna sala.'); seated[m.t](ws.ctx.room, ws.ctx.seat, m, ws); }
      } catch (err) {
        if (isUserFacing(err)) send(ws, { t: 'error', msg: (err as Error).message });
        else { console.error(err); send(ws, { t: 'error', msg: 'Algo ha fallado en el servidor.' }); }
      }
    });
    ws.on('close', () => { if (ws.ctx) { const { room, seat } = ws.ctx; ws.ctx = null; if (seat.ws === ws) hub.drop(room, seat); } });
  });
  const beat = setInterval(() => wss.clients.forEach(ws => {
    if (!ws.alive) { ws.terminate(); return; }
    ws.alive = false; ws.ping();
  }), 15_000);
  server.on('close', () => clearInterval(beat));
  return wss;
}
