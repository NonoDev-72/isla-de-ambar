// Servidor de partidas online. Es la única autoridad: los clientes envían intenciones
// y reciben solo lo que su asiento puede ver. También sirve la web compilada (dist/).
//
//   http.js      web estática y /salud        rooms.js     salas, asientos y reconexión
//   sockets.js   WebSocket y límites          messages/    qué hace cada mensaje del protocolo

import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { createHttpHandler } from './http.js';
import { createRooms } from './rooms.js';
import { lobbyMessages } from './messages/lobby.js';
import { seatedMessages } from './messages/seated.js';
import { attachSockets } from './sockets.js';

const DIST = fileURLToPath(new URL('../dist', import.meta.url));
const AWAY_MS = 20_000;

export function createServer({ speed = 1, awayMs = AWAY_MS } = {}) {
  const hub = createRooms({ awayMs });
  const server = http.createServer(createHttpHandler(DIST));
  const wss = attachSockets(server, { hub, lobby: lobbyMessages(hub), seated: seatedMessages(hub, { speed }) });
  return {
    server, wss, rooms: hub.rooms,
    stop: () => { hub.closeAll(); wss.clients.forEach(c => c.terminate()); wss.close(); server.close(); },
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT) || 8787, host = process.env.HOST || '0.0.0.0';
  createServer().server.listen(port, host, () => console.log(`Isla de Ámbar en http://localhost:${port}`));
  // como PID 1 en un contenedor, Node no se cierra solo al recibir la señal
  for (const signal of ['SIGTERM', 'SIGINT']) process.once(signal, () => process.exit(0));
}
