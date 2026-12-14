// Motor de reglas de «Isla de Ámbar». Sin dependencias ni DOM: lo usan igual el
// navegador (partidas locales) y el servidor (partidas online).
//
//   createGame({ players, seed, target, rand })     → estado inicial (JSON puro)
//   applyAction(state, jugador, acción, rand)       → estado nuevo, o lanza RuleError
//   viewFor(state, jugador)                         → lo que ese jugador puede ver

import { getBoard, shuffle, PIPS } from './board.js';
export { getBoard, PIPS };

export const RES = ['wood', 'clay', 'wool', 'grain', 'ore', 'amber'];
export const RES_NAME = { wood: 'Madera', clay: 'Arcilla', wool: 'Lana', grain: 'Grano', ore: 'Mineral', amber: 'Ámbar' };
export const TERRAIN_RES = { forest: 'wood', hills: 'clay', pasture: 'wool', fields: 'grain', mountains: 'ore', desert: 'amber' };
export const COST = {
  road: { wood: 1, wool: 1 },
  settlement: { wood: 1, clay: 2, grain: 1 },
  city: { wool: 1, grain: 1, ore: 2 },
  lighthouse: { clay: 2, ore: 1, amber: 1 },
  card: { wool: 1, amber: 1 },
};
// Modalidades: la clásica es la versión esencial, sin ámbar ni nada que dependa de él.
export const MODES = {
  classic: { name: 'Clásica', target: 10, text: 'Lo esencial: dados, recursos, comercio y construcción. Ideal para empezar.' },
  amber: { name: 'Isla de Ámbar', target: 12, text: 'Con ámbar para cambiar los dados, hacer ofrendas y sobornar al Encapuchado.' },
  tides: { name: 'Mareas y Corsarios', target: 15, text: 'Navega entre islas por descubrir, cumple encargos y aborda a los corsarios.' },
};
const CLASSIC_COST = { ...COST, lighthouse: { clay: 2, grain: 1, ore: 1 }, card: { wool: 1, grain: 1 } };
export const isClassic = s => s.mode === 'classic'; // las partidas guardadas antiguas no tienen `mode`
export const costs = s => isClassic(s) ? CLASSIC_COST : COST;
export const resOf = s => isClassic(s) ? RES.filter(r => r !== 'amber') : RES;
/** Recurso que da una casilla en esta partida, o null si no produce. */
export const produces = (s, tile) => isClassic(s) && tile.terrain === 'desert' ? null : TERRAIN_RES[tile.terrain];
export const PIECES = { road: 14, settlement: 5, city: 3, lighthouse: 3 };
export const PIECE_NAME = { road: 'Camino', settlement: 'Poblado', city: 'Villa', lighthouse: 'Faro' };
export const CARDS = {
  lookout: { n: 10, name: 'Vigía', text: 'Mueve al Encapuchado y roba un recurso a un vecino de esa casilla. Suma para la Guardia de la Isla.' },
  season: { n: 3, name: 'Estación fértil', text: 'Elige una casilla: produce ahora mismo para todos los que la tocan.' },
  shortcut: { n: 3, name: 'Atajo', text: 'Construye un camino gratis y toma un recurso a tu elección.' },
  wind: { n: 3, name: 'Viento a favor', text: 'Durante este turno cambias con el banco a 2:1.' },
  tide: { n: 3, name: 'Marea de ámbar', text: 'Recoge 2 de ámbar de la orilla.' },
  relic: { n: 4, name: 'Reliquia', text: 'Vale 1 punto de prestigio. Se mantiene en secreto y no se juega.' },
};
export const OFFERING_COST = [2, 3, 4]; // ámbar de la 1.ª, 2.ª y 3.ª ofrenda
export const HAND_LIMIT = 8, HAND_KEEP = 6;
export const ROUTE_MIN = 6, GUARD_MIN = 3, TITLE_POINTS = 2;
const BANK = { wood: 20, clay: 20, wool: 20, grain: 20, ore: 20, amber: 16 };
const MAX_OFFERS = 5;

export class RuleError extends Error {}
const must = (ok, msg) => { if (!ok) throw new RuleError(msg); };

const bag = () => Object.fromEntries(RES.map(r => [r, 0]));
export const total = b => RES.reduce((s, r) => s + (b[r] ?? 0), 0);
export const covers = (have, cost) => RES.every(r => have[r] >= (cost[r] ?? 0));
function readBag(raw) { // la entrada puede venir de la red
  const out = bag();
  for (const r of RES) {
    const n = raw && typeof raw === 'object' ? raw[r] ?? 0 : 0;
    must(Number.isInteger(n) && n >= 0 && n <= 99, 'Cantidad no válida.');
    out[r] = n;
  }
  return out;
}

export function createGame({ players, seed, mode = 'amber', target = MODES[mode].target, rand = Math.random }) {
  must(players.length >= 2 && players.length <= 4, 'Se juega de 2 a 4 personas.');
  const classic = mode === 'classic', n = players.length, first = Math.floor(rand() * n);
  const round = [...Array(n)].map((_, i) => (first + i) % n);
  return {
    seed, mode, target,
    players: players.map(name => ({ name, hand: { ...bag(), amber: classic ? 0 : 1 }, cards: [], lookouts: 0, offerings: 0 })),
    bank: { ...BANK, amber: classic ? 0 : BANK.amber - n },
    deck: shuffle(Object.entries(CARDS).filter(([k]) => !classic || k !== 'tide').flatMap(([k, c]) => Array(c.n).fill(k)), rand),
    buildings: {}, roads: {},
    raider: null, // null = en la laguna
    route: null, guard: null,
    phase: 'setup', setup: { order: [...round, ...[...round].reverse()], i: 0, last: null },
    turn: { p: first, n: 0 },
    dice: null, discards: {}, trade: null, winner: null,
    log: [], seq: 0,
  };
}

// ------------------------------------------------------------------ consultas
export const currentPlayer = s => s.phase === 'setup' ? s.setup.order[s.setup.i] : s.turn.p;

/** Jugadores de los que el juego espera algo ahora mismo. */
export function waitingFor(s) {
  if (s.phase === 'over') return [];
  if (s.phase === 'discard') return Object.keys(s.discards).map(Number);
  if (s.trade) {
    const open = s.players.map((_, i) => i).filter(i => i !== s.trade.from && s.trade.replies[i] === null);
    if (open.length) return open;
  }
  return [currentPlayer(s)];
}

export function count(s, p, type) {
  if (type === 'road') return Object.values(s.roads).filter(o => o === p).length;
  return Object.values(s.buildings).filter(b => b.p === p && b.type === type).length;
}

export function canSettle(s, p, v) {
  const b = getBoard(s.seed), vert = b.verts[v];
  if (!vert || s.buildings[v] || vert.adj.some(a => s.buildings[a])) return false;
  return s.phase === 'setup' || vert.edges.some(e => s.roads[e] === p);
}

export function canRoad(s, p, e) {
  const b = getBoard(s.seed), edge = b.edges[e];
  if (!edge || s.roads[e] !== undefined) return false;
  if (s.phase === 'setup') return edge.a === s.setup.last || edge.b === s.setup.last;
  return [edge.a, edge.b].some(v => {
    const owner = s.buildings[v]?.p;
    if (owner === p) return true;
    return owner === undefined && b.verts[v].edges.some(o => s.roads[o] === p);
  });
}

export function canUpgrade(s, p, v, type) {
  const b = s.buildings[v];
  if (b?.p !== p || b.type !== 'settlement') return false;
  return type === 'city' || (type === 'lighthouse' && getBoard(s.seed).verts[v].coast);
}

/** Vértices, aristas o casillas donde `p` puede colocar ahora `kind`. */
export function targets(s, p, kind) {
  const b = getBoard(s.seed), ids = l => l.map(o => o.id);
  if (kind === 'settlement') return ids(b.verts.filter(v => canSettle(s, p, v.id)));
  if (kind === 'road') return ids(b.edges.filter(e => canRoad(s, p, e.id)));
  if (kind === 'city' || kind === 'lighthouse') return ids(b.verts.filter(v => canUpgrade(s, p, v.id, kind)));
  if (kind === 'season') return ids(b.tiles.filter(t => t.id !== s.raider && produces(s, t)));
  if (kind === 'raider') return ids(b.tiles.filter(t => t.id !== s.raider && !t.verts.some(v => s.buildings[v]?.type === 'lighthouse')));
  return [];
}

/** Rivales a los que se puede robar si el Encapuchado va a `tile`. */
export function victims(s, p, tile) {
  const owners = getBoard(s.seed).tiles[tile].verts.map(v => s.buildings[v]?.p).filter(o => o !== undefined && o !== p);
  return [...new Set(owners)].filter(o => (s.players[o].hand ? total(s.players[o].hand) : s.players[o].handCount) > 0);
}

export function bankRate(s, p, res) {
  if (s.turn.wind && s.turn.p === p) return 2;
  const b = getBoard(s.seed);
  let rate = 4;
  for (const [v, x] of Object.entries(s.buildings)) {
    if (x.p !== p) continue;
    if (x.type === 'lighthouse') rate = Math.min(rate, 3);
    const h = b.verts[v].harbor;
    if (h === null) rate = Math.min(rate, 3);
    if (h === res) return 2;
  }
  return rate;
}

export function routeLength(s, p) {
  const b = getBoard(s.seed), used = new Set();
  const mine = Object.keys(s.roads).filter(e => s.roads[e] === p).map(Number);
  const walk = v => {
    const owner = s.buildings[v]?.p;
    if (used.size && owner !== undefined && owner !== p) return 0; // un rival corta la ruta
    let best = 0;
    for (const e of b.verts[v].edges) {
      if (s.roads[e] !== p || used.has(e)) continue;
      used.add(e);
      best = Math.max(best, 1 + walk(b.edges[e].a === v ? b.edges[e].b : b.edges[e].a));
      used.delete(e);
    }
    return best;
  };
  return Math.max(0, ...mine.flatMap(e => [walk(b.edges[e].a), walk(b.edges[e].b)]));
}

export function score(s, p, { hidden = true } = {}) {
  let n = s.players[p].offerings;
  for (const b of Object.values(s.buildings)) if (b.p === p) n += b.type === 'settlement' ? 1 : 2;
  if (s.route === p) n += TITLE_POINTS;
  if (s.guard === p) n += TITLE_POINTS;
  if (hidden && s.players[p].cards) n += s.players[p].cards.filter(c => c.type === 'relic').length;
  return n;
}

/** Recursos que recibiría cada jugador con esta suma (sin mirar el banco). */
export function yieldFor(s, sum, onlyTile = null) {
  const b = getBoard(s.seed), out = s.players.map(bag);
  for (const t of b.tiles) {
    if (onlyTile === null ? t.num !== sum : t.id !== onlyTile) continue;
    const res = produces(s, t);
    if (t.id === s.raider || !res) continue;
    for (const v of t.verts) {
      const x = s.buildings[v];
      if (x) out[x.p][res] += x.type === 'city' ? 2 : 1;
    }
  }
  return out;
}

/** Opciones para pulir el destino: [{ die, delta, sum }]. */
export function nudges(s) {
  const out = [];
  s.dice.v.forEach((v, die) => [-1, 1].forEach(delta => {
    if (v + delta >= 1 && v + delta <= 6) out.push({ die, delta, sum: s.dice.v[0] + s.dice.v[1] + delta });
  }));
  return out;
}

// ------------------------------------------------------------------ acciones
function say(s, t, data = {}) {
  s.log.push({ id: ++s.seq, t, ...data });
  if (s.log.length > 80) s.log.shift();
}
function pay(s, p, cost) {
  must(covers(s.players[p].hand, cost), 'No tienes recursos suficientes.');
  for (const r of RES) { const n = cost[r] ?? 0; s.players[p].hand[r] -= n; s.bank[r] += n; }
}
function grant(s, p, res, n) {
  const got = Math.min(n, s.bank[res]);
  s.bank[res] -= got; s.players[p].hand[res] += got;
  return got;
}

function produce(s, sum, onlyTile = null) {
  const want = yieldFor(s, sum, onlyTile), n = s.players.length;
  for (let i = 0; i < n; i++) { // si el banco no alcanza, se sirve desde quien tiene el turno
    const p = (s.turn.p + i) % n, got = bag();
    for (const r of RES) got[r] = grant(s, p, r, want[p][r]);
    if (total(got)) say(s, 'gain', { p, got });
  }
}

function resolveDice(s) {
  const sum = s.dice.v[0] + s.dice.v[1];
  s.dice.done = true;
  if (sum !== 7) { produce(s, sum); s.phase = 'main'; return; }
  say(s, 'seven', { p: s.turn.p });
  s.players.forEach((pl, i) => { const n = total(pl.hand); if (n > HAND_LIMIT) s.discards[i] = n - HAND_KEEP; });
  s.phase = Object.keys(s.discards).length ? 'discard' : 'raider';
}

function moveRaider(s, p, { tile, victim }, rand) {
  const legal = targets(s, p, 'raider');
  if (!legal.length) { s.raider = null; return; }
  must(legal.includes(tile), 'El Encapuchado no puede ir ahí.');
  const prey = victims(s, p, tile);
  must(prey.length ? prey.includes(victim) : victim == null, 'Elige a quién robar.');
  s.raider = tile;
  say(s, 'raider', { p, tile });
  if (prey.length) {
    const hand = s.players[victim].hand;
    let k = Math.floor(rand() * total(hand));
    const res = RES.find(r => (k -= hand[r]) < 0);
    hand[res]--; s.players[p].hand[res]++;
    say(s, 'steal', { p, from: victim, res });
  }
}

function updateTitles(s) {
  const len = s.players.map((_, p) => routeLength(s, p)), best = Math.max(...len);
  if (best < ROUTE_MIN) s.route = null;
  else if (s.route === null || len[s.route] < best) {
    const top = len.flatMap((l, p) => l === best ? [p] : []);
    const now = top.length === 1 ? top[0] : null;
    if (now !== s.route && now !== null) say(s, 'route', { p: now, n: best });
    s.route = now;
  }
  s.players.forEach((pl, p) => {
    if (pl.lookouts >= GUARD_MIN && p !== s.guard && (s.guard === null || pl.lookouts > s.players[s.guard].lookouts)) {
      s.guard = p; say(s, 'guard', { p, n: pl.lookouts });
    }
  });
}

const inMain = s => must(s.phase === 'main', 'Ahora no puedes hacer eso.');

const ACTIONS = {
  // --- colocación inicial
  place(s, p, a) {
    must(s.phase === 'setup', 'La colocación inicial ya terminó.');
    const { setup } = s;
    if (setup.last === null) {
      must(canSettle(s, p, a.at), 'Ahí no se puede fundar un poblado.');
      s.buildings[a.at] = { p, type: 'settlement' };
      setup.last = a.at;
      say(s, 'build', { p, type: 'settlement' });
      if (setup.i >= s.players.length) { // el segundo poblado trae su primera cosecha
        const got = bag();
        for (const t of getBoard(s.seed).verts[a.at].tiles) {
          const r = produces(s, getBoard(s.seed).tiles[t]);
          if (r) got[r] += grant(s, p, r, 1);
        }
        say(s, 'gain', { p, got });
      }
      return;
    }
    must(canRoad(s, p, a.at), 'El camino debe salir del poblado que acabas de fundar.');
    s.roads[a.at] = p;
    say(s, 'build', { p, type: 'road' });
    setup.last = null;
    if (++setup.i === setup.order.length) {
      s.phase = 'roll'; s.turn = { p: setup.order[0], n: 1 };
      say(s, 'turn', { p: s.turn.p });
    }
  },

  // --- dados
  roll(s, p, a, rand) {
    must(s.phase === 'roll', 'Ya has tirado los dados.');
    const v = [1 + Math.floor(rand() * 6), 1 + Math.floor(rand() * 6)];
    s.dice = { v, id: s.turn.n, done: false };
    say(s, 'roll', { p, v: [...v] });
    if (s.players[p].hand.amber > 0) s.phase = 'fate'; else resolveDice(s);
  },
  fate(s, p, a) {
    must(s.phase === 'fate', 'Ahora no puedes pulir el destino.');
    if (a.die !== undefined && a.die !== null) {
      must(nudges(s).some(n => n.die === a.die && n.delta === a.delta), 'Ese dado no puede cambiar así.');
      pay(s, p, { amber: 1 });
      s.dice.v[a.die] += a.delta;
      say(s, 'nudge', { p, v: [...s.dice.v] });
    }
    resolveDice(s);
  },
  discard(s, p, a) {
    must(s.phase === 'discard' && s.discards[p], 'No tienes que descartar.');
    const give = readBag(a.give);
    must(total(give) === s.discards[p], `Tienes que descartar ${s.discards[p]}.`);
    pay(s, p, give);
    say(s, 'discard', { p, n: total(give) });
    delete s.discards[p];
    if (!Object.keys(s.discards).length) s.phase = 'raider';
  },
  raider(s, p, a, rand) {
    must(s.phase === 'raider', 'Ahora no puedes mover al Encapuchado.');
    moveRaider(s, p, a, rand);
    s.phase = 'main';
  },

  // --- construir
  build(s, p, a) {
    inMain(s);
    const { type, at } = a;
    must(Object.hasOwn(PIECES, type), 'Construcción desconocida.');
    must(count(s, p, type) < PIECES[type], `No te quedan piezas de ${PIECE_NAME[type].toLowerCase()}.`);
    if (type === 'road') {
      must(canRoad(s, p, at), 'El camino tiene que conectar con los tuyos.');
      pay(s, p, costs(s).road); s.roads[at] = p;
    } else if (type === 'settlement') {
      must(canSettle(s, p, at), 'Ahí no se puede fundar un poblado.');
      pay(s, p, costs(s).settlement); s.buildings[at] = { p, type };
    } else {
      must(canUpgrade(s, p, at, type), type === 'city' ? 'Solo un poblado tuyo puede ser villa.' : 'El faro sustituye a un poblado tuyo en la costa.');
      pay(s, p, costs(s)[type]); s.buildings[at] = { p, type };
    }
    say(s, 'build', { p, type });
    updateTitles(s);
  },
  offering(s, p) {
    inMain(s);
    must(!isClassic(s), 'En la modalidad clásica no hay ofrendas.');
    const n = s.players[p].offerings;
    must(n < OFFERING_COST.length, 'Ya has hecho todas tus ofrendas.');
    pay(s, p, { amber: OFFERING_COST[n] });
    s.players[p].offerings++;
    say(s, 'offering', { p, n: n + 1 });
  },
  bribe(s, p) {
    inMain(s);
    must(s.raider !== null && getBoard(s.seed).tiles[s.raider].verts.some(v => s.buildings[v]?.p === p), 'El Encapuchado no está en tus tierras.');
    pay(s, p, { amber: 1 });
    s.raider = null;
    say(s, 'bribe', { p });
  },

  // --- cartas de expedición
  buyCard(s, p) {
    inMain(s);
    must(s.deck.length, 'No quedan cartas de expedición.');
    pay(s, p, costs(s).card);
    s.players[p].cards.push({ type: s.deck.pop(), turn: s.turn.n });
    say(s, 'buyCard', { p });
  },
  playCard(s, p, a, rand) {
    inMain(s);
    must(!s.turn.played, 'Solo puedes jugar una carta por turno.');
    const i = s.players[p].cards.findIndex(c => c.type === a.card && c.type !== 'relic' && c.turn < s.turn.n);
    must(i >= 0, 'No puedes jugar esa carta este turno.');
    s.players[p].cards.splice(i, 1);
    s.turn.played = true;
    say(s, 'playCard', { p, card: a.card });
    if (a.card === 'lookout') { s.players[p].lookouts++; moveRaider(s, p, a, rand); }
    if (a.card === 'season') { must(targets(s, p, 'season').includes(a.tile), 'Elige una casilla libre del Encapuchado.'); produce(s, null, a.tile); }
    if (a.card === 'wind') s.turn.wind = true;
    if (a.card === 'tide') { const got = bag(); got.amber = grant(s, p, 'amber', 2); say(s, 'gain', { p, got }); }
    if (a.card === 'shortcut') {
      must(resOf(s).includes(a.res), 'Elige un recurso.');
      const free = count(s, p, 'road') < PIECES.road && targets(s, p, 'road').length;
      if (free) { must(canRoad(s, p, a.edge), 'El camino tiene que conectar con los tuyos.'); s.roads[a.edge] = p; say(s, 'build', { p, type: 'road' }); }
      const got = bag(); got[a.res] = grant(s, p, a.res, 1);
      say(s, 'gain', { p, got });
    }
    updateTitles(s);
  },

  // --- comercio
  bankTrade(s, p, a) {
    inMain(s);
    must(RES.includes(a.give) && RES.includes(a.want) && a.give !== a.want, 'Cambio no válido.');
    must(s.bank[a.want] > 0, 'El banco no tiene de ese recurso.');
    const rate = bankRate(s, p, a.give);
    pay(s, p, { [a.give]: rate });
    grant(s, p, a.want, 1);
    say(s, 'bankTrade', { p, give: a.give, n: rate, want: a.want });
  },
  offer(s, p, a) {
    inMain(s);
    must(!s.trade, 'Ya hay una oferta sobre la mesa.');
    must((s.turn.offers ?? 0) < MAX_OFFERS, `Solo puedes hacer ${MAX_OFFERS} ofertas por turno.`);
    const give = readBag(a.give), want = readBag(a.want);
    must(total(give) && total(want) && !RES.some(r => give[r] && want[r]), 'La oferta debe dar y pedir recursos distintos.');
    must(covers(s.players[p].hand, give), 'No tienes lo que ofreces.');
    s.turn.offers = (s.turn.offers ?? 0) + 1;
    s.trade = { id: ++s.seq, from: p, give, want, replies: Object.fromEntries(s.players.flatMap((_, i) => i === p ? [] : [[i, null]])) };
    say(s, 'offer', { p, give, want });
  },
  reply(s, p, a) {
    must(s.trade && s.trade.from !== p && s.trade.id === a.id, 'Esa oferta ya no está.');
    must(s.trade.replies[p] === null, 'Ya has respondido.');
    const yes = a.yes === true;
    if (yes) must(covers(s.players[p].hand, s.trade.want), 'No tienes lo que pide.');
    s.trade.replies[p] = yes;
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
    s.turn = { p: (p + 1) % s.players.length, n: s.turn.n + 1 };
    s.phase = 'roll'; s.dice = null;
    say(s, 'turn', { p: s.turn.p });
  },
};

export function applyAction(state, p, action, rand = Math.random) {
  must(action && typeof action === 'object' && Object.hasOwn(ACTIONS, action.type), 'Acción desconocida.');
  must(state.phase !== 'over', 'La partida ha terminado.');
  must(Number.isInteger(p) && state.players[p], 'Jugador desconocido.');
  const kind = action.type;
  if (kind !== 'discard' && kind !== 'reply') must(currentPlayer(state) === p, 'No es tu turno.');
  if (state.trade) must(kind === 'reply' || kind === 'closeTrade', 'Cierra antes la oferta de comercio.');
  const s = structuredClone(state);
  ACTIONS[kind](s, p, action.type === 'build' ? { type: action.piece, at: action.at } : action, rand);
  const me = currentPlayer(s);
  if (s.phase !== 'setup' && score(s, me) >= s.target) {
    s.phase = 'over'; s.winner = me; s.trade = null;
    say(s, 'win', { p: me });
  }
  return s;
}

/** Copia del estado sin la información secreta de los demás. `p` null = espectador. */
export function viewFor(s, p) {
  const v = structuredClone(s), over = s.phase === 'over';
  v.deck = s.deck.length;
  v.players.forEach((pl, i) => {
    pl.handCount = total(pl.hand); pl.cardCount = pl.cards.length;
    if (i !== p && !over) { delete pl.hand; delete pl.cards; }
    pl.points = score(s, i, { hidden: over || i === p });
    pl.route = routeLength(s, i);
  });
  for (const e of v.log) if (e.t === 'steal' && e.p !== p && e.from !== p) delete e.res;
  v.you = p;
  return v;
}
