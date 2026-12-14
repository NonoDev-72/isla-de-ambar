// «Mareas y Corsarios»: modo naval de diseño propio.
// Las construcciones ocupan casillas enteras, los barcos navegan de casilla en casilla,
// la marea decide cuánto avanzan y los corsarios persiguen a quien más carga lleva.
// Misma interfaz que engine.js (createGame, applyAction, viewFor), así que comparte mesa y servidor.

import { RES, TERRAIN_RES, RuleError, total, covers, currentPlayer } from './engine.js';
import { DIRS, shuffle } from './board.js';

export const BUILD = {
  refuge: { name: 'Refugio', cost: { wood: 1, clay: 1, wool: 1 }, points: 1, max: 8 },
  farm: { name: 'Hacienda', cost: { clay: 1, grain: 2 }, points: 2, max: 2 },
  market: { name: 'Lonja', cost: { wood: 1, grain: 1, wool: 1 }, points: 2, max: 2 },
  shipyard: { name: 'Astillero', cost: { wood: 2, ore: 1 }, points: 2, max: 2 },
  watch: { name: 'Atalaya', cost: { clay: 1, ore: 2 }, points: 2, max: 2 },
  ship: { name: 'Balandra', cost: { wood: 2, wool: 1 }, points: 0, max: 3 },
};
export const UPGRADES = ['farm', 'market', 'shipyard', 'watch'];
export const TIDES = [{ name: 'Bajamar', range: 2 }, { name: 'Media marea', range: 3 }, { name: 'Pleamar', range: 4 }];
export const ORDER_POINTS = 2, BOARD_TARGET = 5, CORSAIR_STEPS = 2, HEAVY = 8;
const R = 4, MAX_OFFERS = 5;

const must = (ok, msg) => { if (!ok) throw new RuleError(msg); };
const bag = () => Object.fromEntries(RES.map(r => [r, 0]));
const key = (q, r) => `${q},${r}`;
export const dist = (a, b) => Math.max(Math.abs(a.q - b.q), Math.abs(a.r - b.r), Math.abs(a.q + a.r - b.q - b.r));
function readBag(raw) {
  const out = bag();
  for (const r of RES) { const n = raw && typeof raw === 'object' ? raw[r] ?? 0 : 0; must(Number.isInteger(n) && n >= 0 && n <= 99, 'Cantidad no válida.'); out[r] = n; }
  return out;
}

// ------------------------------------------------------------------ carta de navegación
const ALL = [];
for (let r = -R; r <= R; r++) for (let q = -R; q <= R; q++) if (Math.abs(q + r) <= R) ALL.push({ id: ALL.length, q, r });
const AT = new Map(ALL.map(h => [key(h.q, h.r), h.id]));
/** Casillas vecinas de cada casilla (la forma de la carta es fija). */
export const NEAR = ALL.map(h => DIRS.map(([q, r]) => AT.get(key(h.q + q, h.r + r))).filter(i => i !== undefined));

function makeChart(rand) {
  const pick = l => l[Math.floor(rand() * l.length)];
  for (;;) {
    const kind = Array(ALL.length).fill('sea'), island = Array(ALL.length).fill(-1);
    const open = (id, own) => kind[id] === 'sea' && NEAR[id].every(n => kind[n] === 'sea' || island[n] === own);
    let ok = true;
    for (let i = 0; i < 9 && ok; i++) { // 3 islas conocidas de 4, 3 ocultas de 3 y 3 puertos
      const size = i < 3 ? 4 : i < 6 ? 3 : 1, port = i >= 6;
      const spots = ALL.filter(h => open(h.id, i)); if (!spots.length) { ok = false; break; }
      const land = [pick(spots).id]; kind[land[0]] = port ? 'port' : 'land'; island[land[0]] = i;
      while (land.length < size) {
        const grow = [...new Set(land.flatMap(l => NEAR[l]))].filter(n => open(n, i));
        if (!grow.length) { ok = false; break; }
        const n = pick(grow); kind[n] = 'land'; island[n] = i; land.push(n);
      }
    }
    if (!ok) continue;
    const sea = ALL.filter(h => kind[h.id] === 'sea'), seen = new Set([sea[0].id]), queue = [sea[0].id];
    while (queue.length) for (const n of NEAR[queue.pop()]) if (kind[n] === 'sea' && !seen.has(n)) { seen.add(n); queue.push(n); }
    if (seen.size !== sea.length) continue; // todo el mar debe ser navegable
    const home = shuffle(['forest', 'forest', 'forest', 'hills', 'hills', 'pasture', 'pasture', 'fields', 'fields', 'mountains', 'mountains', 'desert'], rand);
    const far = shuffle(['forest', 'hills', 'pasture', 'fields', 'fields', 'mountains', 'mountains', 'desert', 'desert'], rand);
    const numH = shuffle([1, 2, 3, 4, 5, 6, 1, 2, 3, 4, 5, 6], rand), numF = shuffle([1, 2, 3, 4, 5, 6, 1, 3, 5], rand);
    return ALL.map(h => kind[h.id] !== 'land' ? { ...h, kind: kind[h.id] } : island[h.id] < 3
      ? { ...h, kind: 'land', terrain: home.pop(), num: numH.pop(), fog: false }
      : { ...h, kind: 'land', terrain: far.pop(), num: numF.pop(), fog: true });
  }
}
function makeOrder(rand) {
  const [a, b] = shuffle(RES.filter(r => r !== 'amber'), rand);
  return rand() < 0.35 ? { [a]: 2, amber: 1 } : { [a]: 2, [b]: 2 };
}

export function createGame({ players, seed = 1, target = 15, rand = Math.random }) {
  must(players.length >= 2 && players.length <= 4, 'Se juega de 2 a 4 personas.');
  const n = players.length, first = Math.floor(rand() * n), round = [...Array(n)].map((_, i) => (first + i) % n), hexes = makeChart(rand);
  const calm = shuffle(hexes.filter(h => h.kind === 'sea' && NEAR[h.id].every(x => hexes[x].kind !== 'land' || hexes[x].fog)), rand);
  const lairs = [...calm, ...hexes.filter(h => h.kind === 'sea')];
  const c2 = lairs.find(h => h !== lairs[0] && dist(h, lairs[0]) >= 3) ?? lairs[1];
  return {
    mode: 'tides', seed, target, hexes,
    players: players.map(name => ({ name, hand: { ...bag(), wood: 2, clay: 1, wool: 2, grain: 1 }, trophies: 0, orders: 0, found: 0 })),
    buildings: {}, ships: [], corsairs: [lairs[0], c2].map(h => ({ at: h.id, hold: bag() })),
    ports: hexes.filter(h => h.kind === 'port').map(h => ({ at: h.id, order: makeOrder(rand) })),
    tide: 1, phase: 'setup', setup: { order: [...round, ...[...round].reverse()], i: 0, last: null },
    turn: { p: first, n: 0 }, dice: null, trade: null, winner: null, log: [], seq: 0,
  };
}

// ------------------------------------------------------------------ consultas
export const resAt = h => h.terrain ? TERRAIN_RES[h.terrain] : null;
export const pieces = (s, p, type) => type === 'ship' ? s.ships.filter(x => x.p === p).length : Object.values(s.buildings).filter(b => b.p === p && b.type === type).length;
const shipAt = (s, at) => s.ships.find(x => x.at === at);
const corsairAt = (s, at) => s.corsairs.findIndex(c => c.at === at);
const freeSea = (s, at) => s.hexes[at].kind === 'sea' && !shipAt(s, at) && corsairAt(s, at) < 0;
const watched = (s, at, p = null) => [at, ...NEAR[at]].some(n => s.buildings[n]?.type === 'watch' && (p === null || s.buildings[n].p === p));
export const shipRange = (s, p) => TIDES[s.tide].range + (pieces(s, p, 'shipyard') ? 1 : 0);
export const bankRate = (s, p) => pieces(s, p, 'market') ? 2 : 3;
const beside = (s, p, at) => s.ships.some(x => x.p === p && NEAR[at].includes(x.at));

/** Casillas a las que puede navegar un barco: { destino: pasos }. Los corsarios cortan el paso. */
export function reach(s, from, steps) {
  const seen = { [from]: 0 }; let layer = [from];
  for (let d = 1; d <= steps; d++) {
    const next = [];
    for (const a of layer) for (const b of NEAR[a]) if (seen[b] === undefined && s.hexes[b].kind === 'sea' && corsairAt(s, b) < 0) { seen[b] = d; next.push(b); }
    layer = next;
  }
  for (const k of Object.keys(seen)) if (!freeSea(s, Number(k))) delete seen[k];
  return seen;
}

export function targets(s, p, kind, ship = null) {
  const ids = f => s.hexes.filter(f).map(h => h.id);
  if (kind === 'refuge') return ids(h => h.kind === 'land' && !h.fog && !s.buildings[h.id] && (s.phase === 'setup'
    ? NEAR[h.id].some(n => freeSea(s, n)) : beside(s, p, h.id) || NEAR[h.id].some(n => s.buildings[n]?.p === p)));
  if (UPGRADES.includes(kind)) return ids(h => s.buildings[h.id]?.p === p && s.buildings[h.id].type === 'refuge' && (kind === 'farm' || kind === 'watch' || NEAR[h.id].some(n => s.hexes[n].kind === 'sea')));
  if (kind === 'ship') return s.phase === 'setup' ? NEAR[s.setup.last].filter(n => freeSea(s, n)) : ids(h => freeSea(s, h.id) && NEAR[h.id].some(n => s.buildings[n]?.p === p));
  if (kind === 'sail') { const x = s.ships.find(y => y.id === ship); return x && x.p === p && !x.used ? Object.keys(reach(s, x.at, shipRange(s, p))).map(Number) : []; }
  return [];
}
/** Abordajes posibles: [{ ship, corsair, power }]. Se gana con dado + power ≥ BOARD_TARGET. */
export function boardings(s, p) {
  return s.ships.filter(x => x.p === p && !x.fought).flatMap(x => s.corsairs.flatMap((c, i) => NEAR[x.at].includes(c.at)
    ? [{ ship: x.id, corsair: i, power: s.ships.filter(y => y.p === p && NEAR[y.at].includes(c.at)).length + (pieces(s, p, 'watch') ? 1 : 0) }] : []));
}
export const deliveries = (s, p) => s.ports.flatMap((o, i) => beside(s, p, o.at) ? [{ port: i, ok: s.players[p].hand ? covers(s.players[p].hand, { ...bag(), ...o.order }) : false }] : []);
export function score(s, p) {
  const x = s.players[p];
  return x.trophies + x.orders * ORDER_POINTS + Object.values(s.buildings).reduce((n, b) => n + (b.p === p ? BUILD[b.type].points : 0), 0);
}
/** Lo que produce cada jugador con este número. */
export function yieldFor(s, num) {
  const out = s.players.map(bag);
  for (const h of s.hexes) { const b = s.buildings[h.id]; if (b && h.num === num) out[b.p][resAt(h)] += b.type === 'farm' ? 2 : 1; }
  return out;
}

// ------------------------------------------------------------------ acciones
function say(s, t, data = {}) { s.log.push({ id: ++s.seq, t, ...data }); if (s.log.length > 80) s.log.shift(); }
function pay(s, p, cost) { must(RES.every(r => s.players[p].hand[r] >= (cost[r] ?? 0)), 'No tienes recursos suficientes.'); for (const r of RES) s.players[p].hand[r] -= cost[r] ?? 0; }
function grant(s, p, got) { for (const r of RES) s.players[p].hand[r] += got[r] ?? 0; if (total(got)) say(s, 'gain', { p, got }); }
function takeRandom(hand, rand) { let k = Math.floor(rand() * total(hand)); const r = RES.find(x => (k -= hand[x]) < 0); if (r) hand[r]--; return r; }

function explore(s, p, at) {
  const got = bag();
  for (const n of NEAR[at]) if (s.hexes[n].fog) { s.hexes[n].fog = false; got[resAt(s.hexes[n])]++; s.players[p].found++; }
  if (total(got)) { say(s, 'explore', { p, n: total(got) }); grant(s, p, got); }
}

/** Cada corsario navega hacia quien lleva más recursos y le roba si lo alcanza. */
function corsairsSail(s, rand) {
  say(s, 'wind', { kind: 'corsairs' });
  for (const [i, c] of s.corsairs.entries()) {
    const prey = s.players.map((x, p) => p).sort((a, b) => total(s.players[b].hand) - total(s.players[a].hand) || score(s, b) - score(s, a));
    const spots = p => [...s.ships.filter(x => x.p === p).map(x => x.at), ...Object.keys(s.buildings).map(Number).filter(h => s.buildings[h].p === p)].filter(h => !watched(s, h, p));
    const victim = prey.find(p => total(s.players[p].hand) && spots(p).length); if (victim === undefined) continue;
    const goal = new Set(spots(victim).flatMap(h => NEAR[h]).filter(h => s.hexes[h].kind === 'sea'));
    const here = { [c.at]: null }, queue = [c.at]; let end = goal.has(c.at) ? c.at : null;
    while (queue.length && end === null) {
      const a = queue.shift();
      for (const b of NEAR[a]) if (here[b] === undefined && freeSea(s, b) && !watched(s, b)) { here[b] = a; queue.push(b); if (goal.has(b)) { end = b; break; } }
    }
    if (end === null) continue;
    const path = []; for (let a = end; a !== c.at; a = here[a]) path.unshift(a);
    if (path.length) c.at = path[Math.min(CORSAIR_STEPS, path.length) - 1];
    say(s, 'corsair', { i, at: c.at });
    if (!goal.has(c.at)) continue;
    const hand = s.players[victim].hand, n = Math.min(total(hand), total(hand) > HEAVY ? 2 : 1);
    for (let k = 0; k < n; k++) c.hold[takeRandom(hand, rand)]++;
    say(s, 'plunder', { p: victim, n });
  }
}

const inMain = s => must(s.phase === 'main', 'Ahora no puedes hacer eso.');
const own = (s, p, id) => { const x = s.ships.find(y => y.id === id && y.p === p); must(x, 'Ese barco no es tuyo.'); return x; };

const ACTIONS = {
  place(s, p, a) {
    must(s.phase === 'setup', 'La colocación inicial ya terminó.');
    const { setup } = s, second = setup.i >= s.players.length;
    if (setup.last === null) {
      must(targets(s, p, 'refuge').includes(a.at), 'Elige una casilla de costa libre.');
      s.buildings[a.at] = { p, type: 'refuge' }; say(s, 'build', { p, type: 'refuge' });
      if (second) grant(s, p, { ...bag(), [resAt(s.hexes[a.at])]: 1 });
      else { setup.last = a.at; return; } // solo el primer refugio trae barco
    } else {
      must(targets(s, p, 'ship').includes(a.at), 'El barco sale junto a tu refugio.');
      s.ships.push({ id: s.ships.length, p, at: a.at }); say(s, 'build', { p, type: 'ship' }); explore(s, p, a.at);
      setup.last = null;
    }
    if (++setup.i === setup.order.length) { s.phase = 'roll'; s.turn = { p: setup.order[0], n: 1 }; say(s, 'turn', { p: s.turn.p }); }
  },
  roll(s, p, a, rand) {
    must(s.phase === 'roll', 'Ya has tirado los dados.');
    const v = [1 + Math.floor(rand() * 6), 1 + Math.floor(rand() * 6)];
    s.dice = { v, id: s.turn.n, done: true }; say(s, 'roll', { p, v });
    const got = yieldFor(s, v[0]);
    got.forEach((g, i) => { if (total(g)) grant(s, i, g); });
    if (v[1] <= 2) corsairsSail(s, rand);
    else { s.tide = Math.max(0, Math.min(2, s.tide + (v[1] <= 4 ? -1 : 1))); say(s, 'wind', { kind: 'tide', tide: s.tide }); }
    s.phase = total(got[p]) ? 'main' : 'fish';
  },
  fish(s, p, a) { // quien no recibe nada en su tirada pesca algo: ningún turno queda vacío
    must(s.phase === 'fish', 'Ahora no puedes pescar.');
    must(RES.includes(a.res) && a.res !== 'amber', 'Elige un recurso que no sea ámbar.');
    grant(s, p, { ...bag(), [a.res]: 1 }); s.phase = 'main';
  },
  build(s, p, a) {
    inMain(s);
    const type = a.piece, at = a.at;
    must(typeof type === 'string' && Object.hasOwn(BUILD, type), 'Construcción desconocida.');
    must(pieces(s, p, type) < BUILD[type].max, 'No te quedan piezas de ese tipo.');
    must(targets(s, p, type).includes(at), 'Ahí no se puede construir.');
    pay(s, p, BUILD[type].cost);
    if (type === 'ship') { s.ships.push({ id: s.ships.length, p, at, used: true }); explore(s, p, at); } else s.buildings[at] = { p, type };
    say(s, 'build', { p, type });
  },
  sail(s, p, a) {
    inMain(s);
    const x = own(s, p, a.ship); must(!x.used, 'Ese barco ya ha navegado este turno.');
    must(targets(s, p, 'sail', x.id).includes(a.at), 'El barco no llega hasta ahí.');
    x.at = a.at; x.used = true; say(s, 'sail', { p }); explore(s, p, a.at);
  },
  board(s, p, a, rand) {
    inMain(s);
    const fight = boardings(s, p).find(f => f.ship === a.ship && f.corsair === a.corsair); must(fight, 'Ese barco no puede abordar a ningún corsario.');
    pay(s, p, { grain: 1 });
    const x = own(s, p, a.ship), c = s.corsairs[a.corsair], d = 1 + Math.floor(rand() * 6), won = d + fight.power >= BOARD_TARGET;
    x.fought = true; say(s, 'board', { p, d, power: fight.power, won });
    if (!won) { x.used = true; return; }
    s.players[p].trophies++;
    const loot = { ...c.hold }; loot.amber++; c.hold = bag(); grant(s, p, loot);
    const far = s.hexes.filter(h => freeSea(s, h.id) && !watched(s, h.id)).sort((m, n) => Math.min(...s.ships.map(y => dist(s.hexes[y.at], n))) - Math.min(...s.ships.map(y => dist(s.hexes[y.at], m))));
    if (far.length) c.at = far[Math.floor(rand() * Math.min(4, far.length))].id; // vuelve otro por mar abierto
  },
  deliver(s, p, a, rand) {
    inMain(s);
    must(deliveries(s, p).some(d => d.port === a.port), 'Necesitas un barco junto a ese puerto.');
    pay(s, p, s.ports[a.port].order); s.players[p].orders++; s.ports[a.port].order = makeOrder(rand);
    say(s, 'deliver', { p });
  },
  bankTrade(s, p, a) {
    inMain(s);
    must(RES.includes(a.give) && RES.includes(a.want) && a.give !== a.want, 'Cambio no válido.');
    const n = bankRate(s, p); pay(s, p, { [a.give]: n }); s.players[p].hand[a.want]++;
    say(s, 'bankTrade', { p, give: a.give, n, want: a.want });
  },
  offer(s, p, a) {
    inMain(s);
    must(!s.trade, 'Ya hay una oferta sobre la mesa.'); must((s.turn.offers ?? 0) < MAX_OFFERS, `Solo puedes hacer ${MAX_OFFERS} ofertas por turno.`);
    const give = readBag(a.give), want = readBag(a.want);
    must(total(give) && total(want) && !RES.some(r => give[r] && want[r]), 'La oferta debe dar y pedir recursos distintos.');
    must(covers(s.players[p].hand, give), 'No tienes lo que ofreces.');
    s.turn.offers = (s.turn.offers ?? 0) + 1;
    s.trade = { id: ++s.seq, from: p, give, want, replies: Object.fromEntries(s.players.flatMap((_, i) => i === p ? [] : [[i, null]])) };
    say(s, 'offer', { p, give, want });
  },
  reply(s, p, a) {
    must(s.trade && s.trade.from !== p && s.trade.id === a.id, 'Esa oferta ya no está.'); must(s.trade.replies[p] === null, 'Ya has respondido.');
    if (a.yes === true) must(covers(s.players[p].hand, s.trade.want), 'No tienes lo que pide.');
    s.trade.replies[p] = a.yes === true;
  },
  closeTrade(s, p, a) {
    must(s.trade?.from === p, 'No hay ninguna oferta tuya.');
    if (a.with !== undefined && a.with !== null) {
      must(s.trade.replies[a.with] === true, 'Ese jugador no ha aceptado.');
      const { give, want } = s.trade, me = s.players[p].hand, you = s.players[a.with].hand;
      must(covers(me, give) && covers(you, want), 'Ya no tenéis esos recursos.');
      for (const r of RES) { me[r] += want[r] - give[r]; you[r] += give[r] - want[r]; }
      say(s, 'trade', { p, with: a.with, give, want });
    }
    s.trade = null;
  },
  endTurn(s, p) {
    inMain(s);
    s.ships.forEach(x => { delete x.used; delete x.fought; });
    s.turn = { p: (p + 1) % s.players.length, n: s.turn.n + 1 }; s.phase = 'roll'; say(s, 'turn', { p: s.turn.p });
  },
};

export function applyAction(state, p, action, rand = Math.random) {
  must(action && typeof action === 'object' && Object.hasOwn(ACTIONS, action.type), 'Acción desconocida.');
  must(state.phase !== 'over', 'La partida ha terminado.');
  must(Number.isInteger(p) && state.players[p], 'Jugador desconocido.');
  if (action.type !== 'reply') must(currentPlayer(state) === p, 'No es tu turno.');
  if (state.trade) must(action.type === 'reply' || action.type === 'closeTrade', 'Cierra antes la oferta de comercio.');
  const s = structuredClone(state);
  ACTIONS[action.type](s, p, action, rand);
  const me = currentPlayer(s);
  if (s.phase !== 'setup' && score(s, me) >= s.target) { s.phase = 'over'; s.winner = me; s.trade = null; say(s, 'win', { p: me }); }
  return s;
}

export function viewFor(s, p) {
  const v = structuredClone(s), over = s.phase === 'over';
  delete v.seed;
  v.hexes = v.hexes.map(h => h.fog ? { id: h.id, q: h.q, r: h.r, kind: 'land', fog: true } : h); // lo oculto no sale del servidor
  v.corsairs.forEach(c => { c.loot = total(c.hold); delete c.hold; });
  v.players.forEach((x, i) => { x.handCount = total(x.hand); x.points = score(s, i); if (i !== p && !over) delete x.hand; });
  v.you = p;
  return v;
}
