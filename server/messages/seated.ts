// Mensajes de quien ya está sentado en una sala: ajustes, partida, chat y salida.
import { randomInt } from 'node:crypto';
import { Table } from '../../shared/table.ts';
import { MODES } from '../../shared/modes/catalog.ts';
import { must } from '../errors.ts';
import { send, humans } from '../rooms.ts';
import type { ClientMessage, Room, SeatedHandlers, ServerSeat } from '../types.ts';
import type { WebSocket } from 'ws';
import type { Hub } from '../rooms.ts';

const BOT_NAMES = ['Nerea', 'Bruno', 'Salma', 'Teo', 'Iria'];
const secureRandom = () => randomInt(2 ** 40) / 2 ** 40;
const hostOnly = (room: Room, seat: ServerSeat) => must(room.host === seat, 'Solo quien creó la sala puede hacer eso.');
const waiting = (room: Room) => must(!room.table, 'La partida ya ha empezado.');

export const seatedMessages = (hub: Hub, { speed }: { speed: number }): SeatedHandlers => ({
  addBot(room: Room, seat: ServerSeat, m: ClientMessage) {
    hostOnly(room, seat); waiting(room);
    must(room.seats.length < 4, 'La sala está completa.');
    const name = BOT_NAMES.find(n => !room.seats.some(s => s.name === n))!;
    room.seats.push({ name, kind: 'bot', level: m.level === 'easy' ? 'easy' : 'normal', color: hub.freeColor(room)! });
    hub.tellRoom(room);
  },
  remove(room: Room, seat: ServerSeat, m: ClientMessage) {
    hostOnly(room, seat); waiting(room);
    const s = room.seats[m.seat];
    must(s && s !== seat, 'Ese asiento no se puede quitar.');
    room.seats.splice(m.seat, 1);
    clearTimeout(s.awayTimer);
    if (s.ws) { s.ws.ctx = null; send(s.ws, { t: 'gone', kicked: true }); }
    hub.tellRoom(room);
  },
  options(room: Room, seat: ServerSeat, m: ClientMessage) {
    hostOnly(room, seat); waiting(room);
    if (typeof m.mode === 'string' && Object.hasOwn(MODES, m.mode)) { room.options.mode = m.mode; room.options.target = MODES[m.mode].target; }
    if ([8, 10, 12, 15].includes(m.target)) room.options.target = m.target;
    if ([0, 45, 90, 180].includes(m.turnLimit)) room.options.turnLimit = m.turnLimit;
    hub.tellRoom(room);
  },
  start(room: Room, seat: ServerSeat) {
    hostOnly(room, seat); waiting(room);
    must(room.seats.length >= 2, 'Hacen falta al menos 2 jugadores. Puedes añadir un bot.');
    room.table = new Table({
      seats: room.seats, seed: randomInt(1, 2 ** 31), mode: room.options.mode, target: room.options.target, turnLimit: room.options.turnLimit,
      rand: secureRandom, speed, onChange: () => hub.tellState(room),
    });
    room.seats.forEach(s => { if (s.kind === 'human' && !s.ws) s.away = true; });
    hub.tellRoom(room);
    room.table.start();
  },
  again(room: Room, seat: ServerSeat) {
    hostOnly(room, seat);
    must(room.table?.state.phase === 'over', 'La partida no ha terminado.');
    room.table.close(); room.table = null;
    room.seats = room.seats.filter(s => s.kind === 'bot' || s.ws);
    room.seats.forEach(s => { s.away = false; });
    hub.tellRoom(room);
  },
  act(room: Room, seat: ServerSeat, m: ClientMessage) {
    must(room.table, 'La partida no ha empezado.');
    room.table.act(room.seats.indexOf(seat), m.action);
  },
  chat(room: Room, seat: ServerSeat, m: ClientMessage) {
    const text = typeof m.text === 'string' ? m.text.trim().slice(0, 200) : '';
    if (text) humans(room).forEach(s => send(s.ws, { t: 'chat', from: room.seats.indexOf(seat), text }));
  },
  ping(room: Room, seat: ServerSeat) { send(seat.ws, { t: 'pong' }); },
  /** El cliente pide el estado actual: así detecta y corrige cualquier desajuste. */
  sync(room: Room, seat: ServerSeat) { hub.tellSeat(room, seat); },
  leave(room: Room, seat: ServerSeat, m: ClientMessage, ws: WebSocket) { ws.ctx = null; hub.drop(room, seat, { leave: true }); },
});
