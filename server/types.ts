// Tipos del servidor: salas, asientos y conexiones.
import type { WebSocket } from 'ws';
import type { Seat, Table } from '../shared/table.ts';

type Timer = ReturnType<typeof setTimeout>;

export interface ServerSeat extends Seat {
  color: number;
  token?: string;
  ws?: WebSocket | null;
  away?: boolean;
  awayTimer?: Timer;
}

export interface RoomOptions { mode: string; target: number; turnLimit: number }

export interface Room {
  code: string;
  seats: ServerSeat[];
  host: ServerSeat | undefined | null;
  table: Table | null;
  options: RoomOptions;
  emptyTimer: Timer | null;
}

/** Mensaje que llega de un cliente: se valida campo a campo en cada manejador. */
export interface ClientMessage { t: string; [campo: string]: any }

/** Qué hace cada mensaje; los de la sala (lobby) y los de quien ya está sentado (seated). */
export type LobbyHandlers = Record<string, (ws: WebSocket, m: ClientMessage) => void>;
export type SeatedHandlers = Record<string, (room: Room, seat: ServerSeat, m: ClientMessage, ws: WebSocket) => void>;

declare module 'ws' {
  interface WebSocket {
    /** Sala y asiento de esta conexión, o null si aún no se ha sentado. */
    ctx: { room: Room; seat: ServerSeat } | null;
    alive: boolean;
  }
}
