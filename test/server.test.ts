import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import WebSocket from 'ws';
import { createServer } from '../server/index.ts';
import { botAction } from '../shared/modes/island/bot/index.ts';
import { waitingFor } from '../shared/modes/island/engine.ts';
import type { TestContext } from 'node:test';
import type { AddressInfo } from 'node:net';

/** Mensaje del protocolo tal como llega: cada prueba comprueba los campos que le importan. */
type Msg = { t: string; [campo: string]: any };

async function setup(t: TestContext, opts?: Parameters<typeof createServer>[0]) {
  const app = createServer({ speed: 0.001, ...opts });
  app.server.listen(0, '127.0.0.1');
  await once(app.server, 'listening');
  t.after(() => app.stop());
  return { app, url: `ws://127.0.0.1:${(app.server.address() as AddressInfo).port}/ws` };
}
class Client {
  ws: WebSocket;
  inbox: Msg[] = [];
  waiters: ((m: Msg) => boolean)[] = [];
  onmsg?: (m: Msg) => void;
  t?: ReturnType<typeof setTimeout>;
  constructor(url: string) { this.ws = new WebSocket(url); this.ws.on('message', d => { const m: Msg = JSON.parse(d.toString()); this.inbox.push(m); this.onmsg?.(m); this.waiters = this.waiters.filter(w => !w(m)); }); }
  async ready() { await once(this.ws, 'open'); return this; }
  send(m: Msg) { this.ws.send(JSON.stringify(m)); }
  next(pred: (m: Msg) => boolean): Promise<Msg> { // mira también lo ya recibido
    const i = this.inbox.findIndex(pred);
    if (i >= 0) { const m = this.inbox[i]; this.inbox.splice(0, i + 1); return Promise.resolve(m); }
    return new Promise<Msg>((ok, no) => {
      const timer = setTimeout(() => no(new Error('sin respuesta')), 5000);
      this.waiters.push(m => { if (!pred(m)) return false; clearTimeout(timer); this.inbox.length = 0; ok(m); return true; });
    });
  }
}

test('dos personas y un bot juegan online una partida completa', async t => {
  const { url } = await setup(t);
  const a = await new Client(url).ready(), b = await new Client(url).ready();
  a.send({ t: 'create', name: 'Ana' });
  const { code } = await a.next(m => m.t === 'seat');
  b.send({ t: 'join', code: code.toLowerCase(), name: 'Ana' });
  const room = await b.next(m => m.t === 'room');
  assert.deepEqual(room.seats.map((s: Msg) => s.name), ['Ana', 'Ana 2']);
  b.send({ t: 'start' });
  assert.match((await b.next(m => m.t === 'error')).msg, /creó/);
  a.send({ t: 'addBot' });
  a.send({ t: 'options', mode: 'amber' });
  a.send({ t: 'options', target: 8, turnLimit: 0 });
  await a.next(m => m.t === 'room' && m.seats.length === 3);

  const finish = (c: Client) => new Promise<number>((ok, no) => {
    const timer = setTimeout(() => no(new Error('la partida no termina')), 60_000);
    c.onmsg = m => {
      if (m.t !== 'state') return;
      const v = m.view;
      assert.equal(v.mode, 'amber');
      v.players.forEach((p: Msg, i: number) => { if (i !== v.you && v.phase !== 'over') assert.equal(p.hand, undefined); });
      if (v.phase === 'over') { clearTimeout(timer); ok(v.winner); return; }
      // 120 ms entre jugadas para no chocar con el límite de mensajes
      if (waitingFor(v).includes(v.you)) { clearTimeout(c.t); c.t = setTimeout(() => c.send({ t: 'act', action: botAction(v, v.you) }), 101); }
    };
  });
  const done = [finish(a), finish(b)];
  a.send({ t: 'start' });
  const [w1, w2] = await Promise.all(done);
  assert.equal(w1, w2);
  a.onmsg = b.onmsg = undefined;
});

test('al desconectarse, un bot cubre el asiento y se puede volver', async t => {
  const { app, url } = await setup(t, { awayMs: 30 });
  const a = await new Client(url).ready(), b = await new Client(url).ready();
  a.send({ t: 'create', name: 'Ana' });
  const { code } = await a.next(m => m.t === 'seat');
  b.send({ t: 'join', code, name: 'Blas' });
  const { token } = await b.next(m => m.t === 'seat');
  a.send({ t: 'start' });
  await b.next(m => m.t === 'state');
  b.ws.terminate();
  await a.next(m => m.t === 'room' && m.seats[1]?.online === false);
  await new Promise(r => setTimeout(r, 80));
  assert.equal(app.rooms.get(code)!.seats[1].away, true);
  const c = await new Client(url).ready();
  c.send({ t: 'rejoin', code, token: 'falso' });
  await c.next(m => m.t === 'gone');
  c.send({ t: 'rejoin', code, token });
  const back = await c.next(m => m.t === 'state');
  assert.equal(back.view.you, 1);
  assert.equal(app.rooms.get(code)!.seats[1].away, false);
});

test('mensajes malformados no tiran el servidor', async t => {
  const { url } = await setup(t);
  const a = await new Client(url).ready();
  a.ws.send('{{{'); a.ws.send('null'); a.send({ t: 'act', action: {} }); a.send({ t: '__proto__' });
  a.send({ t: 'create', name: { x: 1 } });
  assert.equal((await a.next(m => m.t === 'room')).seats[0].name, 'Invitado');
  a.send({ t: 'addBot' }); a.send({ t: 'start' });
  await a.next(m => m.t === 'state');
  for (const action of [null, 7, { type: 'place' }, { type: 'place', at: '__proto__' }, { type: 'place', at: { a: 1 } }]) a.send({ t: 'act', action });
  await a.next(m => m.t === 'error');
  a.send({ t: 'chat', text: 'sigo vivo' });
  assert.equal((await a.next(m => m.t === 'chat')).text, 'sigo vivo');
});

test('sync devuelve el estado actual y ping responde; quien vuelve ve lo mismo que el resto', async t => {
  const { url } = await setup(t);
  const a = await new Client(url).ready(), b = await new Client(url).ready();
  a.send({ t: 'create', name: 'Ana' });
  const { code } = await a.next(m => m.t === 'seat');
  b.send({ t: 'join', code, name: 'Beto' });
  const seatB = await b.next(m => m.t === 'seat');
  a.send({ t: 'options', turnLimit: 0 });
  a.send({ t: 'start' });
  await b.next(m => m.t === 'state');

  b.send({ t: 'ping' });
  await b.next(m => m.t === 'pong');

  // b pide el estado: recibe la sala y la partida tal como están
  b.inbox.length = 0;
  b.send({ t: 'sync' });
  const room = await b.next(m => m.t === 'room'), now = await b.next(m => m.t === 'state');
  assert.equal(room.playing, true);
  assert.equal(now.view.you, 1);
  assert.equal(now.view.players[0].hand, undefined, 'sync no revela la mano ajena');

  // b pierde la conexión sin avisar y vuelve con su ficha: ve lo mismo que a
  b.ws.terminate();
  const b2 = await new Client(url).ready();
  b2.send({ t: 'rejoin', code, token: seatB.token });
  const back = await b2.next(m => m.t === 'state');
  assert.equal(back.view.you, 1);
  assert.equal(back.view.log.length, now.view.log.length);
  assert.deepEqual(back.view.turn, now.view.turn);
  assert.equal(back.view.seed, now.view.seed);
});

test('sync y ping fuera de una sala se rechazan', async t => {
  const { url } = await setup(t);
  const a = await new Client(url).ready();
  a.send({ t: 'sync' });
  assert.match((await a.next(m => m.t === 'error')).msg, /ninguna sala/);
});

test('sirve el aviso legal y la privacidad con los datos del entorno, escapados', async () => {
  const { createHttpHandler } = await import('../server/http.ts');
  const { default: http } = await import('node:http');
  const env = { LEGAL_TITULAR: 'Ana <Prueba>', LEGAL_NIF: '00000000T', LEGAL_DOMICILIO: 'Calle Falsa 1', LEGAL_EMAIL: 'hola@example.com' };
  const server = http.createServer(createHttpHandler('/nada', env)).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  try {
    const aviso = await (await fetch(`${base}/aviso-legal`)).text();
    assert.match(aviso, /Ana &#60;Prueba&#62;/);
    assert.match(aviso, /00000000T/);
    assert.doesNotMatch(aviso, /pendiente de completar/);
    const priv = await fetch(`${base}/privacidad`);
    assert.equal(priv.status, 200);
    assert.match(await priv.text(), /hola@example\.com/);
  } finally { server.close(); }
});

test('el aviso legal marca lo que falta si no hay datos', async () => {
  const { legalNotice, missingLegal } = await import('../server/legal.ts');
  assert.match(legalNotice({}), /pendiente de completar/);
  assert.deepEqual(missingLegal({ LEGAL_TITULAR: 'X', LEGAL_EMAIL: ' ' }), ['LEGAL_NIF', 'LEGAL_DOMICILIO', 'LEGAL_EMAIL']);
});
