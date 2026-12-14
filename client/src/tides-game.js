// Pantalla de «Mareas y Corsarios». Reutiliza paneles, comercio y crónica de Game
// y sustituye acciones, ayuda y lectura del tablero.
import { Game } from './game.js';
import { h, icon, chip, bagChips, dialog, toast } from './dom.js';
import { play } from './sound.js';
import { COLORS } from './scene.js';
import { TERRAIN_INFO } from './assets3d/assets.js';
import { RES, RES_NAME, TERRAIN_RES, currentPlayer, covers, total } from '../../shared/engine.js';
import { BUILD, UPGRADES, TIDES, NEAR, ORDER_POINTS, BOARD_TARGET, HEAVY, targets, pieces, resAt, shipRange, bankRate, boardings, deliveries, yieldFor } from '../../shared/tides.js';
import { botAction, tileScore } from '../../shared/tides-bot.js';

const low = r => RES_NAME[r].toLowerCase();
const list = a => a.length > 1 ? `${a.slice(0, -1).join(', ')} y ${a.at(-1)}` : a[0] ?? '';
const full = c => ({ ...Object.fromEntries(RES.map(r => [r, 0])), ...c });
const EFFECT = {
  refuge: 'Recoge 1 recurso de su casilla', farm: 'Recoge 2 recursos en lugar de 1', market: 'Cambias con el banco a 2:1',
  shipyard: 'Tus barcos avanzan 1 casilla más', watch: 'Protege su casilla y las de alrededor, y suma 1 al abordar', ship: 'Navega, descubre islas, entrega y aborda',
};

const HELP = {
  setupRefuge: { title: 'Fundar un refugio inicial', icon: 'refuge', lead: 'Toca una casilla de tierra. Recogerás su recurso cuando salga su número.', what: 'Un refugio ocupa una casilla entera y da su recurso.', how: ['Señala una casilla para ver qué da.', 'Las estrellas marcan las más útiles.', 'Confirma para fundar.'], tip: 'Busca un recurso y un número distintos en cada refugio.' },
  setupShip: { title: 'Botar tu primer barco', icon: 'ship', lead: 'Elige en qué casilla de mar empieza, junto a tu refugio.', what: 'Tu primer refugio trae una balandra gratis.', how: ['Toca una casilla de mar iluminada.'], tip: 'Si hay niebla al lado, la descubrirás al momento y ganarás un recurso.' },
  roll: { title: 'Tirar los dados', icon: 'dice', lead: 'El dado claro dice qué casillas producen. El ámbar, el viento, mueve la marea o a los corsarios.', what: 'Dado claro: producen todas las construcciones con ese número. Dado ámbar: con 1 o 2 navegan los corsarios, con 3 o 4 baja la marea y con 5 o 6 sube.', how: ['Pulsa Tirar los dados.', 'Si no recibes nada, podrás pescar 1 recurso.'], tip: 'Gasta antes de que salgan los corsarios: persiguen a quien más recursos lleva.' },
  fish: { title: 'Pescar', icon: 'wave', lead: 'Tu tirada no te ha dado nada. Elige 1 recurso para compensar.', what: 'Ningún turno se queda vacío: si no produces nada en tu tirada, eliges 1 recurso, salvo ámbar.', how: ['Pulsa el recurso que quieras.'], tip: 'Coge lo que te falte para construir ahora mismo.' },
  main: { title: 'Tu turno de acciones', icon: 'star', lead: 'Navega, construye, comercia o entrega. Las cartas claras de abajo se pueden usar ya.', what: 'Haces todas las acciones que quieras, en cualquier orden. Cada barco navega una vez por turno.', how: ['Toca un barco tuyo, o pulsa Navegar, para moverlo.', 'Las acciones oscuras te dicen qué falta.', 'Cuando acabes, pulsa Terminar turno.'], tip: 'Navegar es gratis: mueve siempre tus barcos.' },
  sail: { title: 'Navegar', icon: 'wave', lead: 'Toca una casilla de mar iluminada. La marea decide hasta dónde llegas.', what: 'Cada barco se mueve una vez por turno: 2 casillas en bajamar, 3 en media marea y 4 en pleamar. Con un astillero, 1 más.', how: ['Elige el barco.', 'Elige el destino.', 'Si termina junto a niebla, descubres esa tierra y ganas 1 de su recurso.'], tip: 'Un barco junto a una isla te permite fundar en ella. Junto a un puerto, entregar encargos.' },
  pickShip: { title: 'Elegir barco', icon: 'ship', lead: 'Toca el barco que quieres mover.', what: 'Cada barco navega una vez por turno.', how: ['Toca uno de tus barcos iluminados.'], tip: 'Puedes mover primero uno y luego otro.' },
  deliver: { title: 'Entregar un encargo', icon: 'anchor', what: `Cada puerto pide una carga, la que muestra su cartel. Quien la entrega gana ${ORDER_POINTS} puntos y el puerto pide otra cosa.`, how: ['Lleva un barco junto al puerto.', 'Reúne los recursos del cartel y pulsa Entregar.'], tip: 'No hace falta cargar el barco: cuentan los recursos de tu mano.' },
  board: { title: 'Abordar a un corsario', icon: 'corsair', what: `Tiras un dado y sumas 1 por cada barco tuyo junto al corsario, y 1 más si tienes una atalaya. Con ${BOARD_TARGET} o más ganas 1 punto, 1 de ámbar y todo lo que había robado.`, how: ['Coloca un barco junto al corsario.', 'Paga 1 de grano y pulsa Abordar.', 'Si fallas, ese barco no hace nada más este turno.'], tip: 'Con dos barcos juntos y una atalaya solo fallas con un 1.' },
  refuge: { title: 'Fundar un refugio', icon: 'refuge', lead: 'Toca una casilla libre junto a algo tuyo.', what: 'Vale 1 punto y recoge 1 recurso de su casilla. Después puedes convertirlo en un edificio mejor.', how: ['Necesitas una casilla libre junto a otra construcción tuya o junto a un barco tuyo.', 'Pulsa Refugio y elige la casilla.'], tip: 'Con barcos puedes fundar en islas lejanas.' },
  farm: { title: 'Levantar una hacienda', icon: 'farm', lead: 'Elige qué refugio se convierte en hacienda.', what: 'Sustituye a un refugio. Vale 2 puntos y recoge 2 recursos en lugar de 1.', how: ['Pulsa Hacienda.', 'Elige uno de tus refugios.'], tip: 'Ponla donde salga el recurso que más gastas.' },
  market: { title: 'Abrir una lonja', icon: 'market', lead: 'Elige un refugio de la costa.', what: 'Sustituye a un refugio junto al mar. Vale 2 puntos y cambias con el banco 2 iguales por 1, en vez de 3.', how: ['Pulsa Lonja.', 'Elige un refugio costero.'], tip: 'Cuanto antes la abras, más la aprovechas.' },
  shipyard: { title: 'Construir un astillero', icon: 'shipyard', lead: 'Elige un refugio de la costa.', what: 'Sustituye a un refugio junto al mar. Vale 2 puntos y todos tus barcos avanzan 1 casilla más.', how: ['Pulsa Astillero.', 'Elige un refugio costero.'], tip: 'La ventaja no se acumula: el segundo solo da puntos.' },
  watch: { title: 'Alzar una atalaya', icon: 'watch', lead: 'Elige qué refugio se convierte en atalaya.', what: 'Sustituye a un refugio. Vale 2 puntos. Los corsarios no entran en las casillas de alrededor, lo tuyo en esa zona queda a salvo y sumas 1 al abordar.', how: ['Pulsa Atalaya.', 'Elige uno de tus refugios.'], tip: 'En el centro de tus construcciones protege más.' },
  ship: { title: 'Botar una balandra', icon: 'ship', lead: 'Elige una casilla de mar junto a una construcción tuya.', what: 'No da puntos, pero te permite explorar, entregar y abordar en más sitios. Puedes tener 3.', how: ['Pulsa Balandra.', 'Elige una casilla de mar iluminada. Navegará desde tu próximo turno.'], tip: 'Dos barcos juntos abordan mucho mejor.' },
  trade: { title: 'Comerciar', icon: 'trade', what: 'Cambias lo que te sobra por lo que te falta, con el banco o con los demás.', how: ['Banco: 3 iguales por 1, o 2 por 1 si tienes una lonja.', 'Con la mesa: propones un trato y eliges con quién cerrarlo.'], tip: 'Prueba primero con la mesa: suele salir más barato.' },
  reply: { title: 'Responder a un trato', icon: 'trade', lead: 'Mira qué recibes y qué entregas. Rechazar no tiene coste.', what: 'Otro jugador te propone un cambio en su turno.', how: ['Aceptar no lo cierra todavía: quien lo propone elige con quién.'], tip: 'Ten cuidado si a esa persona le faltan pocos puntos.' },
  wait: { title: 'Turno de otro jugador', icon: 'hand', lead: 'También recibes recursos con sus tiradas.', what: 'Mientras esperas, puedes explorar el mapa.', how: ['Toca una casilla para ver qué es.', 'Toca un recurso para saber cómo conseguirlo.', 'Toca a un jugador para ver su ficha.'], tip: 'Mira qué piden los puertos para preparar tu próximo turno.' },
};

export function showTidesRules(target = 15) {
  dialog('Cómo se juega · Mareas y Corsarios', () => h('div.rules',
    h('p', `Sois navegantes en un archipiélago cubierto de niebla. Gana quien reúna ${target} puntos durante su turno.`),
    h('h3', 'Empezar'), h('p', 'Cada cual funda un refugio y bota un barco a su lado. Después, en orden inverso, funda otro refugio, que da 1 recurso de su casilla.'),
    h('h3', 'Tu turno'),
    h('ol', h('li', h('b', 'Tira los dos dados.'), ' El claro activa las casillas con ese número para todo el mundo. Si a ti no te dan nada, pescas 1 recurso a tu elección, salvo ámbar.'),
      h('li', h('b', 'Mira el viento.'), ' Con 1 o 2 en el dado ámbar, navegan los corsarios. Con 3 o 4 baja la marea. Con 5 o 6 sube.'),
      h('li', h('b', 'Actúa.'), ' Navega, construye, comercia, entrega y aborda en el orden que quieras.')),
    h('h3', 'La marea'), h('p', 'Los barcos avanzan 2 casillas en bajamar, 3 en media marea y 4 en pleamar. Los corsarios cortan el paso.'),
    h('h3', 'Construcciones'), h('p', 'Cada una ocupa una casilla entera. Hacienda, lonja, astillero y atalaya sustituyen a un refugio.'), buildTable(),
    h('h3', 'Explorar'), h('p', 'Al terminar junto a una casilla con niebla, la descubres y ganas 1 de su recurso. Un barco junto a tierra te permite fundar allí.'),
    h('h3', 'Encargos'), h('p', `Cada puerto pide una carga. Con un barco al lado, entrégala de tu mano y gana ${ORDER_POINTS} puntos.`),
    h('h3', 'Corsarios'), h('p', `Avanzan 2 casillas hacia quien más recursos lleva. Si lo alcanzan, roban 1 recurso al azar, o 2 si tiene más de ${HEAVY}, y lo guardan en su bodega.`),
    h('p', `Para abordar, pon un barco a su lado y paga 1 de grano. Dado, más 1 por cada barco tuyo que lo rodee, más 1 si tienes una atalaya: con ${BOARD_TARGET} o más ganas 1 punto, 1 de ámbar y su botín.`)), { cls: 'wide' });
}
const buildTable = () => h('div.costs', Object.entries(BUILD).map(([k, b]) => h('div.cost', icon(k, 'big'), h('div', h('b', b.name), h('small', `${b.points ? `${b.points} ${b.points > 1 ? 'puntos' : 'punto'} · ` : ''}${EFFECT[k]} · máximo ${b.max}`)), h('span.chips', bagChips(b.cost)))));

export class TidesGame extends Game {
  get help() { return HELP; }
  get noSum() { return true; }
  get sounds() { return { sail: 'card', plunder: 'raider', deliver: 'amber', explore: 'amber', board: 'build' }; }
  costOf(k) { return BUILD[k]?.cost ?? (k === 'board' ? { grain: 1 } : undefined); }
  rate() { return bankRate(this.view, this.view.you); }
  bot() { return botAction(this.view, this.view.you); }
  rulesDialog() { showTidesRules(this.view?.target); }
  costsDialog() { dialog('Costes', buildTable, { cls: 'wide' }); }
  syncBoard(v) { this.scene.syncSea(v, this.colors); this.scene.onTap = i => this.tapped(i); }
  destroy() { this.scene.onTap = null; super.destroy(); }
  /** Tocar un barco propio empieza a navegar. */
  tapped(i) {
    const v = this.view; if (!i || v?.phase !== 'main' || v.trade || this.mode || currentPlayer(v) !== v.you) return;
    const x = v.ships.find(s => s.at === i.id && s.p === v.you && !s.used);
    if (x) this.setMode({ kind: 'sail', ship: x.id, card: true });
  }

  // ---------------------------------------------------------------- animaciones y crónica
  reap(v, news, late) {
    if (!news.some(e => e.t === 'roll')) return;
    const num = v.dice.v[0]; this.scene.pulse(num);
    if (late || document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let n = 0;
    for (const hex of v.hexes) {
      const b = v.buildings[hex.id]; if (!b || hex.num !== num) continue;
      const res = resAt(hex), from = this.scene.project(this.scene.tile(hex.id)), to = (b.p === v.you ? this.el.dock.querySelector(`.res.r-${res}`) : this.el.players.children[b.p])?.getBoundingClientRect(); if (!to) continue;
      const f = h(`span.seed.r-${res}`, icon(res)); this.el.fly.append(f);
      f.animate([{ transform: `translate(${from.x}px,${from.y}px) scale(.3)`, opacity: 0 }, { transform: `translate(${from.x}px,${from.y - 46}px) scale(1.25)`, opacity: 1, offset: 0.3 }, { transform: `translate(${to.left + to.width / 2}px,${to.top + to.height / 2}px) scale(.6)`, opacity: 0.9 }], { duration: 1000, delay: n++ * 90, easing: 'cubic-bezier(.4,0,.3,1)', fill: 'both' }).onfinish = () => f.remove();
    }
  }
  effect(e, v) {
    super.effect(e, v);
    if (e.t === 'plunder' && e.p === v.you) toast(`Los corsarios te roban ${e.n === 1 ? '1 recurso' : `${e.n} recursos`}. Abórdalos para recuperarlo.`, 'bad');
    if (e.t === 'board') toast(e.won ? `${this.who(v, e.p)}: ${e.d} + ${e.power}. ¡Corsario vencido!` : `${this.who(v, e.p)}: ${e.d} + ${e.power}. El corsario resiste.`, e.won ? '' : 'bad');
    if (e.t === 'wind' && e.kind === 'corsairs') play('raider');
  }
  lines(e, N, v) {
    const art = { refuge: 'un refugio', farm: 'una hacienda', market: 'una lonja', shipyard: 'un astillero', watch: 'una atalaya', ship: 'una balandra' };
    return {
      roll: () => [N(e.p), ` saca ${e.v[0]}: producen las casillas ${e.v[0]}`],
      wind: () => [e.kind === 'corsairs' ? 'El viento empuja a los corsarios' : `${TIDES[e.tide].name}: los barcos avanzan ${TIDES[e.tide].range}`],
      build: () => [N(e.p), ` construye ${art[e.type]}`],
      sail: () => [N(e.p), ' navega'], corsair: () => null,
      explore: () => [N(e.p), ` descubre ${e.n === 1 ? 'una casilla' : `${e.n} casillas`}`],
      plunder: () => ['Los corsarios roban ', `${e.n} a `, N(e.p)],
      board: () => [N(e.p), e.won ? ' vence a un corsario' : ' falla un abordaje'],
      deliver: () => [N(e.p), ` entrega un encargo: ${ORDER_POINTS} puntos`],
    };
  }

  // ---------------------------------------------------------------- jugadores
  stats(p, i) {
    const v = this.view;
    return [h('span', { title: 'Construcciones' }, icon('refuge'), String(Object.values(v.buildings).filter(b => b.p === i).length)), h('span', { title: 'Barcos' }, icon('ship'), String(pieces(v, i, 'ship'))),
      h('span', { title: 'Encargos entregados' }, icon('anchor'), String(p.orders)), h('span', { title: 'Corsarios vencidos' }, icon('corsair'), String(p.trophies))];
  }
  showPlayer(i) {
    const v = this.view, p = v.players[i], row = (ic, name, val, note) => h('div.fact', icon(ic, 'big'), h('div', h('b', name), h('small', note)), h('strong', String(val)));
    this.open(p.name, () => h('div.facts', row('star', 'Puntos', `${p.points} de ${v.target}`, 'Todo está a la vista'),
      row('hand', 'Recursos', p.handCount, p.handCount > HEAVY ? `Más de ${HEAVY}: los corsarios le robarían 2` : 'Los corsarios persiguen a quien más lleva'),
      row('anchor', 'Encargos', p.orders, `${ORDER_POINTS} puntos cada uno`), row('corsair', 'Corsarios vencidos', p.trophies, '1 punto cada uno'),
      Object.entries(BUILD).map(([k, b]) => row(k, b.name, `${pieces(v, i, k)} de ${b.max}`, EFFECT[k]))));
  }
  tally(i) {
    const v = this.view, p = v.players[i], n = k => pieces(v, i, k) * BUILD[k].points;
    return { Refugios: n('refuge'), Haciendas: n('farm'), Lonjas: n('market'), Astilleros: n('shipyard'), Atalayas: n('watch'), Encargos: p.orders * ORDER_POINTS, Corsarios: p.trophies };
  }

  // ---------------------------------------------------------------- guía
  topic() {
    const v = this.view, me = v.you;
    if (v.trade && v.trade.from !== me && v.trade.replies[me] === null) return 'reply';
    if (currentPlayer(v) !== me || v.phase === 'over') return 'wait';
    if (v.phase === 'setup') return v.setup.last === null ? 'setupRefuge' : 'setupShip';
    if (v.phase === 'main') return v.trade ? 'trade' : this.mode?.kind ?? 'main';
    return v.phase;
  }
  badge() {
    const v = this.view, t = TIDES[v.tide], mine = shipRange(v, v.you);
    return h('div.tide', { title: 'La marea decide cuánto avanzan los barcos' }, h('span.level', [0, 1, 2].map(i => h(`i${i <= v.tide ? '.in' : ''}`))), h('span', h('b', t.name), h('small', `Tus barcos avanzan ${mine}`)));
  }
  situation(v, btn, { me, cur, name }) {
    let text, extra = [];
    if (v.phase === 'over') { text = `${v.players[v.winner].name} gana la partida`; extra = [btn('res', 'Ver resultado', () => this.showWinner())]; }
    else if (this.mode && cur === me) {
      text = { refuge: '¿Dónde fundas el refugio?', farm: '¿Qué refugio será hacienda?', market: '¿Qué refugio será lonja?', shipyard: '¿Qué refugio será astillero?', watch: '¿Qué refugio será atalaya?', ship: '¿Dónde botas el barco?', sail: '¿Hacia dónde navegas?', pickShip: '¿Qué barco mueves?' }[this.mode.kind];
      extra = [btn('cancel', 'Cancelar', () => this.setMode(null), 'ghost')];
    } else if (v.phase === 'setup') {
      const ship = v.setup.last !== null, n = v.setup.i < v.players.length ? 'primer' : 'segundo';
      text = cur === me ? (ship ? 'Bota tu barco' : `Funda tu ${n} refugio`) : `${name} ${ship ? 'bota su barco' : `funda su ${n} refugio`}`;
    } else if (cur !== me) text = `Turno de ${name}`;
    else if (v.phase === 'roll') { text = 'Te toca: tira los dados'; extra = [h('button.primary.go', { 'data-k': 'roll', onclick: () => this.do({ type: 'roll' }) }, icon('dice'), 'Tirar los dados')]; }
    else if (v.phase === 'fish') { text = 'Pesca 1 recurso'; extra = [h('div.catch', RES.filter(r => r !== 'amber').map(r => h(`button.r-${r}`, { 'data-k': `fish${r}`, onclick: () => this.do({ type: 'fish', res: r }) }, icon(r, 'big'), RES_NAME[r])))]; }
    else { text = v.trade ? 'Esperando respuestas' : 'Elige qué hacer'; extra = v.trade ? [] : [btn('end', 'Terminar turno', () => this.do({ type: 'endTurn' }))]; }
    return { text, extra, at: { roll: 0, fish: 1, main: 2 }[v.phase], names: ['Dados', 'Faena', 'Acciones'] };
  }
  sources(r) {
    const v = this.view, own = v.hexes.filter(x => v.buildings[x.id]?.p === v.you && resAt(x) === r), free = v.hexes.filter(x => x.terrain && !v.buildings[x.id] && resAt(x) === r), rate = this.rate();
    return h('ul.ways', h('li', chip(r), own.length ? `Recoges ${low(r)} cuando el dado claro saca ${list([...new Set(own.map(x => x.num))].sort())}.` : `Aún no recoges ${low(r)}. ${free.length ? `Hay ${free.length === 1 ? 'una casilla libre' : `${free.length} casillas libres`} de ${TERRAIN_INFO[Object.keys(TERRAIN_RES).find(t => TERRAIN_RES[t] === r)].nombre}.` : 'Quizá haya bajo la niebla.'}`),
      h('li', icon('trade'), `El banco te da 1 por ${rate} iguales. También puedes proponer un trato.`), r !== 'amber' && h('li', icon('wave'), 'Si tu tirada no te da nada, puedes pescar 1.'), r === 'amber' && h('li', icon('corsair'), 'Cada corsario vencido da 1 de ámbar.'));
  }
  useOf(r) { return [...Object.values(BUILD).filter(b => b.cost[r]).map(b => `${b.name} (${b.cost[r]})`), ...(r === 'grain' ? ['Abordar (1)'] : []), 'Encargos de los puertos']; }

  // ---------------------------------------------------------------- acciones
  actions(action, free) {
    const v = this.view, me = v.you, mine = v.ships.filter(s => s.p === me), idle = mine.filter(s => !s.used), near = deliveries(v, me), fights = boardings(v, me);
    const go = () => this.setMode(idle.length > 1 ? { kind: 'pickShip' } : { kind: 'sail', ship: idle[0].id, card: true });
    const order = near.find(d => d.ok) ?? near[0];
    return [
      action('sail', 'Navegar', null, !mine.length ? 'No tienes barcos' : !idle.length ? 'Ya han navegado' : '', go, 'Gratis'),
      action('deliver', 'Entregar', order ? v.ports[order.port].order : null, order ? '' : 'Acerca un barco a un puerto', () => this.chooseDelivery(near.filter(d => d.ok)), `+${ORDER_POINTS} puntos`),
      action('board', 'Abordar', { grain: 1 }, fights.length ? '' : 'Acerca un barco a un corsario', () => this.chooseFight(fights), '+1 punto'),
      ...Object.entries(BUILD).map(([k, b]) => action(k, b.name, b.cost, pieces(v, me, k) >= b.max ? 'No te quedan piezas' : free && !targets(v, me, k).length ? (k === 'refuge' ? 'Acércate a tierra libre' : k === 'ship' ? 'No hay mar libre al lado' : UPGRADES.includes(k) ? (k === 'farm' || k === 'watch' ? 'Necesitas un refugio' : 'Necesitas un refugio costero') : '') : '', () => this.setMode({ kind: k }))),
      action('trade', 'Comerciar', null, total(this.hand) ? '' : 'No tienes recursos', () => this.showTrade()),
    ];
  }
  chooseDelivery(l) {
    if (l.length === 1) { this.do({ type: 'deliver', port: l[0].port }); return; }
    this.open('¿Qué encargo entregas?', close => h('div.choices', l.map(d => h('button', { onclick: () => { close(); this.do({ type: 'deliver', port: d.port }); } }, h('span.chips', bagChips(this.view.ports[d.port].order))))));
  }
  chooseFight(l) {
    const odds = f => Math.max(0, Math.min(6, 7 - (BOARD_TARGET - f.power)));
    this.open('Abordar a un corsario', close => [h('p', 'Pagas 1 de grano y tiras un dado.'), h('div.choices', l.map(f => h('button', { onclick: () => { close(); this.do({ type: 'board', ship: f.ship, corsair: f.corsair }); } },
      h('b', `Ganas con ${odds(f)} de 6 caras`), h('small', `Dado + ${f.power} · botín: ${this.view.corsairs[f.corsair].loot} y 1 de ámbar`))))]);
  }
  renderTargets() {
    const v = this.view, me = v.you; let ids = [], pick = null, ghost = null, stars = [];
    const piece = type => ({ type, color: COLORS[this.colors(me)] });
    if (currentPlayer(v) === me && v.phase === 'setup') {
      const k = v.setup.last === null ? 'refuge' : 'ship'; ids = targets(v, me, k); ghost = piece(k); pick = at => this.do({ type: 'place', at });
      if (this.guide && k === 'refuge') stars = [...ids].sort((a, b) => tileScore(v, me, b) - tileScore(v, me, a)).slice(0, 3);
    } else if (currentPlayer(v) === me && v.phase === 'main' && this.mode) {
      const m = this.mode;
      if (m.kind === 'pickShip') { ids = v.ships.filter(s => s.p === me && !s.used).map(s => s.at); pick = at => this.setMode({ kind: 'sail', ship: v.ships.find(s => s.at === at).id, card: true }); }
      else if (m.kind === 'sail') { ids = targets(v, me, 'sail', m.ship); ghost = piece('ship'); pick = at => this.do({ type: 'sail', ship: m.ship, at }); }
      else { ids = targets(v, me, m.kind); if (m.kind === 'refuge' || m.kind === 'ship') ghost = piece(m.kind); pick = at => this.do({ type: 'build', piece: m.kind, at }); }
    }
    if (!ids.length) { this.scene.clearChoice(); return; }
    this.scene.choose('tile', ids, pick, { ghost, stars });
  }
  describe(a) {
    const v = this.view;
    if (a.type === 'place') return v.setup.last === null ? `Prueba aquí: da ${low(resAt(v.hexes[a.at]))} con un ${v.hexes[a.at].num}.` : 'Bota el barco aquí: es buena salida al mar.';
    if (a.type === 'sail') { const fog = NEAR[a.at].some(n => v.hexes[n].fog), port = NEAR[a.at].some(n => v.hexes[n].kind === 'port'); return fog ? 'Navega hasta aquí: descubrirás tierra y ganarás recursos.' : port ? 'Navega hasta este puerto para poder entregar su encargo.' : 'Navega hacia aquí: te acerca a tu próximo objetivo.'; }
    if (a.type === 'fish') return `Pesca ${low(a.res)}: es lo que más te ayuda ahora.`;
    if (a.type === 'deliver') return `Entrega el encargo: son ${ORDER_POINTS} puntos seguros.`;
    if (a.type === 'board') return 'Aborda al corsario: tienes buenas opciones y recuperas su botín.';
    if (a.type === 'build') return `Construye: ${BUILD[a.piece].name}. ${EFFECT[a.piece]}.`;
    if (a.type === 'bankTrade') return `Cambia ${this.rate()} de ${low(a.give)} por 1 de ${low(a.want)} en el banco.`;
    return super.describe(a);
  }
  askHint() {
    const a = this.bot(), run = () => this.do(a);
    if (a.type === 'build') this.mode = { kind: a.piece };
    if (a.type === 'sail') this.mode = { kind: 'sail', ship: a.ship, card: true };
    this.hint = { text: this.describe(a), run, label: { endTurn: 'Terminar turno', place: 'Colocar aquí', sail: 'Navegar aquí' }[a.type] ?? 'Hacerlo' };
    this.render(); if (a.at !== undefined) this.scene.focus(a.at);
  }

  // ---------------------------------------------------------------- etiqueta sobre el mapa
  tipContent(i) {
    const v = this.view, x = v.hexes[i.id], me = v.you; if (!x) return [h('b', 'Mar abierto')];
    const who = p => p === me ? 'tuyo' : `de ${v.players[p].name}`, b = v.buildings[i.id], boat = v.ships.find(s => s.at === i.id), c = v.corsairs.find(k => k.at === i.id);
    const land = () => [h('b', TERRAIN_INFO[x.terrain].nombre, ' ', chip(resAt(x))), h('p', `Da ${low(resAt(x))} cuando el dado claro saca ${x.num}.`)];
    if (i.type === 'mark') {
      const k = v.phase === 'setup' ? (v.setup.last === null ? 'refuge' : 'ship') : this.mode?.kind;
      if (k === 'refuge') return [...land(), h('p', '+1 punto')];
      if (k === 'pickShip') return [h('b', 'Mover este barco')];
      if (k === 'sail' || k === 'ship') {
        const fog = NEAR[i.id].filter(n => v.hexes[n].fog).length, port = v.ports.find(p => NEAR[i.id].includes(p.at)), foe = v.corsairs.some(q => NEAR[i.id].includes(q.at)), free = NEAR[i.id].filter(n => v.hexes[n].terrain && !v.buildings[n]).length;
        return [h('b', k === 'sail' ? 'Navegar hasta aquí' : 'Botar aquí'), fog > 0 && h('p', `Descubres ${fog === 1 ? '1 casilla' : `${fog} casillas`} con niebla y ganas sus recursos.`), port && h('p', 'Podrás entregar: ', h('span.chips', bagChips(port.order))), foe && h('p', 'Podrás abordar a un corsario.'), free > 0 && h('p', 'Podrás fundar en la costa de al lado.'), !fog && !port && !foe && !free && h('p', 'Mar abierto.')];
      }
      return [h('b', `${BUILD[k].name} aquí`), h('p', `${EFFECT[k]}. +1 punto.`), h('p', `La casilla sigue dando ${low(resAt(x))}.`)];
    }
    if (c) return [h('b', 'Corsario'), h('p', c.loot ? `Lleva ${c.loot === 1 ? '1 recurso robado' : `${c.loot} recursos robados`}.` : 'Bodega vacía.'), h('p', 'Acerca un barco para abordarlo.')];
    if (boat) return [h('b', `Balandra ${who(boat.p).replace('tuyo', 'tuya')}`), boat.p === me && currentPlayer(v) === me && v.phase === 'main' && h('p', boat.used ? 'Ya ha navegado este turno.' : 'Tócala para navegar.')];
    if (x.kind === 'port') return [h('b', 'Puerto'), h('p', 'Pide ', h('span.chips', bagChips(v.ports.find(p => p.at === i.id).order))), h('p', `Entrégalo con un barco al lado: +${ORDER_POINTS} puntos.`)];
    if (x.fog) return [h('b', 'Tierra sin descubrir'), h('p', 'Termina un movimiento a su lado para descubrirla y ganar 1 recurso.')];
    if (x.kind === 'sea') return [h('b', 'Mar'), h('p', `Los barcos avanzan ${TIDES[v.tide].range} casillas con esta marea.`)];
    return [...land(), b ? h('p', `${BUILD[b.type].name} ${who(b.p)}. ${EFFECT[b.type]}.`) : h('p', 'Sin ocupar.')];
  }
}
