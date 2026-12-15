// Mensajes de quien aún no está sentado: crear sala, entrar y volver a un asiento.
import { must } from '../errors.ts';
import { send, MAX_ROOMS } from '../rooms.ts';
import type { ClientMessage, LobbyHandlers, Room } from '../types.ts';
import type { WebSocket } from 'ws';
import type { Hub } from '../rooms.ts';

export const lobbyMessages = (hub: Hub): LobbyHandlers => ({
  create(ws: WebSocket, m: ClientMessage) {
    must(hub.rooms.size < MAX_ROOMS, 'El servidor está lleno. Prueba dentro de un rato.');
    const room: Room = { code: hub.newCode(), seats: [], host: null, table: null, options: { mode: 'amber', target: 12, turnLimit: 90 }, emptyTimer: null };
    hub.rooms.set(room.code, room);
    room.host = hub.sit(room, ws, m.name);
    hub.tellRoom(room);
  },
  join(ws: WebSocket, m: ClientMessage) {
    const room = hub.rooms.get(String(m.code ?? '').toUpperCase().trim());
    must(room, 'No hay ninguna sala con ese código.');
    must(!room.table, 'Esa partida ya ha empezado.');
    must(room.seats.length < 4, 'La sala está completa.');
    hub.sit(room, ws, m.name);
    hub.tellRoom(room);
  },
  rejoin(ws: WebSocket, m: ClientMessage) {
    const room = hub.rooms.get(String(m.code ?? ''));
    const seat = room && typeof m.token === 'string' && room.seats.find(s => s.token === m.token);
    if (!seat) { send(ws, { t: 'gone' }); return; }
    hub.attach(room!, seat, ws);
    hub.tellRoom(room!);
    hub.tellSeat(room!, seat);
  },
});
