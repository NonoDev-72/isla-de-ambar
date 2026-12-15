import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, applyAction, viewFor, waitingFor, targets, score, total, RES, COST, getBoard, RuleError, routeLength, bankRate } from '../shared/modes/island/engine.js';
import { botAction } from '../shared/modes/island/bot/index.js';
import { seeded } from '../shared/core/random.js';

const TOTALS = { wood: 20, clay: 20, wool: 20, grain: 20, ore: 20, amber: 16 };

function checkInvariants(s) {
  for (const r of RES) {
    if (s.mode === 'classic' && r === 'amber') continue;
    assert.equal(s.bank[r] + s.players.reduce((n, p) => n + p.hand[r], 0), TOTALS[r], `conservación de ${r}`);
    assert.ok(s.bank[r] >= 0 && s.players.every(p => p.hand[r] >= 0), `sin negativos de ${r}`);
  }
  const b = getBoard(s.seed);
  for (const v of Object.keys(s.buildings)) assert.ok(b.verts[v].adj.every(a => !s.buildings[a]), 'regla de distancia');
}

function play(n, seed, level = 'normal', mode = 'amber') {
  const rand = seeded(seed);
  let s = createGame({ players: [...Array(n)].map((_, i) => `J${i}`), seed, mode, rand }), steps = 0;
  while (s.phase !== 'over' && steps++ < 8000) {
    const p = waitingFor(s)[0];
    s = applyAction(s, p, botAction(viewFor(s, p), p, level), rand);
    if (steps % 10 === 0) checkInvariants(s);
  }
  checkInvariants(s);
  return s;
}

/** Partida justo tras la colocación inicial, con mano a medida para quien tiene el turno. */
function midGame(hand = {}, n = 3) {
  const rand = seeded(5);
  let s = createGame({ players: [...'ABCD'].slice(0, n), seed: 5, rand });
  while (s.phase === 'setup') { const p = waitingFor(s)[0]; s = applyAction(s, p, botAction(viewFor(s, p), p), rand); }
  const p = s.turn.p;
  s.phase = 'main';
  for (const r of RES) s.players[p].hand[r] = hand[r] ?? 0;
  return { s, p };
}
const denied = (fn, re) => assert.throws(fn, e => e instanceof RuleError && (!re || re.test(e.message)));

test('300 islas: válidas, deterministas y con 8 muelles', () => {
  for (let seed = 1; seed <= 300; seed++) {
    const b = getBoard(seed);
    assert.equal(b.tiles.length, 20);
    assert.equal(b.harbors.length, 8);
    for (const e of b.edges) for (const v of [e.a, e.b]) assert.ok(b.verts[v].edges.includes(e.id));
    for (const h of b.harbors) assert.ok(h.verts.every(v => b.verts[v].coast));
  }
});

test('las partidas entre bots siempre terminan con ganador', () => {
  const turns = [];
  for (let i = 1; i <= 60; i++) {
    const s = play(2 + i % 3, i, i % 5 ? 'normal' : 'easy');
    assert.equal(s.phase, 'over', `semilla ${i}`);
    assert.ok(score(s, s.winner) >= s.target);
    turns.push(s.turn.n);
  }
  turns.sort((a, b) => a - b);
  console.log('turnos (mín/mediana/máx):', turns[0], turns[30], turns.at(-1));
});

test('modalidad clásica: termina y nunca aparece ámbar', () => {
  const turns = [];
  for (let i = 1; i <= 40; i++) {
    const s = play(2 + i % 3, i, 'normal', 'classic');
    assert.equal(s.phase, 'over', `semilla ${i}`);
    assert.equal(s.target, 10);
    assert.ok(s.players.every(p => p.hand.amber === 0 && p.offerings === 0 && !p.cards.some(c => c.type === 'tide')));
    turns.push(s.turn.n);
  }
  turns.sort((a, b) => a - b);
  console.log('clásica, turnos (mín/mediana/máx):', turns[0], turns[20], turns.at(-1));
});

test('solo actúa quien tiene el turno y en su fase', () => {
  const { s, p } = midGame({ wood: 5 });
  denied(() => applyAction(s, (p + 1) % 3, { type: 'endTurn' }), /turno/);
  denied(() => applyAction(s, p, { type: 'roll' }), /tirado/);
  denied(() => applyAction(s, p, { type: 'constructor' }), /desconocida/);
  denied(() => applyAction(s, p, { type: 'build', piece: '__proto__', at: 0 }));
});

test('construir cobra el coste exacto y respeta conexión', () => {
  const { s, p } = midGame({ wood: 1, wool: 1 });
  const at = targets(s, p, 'road')[0];
  const t = applyAction(s, p, { type: 'build', piece: 'road', at });
  assert.equal(total(t.players[p].hand), 0);
  assert.equal(t.roads[at], p);
  assert.equal(s.roads[at], undefined, 'el estado anterior no cambia');
  const far = getBoard(s.seed).edges.find(e => !targets(s, p, 'road').includes(e.id)).id;
  denied(() => applyAction(s, p, { type: 'build', piece: 'road', at: far }));
  denied(() => applyAction(t, p, { type: 'build', piece: 'road', at: targets(t, p, 'road')[0] }), /recursos/);
});

test('pulir el destino cuesta 1 de ámbar y cambia un dado', () => {
  const { s, p } = midGame({ amber: 1 });
  s.phase = 'roll';
  const r = applyAction(s, p, { type: 'roll' }, () => 0.4); // 3 y 3
  assert.equal(r.phase, 'fate');
  denied(() => applyAction(r, p, { type: 'fate', die: 0, delta: 2 }));
  const f = applyAction(r, p, { type: 'fate', die: 0, delta: 1 }, () => 0);
  assert.deepEqual(f.dice.v, [4, 3]);
  assert.equal(f.phase, 'raider');
  assert.equal(f.players[p].hand.amber, 0);
});

test('con un 7, quien pasa de 8 recursos baja a 6', () => {
  const { s, p } = midGame({ wood: 10 });
  s.phase = 'roll';
  const vals = [0, 0.99];
  const r = applyAction(s, p, { type: 'roll' }, () => vals.shift());
  assert.equal(r.phase, 'discard');
  assert.equal(r.discards[p], 4);
  denied(() => applyAction(r, p, { type: 'discard', give: { wood: 3 } }));
  denied(() => applyAction(r, p, { type: 'discard', give: { wood: 5, clay: -1 } }));
  assert.equal(applyAction(r, p, { type: 'discard', give: { wood: 4 } }).phase, 'raider');
});

test('comercio: aceptar, cerrar y no poder ofrecer lo que no tienes', () => {
  const { s, p } = midGame({ wood: 2 });
  const q = (p + 1) % 3;
  for (const r of RES) s.players[q].hand[r] = 0;
  s.players[q].hand.ore = 1;
  denied(() => applyAction(s, p, { type: 'offer', give: { clay: 1 }, want: { ore: 1 } }));
  denied(() => applyAction(s, p, { type: 'offer', give: { wood: 1 }, want: { wood: 1 } }));
  let t = applyAction(s, p, { type: 'offer', give: { wood: 2 }, want: { ore: 1 } });
  denied(() => applyAction(t, p, { type: 'endTurn' }), /oferta/);
  denied(() => applyAction(t, p, { type: 'closeTrade', with: q }), /aceptado/);
  t = applyAction(t, q, { type: 'reply', id: t.trade.id, yes: true });
  t = applyAction(t, p, { type: 'closeTrade', with: q });
  assert.equal(t.players[p].hand.ore, 1);
  assert.equal(t.players[q].hand.wood, 2);
  assert.equal(t.trade, null);
});

test('ofrendas, soborno y faro', () => {
  const { s, p } = midGame({ amber: 6, clay: 2, ore: 1 });
  let t = applyAction(s, p, { type: 'offering' });
  assert.equal(score(t, p), score(s, p) + 1);
  assert.equal(t.players[p].hand.amber, 4);
  t.raider = getBoard(s.seed).verts[Object.keys(t.buildings).find(v => t.buildings[v].p === p)].tiles[0];
  t = applyAction(t, p, { type: 'bribe' });
  assert.equal(t.raider, null);
  const coast = targets(t, p, 'lighthouse');
  if (coast.length) {
    t = applyAction(t, p, { type: 'build', piece: 'lighthouse', at: coast[0] });
    assert.ok(bankRate(t, p, 'wood') <= 3);
    const tile = getBoard(s.seed).verts[coast[0]].tiles[0];
    assert.ok(!targets(t, p, 'raider').includes(tile), 'el faro protege sus casillas');
  }
});

test('una carta no se juega el turno en que se compra', () => {
  const { s, p } = midGame({ ...COST.card });
  s.deck.push('tide');
  const t = applyAction(s, p, { type: 'buyCard' });
  denied(() => applyAction(t, p, { type: 'playCard', card: 'tide' }));
  t.players[p].cards[0].turn = 0;
  assert.equal(applyAction(t, p, { type: 'playCard', card: 'tide' }).players[p].hand.amber, 2);
  t.players[p].cards[0].type = 'relic';
  denied(() => applyAction(t, p, { type: 'playCard', card: 'relic' }));
});

test('un poblado rival corta la ruta', () => {
  const { s, p } = midGame();
  const b = getBoard(s.seed), path = [];
  s.roads = {}; s.buildings = {};
  // línea abierta de 6 tramos (búsqueda en profundidad sin repetir vértice ni cerrar anillo)
  const line = (v, seen) => seen.length === 7 ? seen : b.verts[v].adj.filter(w => !seen.includes(w) && (seen.length < 6 || !b.verts[w].adj.includes(seen[0]))).reduce((r, w) => r ?? line(w, [...seen, w]), null);
  path.push(...line(0, [0]));
  for (let i = 0; i < 6; i++) s.roads[b.edges.find(e => [e.a, e.b].includes(path[i]) && [e.a, e.b].includes(path[i + 1])).id] = p;
  assert.equal(routeLength(s, p), 6);
  s.buildings[path[3]] = { p: (p + 1) % 3, type: 'settlement' };
  assert.equal(routeLength(s, p), 3);
});

test('la vista no revela manos, cartas ni mazo ajenos', () => {
  const { s, p } = midGame({ wood: 3 });
  const q = (p + 1) % 3;
  s.players[p].cards.push({ type: 'relic', turn: 0 });
  s.log.push({ id: 999, t: 'steal', p, from: (p + 2) % 3, res: 'wood' });
  const v = viewFor(s, q);
  assert.equal(v.players[p].hand, undefined);
  assert.equal(v.players[p].cards, undefined);
  assert.equal(v.players[p].handCount, 3);
  assert.equal(v.players[p].points, score(s, p) - 1);
  assert.equal(typeof v.deck, 'number');
  assert.equal(v.log.at(-1).res, undefined);
  assert.equal(viewFor(s, p).log.at(-1).res, 'wood');
});
