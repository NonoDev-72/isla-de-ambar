// Salas y asientos: crear, sentar, reconectar y cerrar. No conoce las reglas del juego.
import { randomBytes, randomInt } from 'node:crypto';
import { cleanName } from './errors.ts';
import type { Room, ServerSeat } from './types.ts';
import type { WebSocket } from 'ws';

const COLORS = 4, EMPTY_MS = 10 * 60_000;
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // sin letras que se confundan
export const MAX_ROOMS = 500;

export const send = (ws: WebSocket | null | undefined, msg: unknown): void => { if (ws?.readyState === 1) ws.send(JSON.stringify(msg)); };
export const humans = (room: Room) => room.seats.filter(s => s.kind === 'human');

export function createRooms({ awayMs }: { awayMs: number }) {
  const rooms = new Map<string, Room>();

  function roomInfo(room: Room, seat: ServerSeat) {
    return {
      t: 'room', code: room.code, you: room.seats.indexOf(seat), host: room.seats.indexOf(room.host!),
      options: room.options, playing: !!room.table,
      seats: room.seats.map(s => ({ name: s.name, kind: s.kind, level: s.level, online: s.kind === 'bot' || !!s.ws, color: s.color })),
    };
  }
  const tellRoom = (room: Room) => humans(room).forEach(s => send(s.ws, roomInfo(room, s)));
  /** Estado actual de la sala (y de la partida, si la hay) solo para este asiento. */
  const tellSeat = (room: Room, seat: ServerSeat) => {
    send(seat.ws, roomInfo(room, seat));
    if (room.table) send(seat.ws, { t: 'state', now: Date.now(), view: room.table.view(room.seats.indexOf(seat)) });
  };
  const tellState = (room: Room) => humans(room).forEach(s => send(s.ws, { t: 'state', now: Date.now(), view: room.table!.view(room.seats.indexOf(s)) }));

  function newCode() {
    for (;;) {
      const code = [...Array(5)].map(() => ALPHABET[randomInt(ALPHABET.length)]).join('');
      if (!rooms.has(code)) return code;
    }
  }
  const freeColor = (room: Room) => [...Array(COLORS).keys()].find(c => !room.seats.some(s => s.color === c));

  function uniqueName(room: Room, name: string) {
    let out = name, n = 2;
    while (room.seats.some(s => s.name === out)) out = `${name.slice(0, 13)} ${n++}`;
    return out;
  }
  function sit(room: Room, ws: WebSocket, name: unknown) {
    const seat: ServerSeat = { name: uniqueName(room, cleanName(name)), kind: 'human', level: 'normal', color: freeColor(room)!, token: randomBytes(18).toString('base64url'), ws, away: false };
    room.seats.push(seat);
    attach(room, seat, ws);
    send(ws, { t: 'seat', code: room.code, token: seat.token });
    return seat;
  }
  function attach(room: Room, seat: ServerSeat, ws: WebSocket) {
    if (seat.ws && seat.ws !== ws) { seat.ws.ctx = null; send(seat.ws, { t: 'replaced' }); seat.ws.close(); }
    clearTimeout(seat.awayTimer); clearTimeout(room.emptyTimer ?? undefined);
    seat.ws = ws; ws.ctx = { room, seat };
    if (seat.away) { seat.away = false; room.table?.schedule(); }
  }

  function drop(room: Room, seat: ServerSeat, { leave = false } = {}) {
    seat.ws = null;
    if (!room.table || room.table.state.phase === 'over') {
      if (leave || !room.table) {
        // en la sala de espera el sitio queda libre; se da un margen por si solo ha recargado
        const free = () => {
          if (seat.ws || (room.table && !leave)) return;
          if (room.table) { seat.away = true; return; }
          room.seats = room.seats.filter(s => s !== seat);
          if (room.host === seat) room.host = humans(room)[0];
          if (!room.host) closeRoom(room); else tellRoom(room);
        };
        if (leave) free(); else seat.awayTimer = setTimeout(free, awayMs);
      }
    } else {
      // con la partida en marcha, un bot cubre el asiento hasta que vuelva
      const cover = () => { if (!seat.ws) { seat.away = true; room.table?.schedule(); tellRoom(room); } };
      if (leave) cover(); else seat.awayTimer = setTimeout(cover, awayMs);
    }
    if (rooms.has(room.code)) tellRoom(room);
    if (!humans(room).some(s => s.ws)) { clearTimeout(room.emptyTimer ?? undefined); room.emptyTimer = setTimeout(() => closeRoom(room), EMPTY_MS); }
  }
  function closeRoom(room: Room) {
    room.table?.close(); clearTimeout(room.emptyTimer ?? undefined);
    room.seats.forEach(s => clearTimeout(s.awayTimer));
    rooms.delete(room.code);
  }

  return { rooms, tellRoom, tellSeat, tellState, newCode, freeColor, sit, attach, drop, closeRoom, closeAll: () => [...rooms.values()].forEach(closeRoom) };
}

export type Hub = ReturnType<typeof createRooms>;
