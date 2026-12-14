// Servidor de partidas online. Es la única autoridad: los clientes envían intenciones
// y reciben solo lo que su asiento puede ver. También sirve la web compilada (dist/).

import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes, randomInt } from 'node:crypto';
import { WebSocketServer } from 'ws';
import { Table } from '../shared/table.js';
import { RuleError, MODES } from '../shared/engine.js';

const DIST = fileURLToPath(new URL('../dist', import.meta.url));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.json': 'application/json' };
const COLORS = 4, AWAY_MS = 20_000, EMPTY_MS = 10 * 60_000, MAX_ROOMS = 500;
const BOT_NAMES = ['Nerea', 'Bruno', 'Salma', 'Teo', 'Iria'];
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // sin letras que se confundan
const secureRandom = () => randomInt(2 ** 40) / 2 ** 40;

class UserError extends Error {}
const must = (ok, msg) => { if (!ok) throw new UserError(msg); };
const cleanName = n => (typeof n === 'string' ? n.replace(/[\p{C}\s]+/gu, ' ').trim().slice(0, 16) : '') || 'Invitado';

export function createServer({ speed = 1, awayMs = AWAY_MS } = {}) {
  const rooms = new Map();

  const server = http.createServer(async (req, res) => {
    const path = decodeURIComponentSafe(new URL(req.url, 'http://x').pathname);
    if (path === '/salud') { res.end('ok'); return; }
    if (!['GET', 'HEAD'].includes(req.method) || path === null) { res.writeHead(400).end(); return; }
    const file = normalize(join(DIST, path === '/' ? 'index.html' : path));
    if (!file.startsWith(DIST + sep)) { res.writeHead(403).end(); return; }
    try {
      const body = await readFile(file);
      res.writeHead(200, {
        'Content-Type': MIME[extname(file)] ?? 'application/octet-stream',
        'Cache-Control': path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
        'X-Content-Type-Options': 'nosniff',
      });
      res.end(body);
    } catch {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end(path === '/' ? 'Falta compilar la web: ejecuta npm run build' : 'No encontrado');
    }
  });

  // ---------------------------------------------------------------- salas
  const send = (ws, msg) => { if (ws?.readyState === 1) ws.send(JSON.stringify(msg)); };
  const humans = room => room.seats.filter(s => s.kind === 'human');

  function roomInfo(room, seat) {
    return {
      t: 'room', code: room.code, you: room.seats.indexOf(seat), host: room.seats.indexOf(room.host),
      options: room.options, playing: !!room.table,
      seats: room.seats.map(s => ({ name: s.name, kind: s.kind, level: s.level, online: s.kind === 'bot' || !!s.ws, color: s.color })),
    };
  }
  const tellRoom = room => humans(room).forEach(s => send(s.ws, roomInfo(room, s)));
  const tellState = room => humans(room).forEach(s => send(s.ws, { t: 'state', now: Date.now(), view: room.table.view(room.seats.indexOf(s)) }));

  function newCode() {
    for (;;) {
      const code = [...Array(5)].map(() => ALPHABET[randomInt(ALPHABET.length)]).join('');
      if (!rooms.has(code)) return code;
    }
  }
  const freeColor = room => [...Array(COLORS).keys()].find(c => !room.seats.some(s => s.color === c));

  function sit(room, ws, name) {
    const seat = { name: uniqueName(room, cleanName(name)), kind: 'human', level: 'normal', color: freeColor(room), token: randomBytes(18).toString('base64url'), ws, away: false };
    room.seats.push(seat);
    attach(room, seat, ws);
    send(ws, { t: 'seat', code: room.code, token: seat.token });
    return seat;
  }
  function uniqueName(room, name) {
    let out = name, n = 2;
    while (room.seats.some(s => s.name === out)) out = `${name.slice(0, 13)} ${n++}`;
    return out;
  }
  function attach(room, seat, ws) {
    if (seat.ws && seat.ws !== ws) { seat.ws.ctx = null; send(seat.ws, { t: 'replaced' }); seat.ws.close(); }
    clearTimeout(seat.awayTimer); clearTimeout(room.emptyTimer);
    seat.ws = ws; ws.ctx = { room, seat };
    if (seat.away) { seat.away = false; room.table?.schedule(); }
  }

  function drop(room, seat, { leave = false } = {}) {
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
    if (!humans(room).some(s => s.ws)) { clearTimeout(room.emptyTimer); room.emptyTimer = setTimeout(() => closeRoom(room), EMPTY_MS); }
  }
  function closeRoom(room) {
    room.table?.close(); clearTimeout(room.emptyTimer);
    room.seats.forEach(s => clearTimeout(s.awayTimer));
    rooms.delete(room.code);
  }

  // ---------------------------------------------------------------- mensajes
  const open = {
    create(ws, m) {
      must(rooms.size < MAX_ROOMS, 'El servidor está lleno. Prueba dentro de un rato.');
      const room = { code: newCode(), seats: [], host: null, table: null, options: { mode: 'amber', target: 12, turnLimit: 90 }, emptyTimer: null };
      rooms.set(room.code, room);
      room.host = sit(room, ws, m.name);
      tellRoom(room);
    },
    join(ws, m) {
      const room = rooms.get(String(m.code ?? '').toUpperCase().trim());
      must(room, 'No hay ninguna sala con ese código.');
      must(!room.table, 'Esa partida ya ha empezado.');
      must(room.seats.length < 4, 'La sala está completa.');
      sit(room, ws, m.name);
      tellRoom(room);
    },
    rejoin(ws, m) {
      const room = rooms.get(String(m.code ?? ''));
      const seat = room && typeof m.token === 'string' && room.seats.find(s => s.token === m.token);
      if (!seat) { send(ws, { t: 'gone' }); return; }
      attach(room, seat, ws);
      tellRoom(room);
      if (room.table) send(ws, { t: 'state', now: Date.now(), view: room.table.view(room.seats.indexOf(seat)) });
    },
  };

  const hostOnly = (room, seat) => must(room.host === seat, 'Solo quien creó la sala puede hacer eso.');
  const waiting = room => must(!room.table, 'La partida ya ha empezado.');
  const seated = {
    addBot(room, seat, m) {
      hostOnly(room, seat); waiting(room);
      must(room.seats.length < 4, 'La sala está completa.');
      const name = BOT_NAMES.find(n => !room.seats.some(s => s.name === n));
      room.seats.push({ name, kind: 'bot', level: m.level === 'easy' ? 'easy' : 'normal', color: freeColor(room) });
      tellRoom(room);
    },
    remove(room, seat, m) {
      hostOnly(room, seat); waiting(room);
      const s = room.seats[m.seat];
      must(s && s !== seat, 'Ese asiento no se puede quitar.');
      room.seats.splice(m.seat, 1);
      clearTimeout(s.awayTimer);
      if (s.ws) { s.ws.ctx = null; send(s.ws, { t: 'gone', kicked: true }); }
      tellRoom(room);
    },
    options(room, seat, m) {
      hostOnly(room, seat); waiting(room);
      if (typeof m.mode === 'string' && Object.hasOwn(MODES, m.mode)) { room.options.mode = m.mode; room.options.target = MODES[m.mode].target; }
      if ([8, 10, 12, 15].includes(m.target)) room.options.target = m.target;
      if ([0, 45, 90, 180].includes(m.turnLimit)) room.options.turnLimit = m.turnLimit;
      tellRoom(room);
    },
    start(room, seat) {
      hostOnly(room, seat); waiting(room);
      must(room.seats.length >= 2, 'Hacen falta al menos 2 jugadores. Puedes añadir un bot.');
      room.table = new Table({
        seats: room.seats, seed: randomInt(1, 2 ** 31), mode: room.options.mode, target: room.options.target, turnLimit: room.options.turnLimit,
        rand: secureRandom, speed, onChange: () => tellState(room),
      });
      room.seats.forEach(s => { if (s.kind === 'human' && !s.ws) s.away = true; });
      tellRoom(room);
      room.table.start();
    },
    again(room, seat) {
      hostOnly(room, seat);
      must(room.table?.state.phase === 'over', 'La partida no ha terminado.');
      room.table.close(); room.table = null;
      room.seats = room.seats.filter(s => s.kind === 'bot' || s.ws);
      room.seats.forEach(s => { s.away = false; });
      tellRoom(room);
    },
    act(room, seat, m) {
      must(room.table, 'La partida no ha empezado.');
      room.table.act(room.seats.indexOf(seat), m.action);
    },
    chat(room, seat, m) {
      const text = typeof m.text === 'string' ? m.text.trim().slice(0, 200) : '';
      if (text) humans(room).forEach(s => send(s.ws, { t: 'chat', from: room.seats.indexOf(seat), text }));
    },
    leave(room, seat, m, ws) { ws.ctx = null; drop(room, seat, { leave: true }); },
  };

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
      let m;
      try { m = JSON.parse(raw); } catch { return; }
      if (!m || typeof m !== 'object') return;
      try {
        if (Object.hasOwn(open, m.t)) { must(!ws.ctx, 'Ya estás en una sala.'); open[m.t](ws, m); }
        else if (Object.hasOwn(seated, m.t)) { must(ws.ctx, 'No estás en ninguna sala.'); seated[m.t](ws.ctx.room, ws.ctx.seat, m, ws); }
      } catch (err) {
        if (err instanceof UserError || err instanceof RuleError) send(ws, { t: 'error', msg: err.message });
        else { console.error(err); send(ws, { t: 'error', msg: 'Algo ha fallado en el servidor.' }); }
      }
    });
    ws.on('close', () => { if (ws.ctx) { const { room, seat } = ws.ctx; ws.ctx = null; if (seat.ws === ws) drop(room, seat); } });
  });
  const beat = setInterval(() => wss.clients.forEach(ws => {
    if (!ws.alive) { ws.terminate(); return; }
    ws.alive = false; ws.ping();
  }), 15_000);
  server.on('close', () => clearInterval(beat));

  return { server, wss, rooms, stop: () => { [...rooms.values()].forEach(closeRoom); wss.clients.forEach(c => c.terminate()); wss.close(); server.close(); } };
}

function decodeURIComponentSafe(s) { try { return decodeURIComponent(s); } catch { return null; } }

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT) || 8787, host = process.env.HOST || '0.0.0.0';
  createServer().server.listen(port, host, () => console.log(`Isla de Ámbar en http://localhost:${port}`));
  // como PID 1 en un contenedor, Node no se cierra solo al recibir la señal
  for (const signal of ['SIGTERM', 'SIGINT']) process.once(signal, () => process.exit(0));
}
