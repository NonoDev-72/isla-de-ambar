// Mensajes de quien aún no está sentado: crear sala, entrar y volver a un asiento.
import { must } from '../errors.js';
import { send, MAX_ROOMS } from '../rooms.js';

export const lobbyMessages = hub => ({
  create(ws, m) {
    must(hub.rooms.size < MAX_ROOMS, 'El servidor está lleno. Prueba dentro de un rato.');
    const room = { code: hub.newCode(), seats: [], host: null, table: null, options: { mode: 'amber', target: 12, turnLimit: 90 }, emptyTimer: null };
    hub.rooms.set(room.code, room);
    room.host = hub.sit(room, ws, m.name);
    hub.tellRoom(room);
  },
  join(ws, m) {
    const room = hub.rooms.get(String(m.code ?? '').toUpperCase().trim());
    must(room, 'No hay ninguna sala con ese código.');
    must(!room.table, 'Esa partida ya ha empezado.');
    must(room.seats.length < 4, 'La sala está completa.');
    hub.sit(room, ws, m.name);
    hub.tellRoom(room);
  },
  rejoin(ws, m) {
    const room = hub.rooms.get(String(m.code ?? ''));
    const seat = room && typeof m.token === 'string' && room.seats.find(s => s.token === m.token);
    if (!seat) { send(ws, { t: 'gone' }); return; }
    hub.attach(room, seat, ws);
    hub.tellRoom(room);
    if (room.table) send(ws, { t: 'state', now: Date.now(), view: room.table.view(room.seats.indexOf(seat)) });
  },
});
