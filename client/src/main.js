import '@fontsource-variable/bricolage-grotesque';
import './style.css';
import { h, icon, toast, dialog } from './dom.js';
import { Scene } from './scene.js';
import { Game } from './game.js';
import { TidesGame, showTidesRules } from './tides-game.js';
import { Net } from './net.js';
import { showRules } from './rules.js';
import { Table } from '../../shared/table.js';
import { waitingFor, RuleError, MODES } from '../../shared/engine.js';

const app = document.getElementById('app'), LOCAL = 'ambar.local';
const COLOR_NAMES = ['Rojo', 'Azul', 'Marfil', 'Violeta'];
let scene, game = null, table = null, net = null, room = null;
const myName = () => localStorage.getItem('ambar.nombre') ?? '';
const keepName = n => localStorage.setItem('ambar.nombre', n.trim());
const loadLocal = () => { try { const s = JSON.parse(localStorage.getItem(LOCAL)); return s?.state?.phase !== 'over' ? s : null; } catch { return null; } };

function stopAll() {
  game?.destroy(); game = null; table?.close(); table = null; room = null;
  if (net) { net.close(); net = null; }
}
function screen(...kids) {
  scene.setMode('menu'); scene.clearChoice();
  app.replaceChildren(h('div.menu', kids));
}
const back = fn => h('button.ghost.back', { onclick: fn }, 'Volver');

// ------------------------------------------------------------------ inicio
function home() {
  stopAll();
  if (location.search) history.replaceState(null, '', location.pathname);
  scene.empty(scene.pieces); scene.placed.clear(); scene.seed = null; scene.setBoard(1 + Math.floor(Math.random() * 1e6));
  const saved = loadLocal(), seat = Net.saved();
  screen(h('h1', 'Isla de ', h('span', 'Ámbar')), h('p.lead', 'Funda poblados, comercia y gánate el favor de la laguna. De 2 a 4 personas.'),
    h('div.stack',
      saved && h('button.primary', { onclick: () => playLocal(saved) }, 'Continuar partida'),
      seat && h('button.primary', { onclick: () => connect(null, seat) }, `Volver a la sala ${seat.code}`),
      h(`button${saved || seat ? '' : '.primary'}`, { onclick: localSetup }, 'Jugar en este dispositivo'),
      h('button', { onclick: () => onlineMenu() }, 'Jugar online'),
      h('button.ghost', { onclick: () => showRules() }, 'Cómo se juega')));
}

// ------------------------------------------------------------------ partida local
function localSetup() {
  const seats = [{ name: myName() || 'Tú', kind: 'human' }, { name: 'Nerea', kind: 'normal' }, { name: 'Bruno', kind: 'normal' }, { name: 'Salma', kind: 'off' }];
  let mode = MODES[localStorage.getItem('ambar.modo')] ? localStorage.getItem('ambar.modo') : 'amber', target = MODES[mode].target;
  const draw = () => {
    const list = seats.map((s, i) => h(`li${s.kind === 'off' ? '.off' : ''}`, { style: { '--c': `var(--p${i})` } },
      h('input', { value: s.name, maxlength: 16, disabled: s.kind === 'off', 'aria-label': `Nombre, color ${COLOR_NAMES[i].toLowerCase()}`, oninput: e => { s.name = e.target.value; } }),
      h('select', { 'aria-label': `Quién juega con el color ${COLOR_NAMES[i].toLowerCase()}`, onchange: e => { s.kind = e.target.value; draw(); } },
        [['human', 'Persona'], ['normal', 'Bot normal'], ['easy', 'Bot fácil'], ...(i > 1 ? [['off', 'Vacío']] : [])].map(([v, t]) => h('option', { value: v, selected: s.kind === v }, t)))));
    const on = seats.filter(s => s.kind !== 'off'), people = on.filter(s => s.kind === 'human').length;
    screen(back(home), h('h2', 'En este dispositivo'), modePicker(mode, m => { mode = m; target = MODES[m].target; localStorage.setItem('ambar.modo', m); draw(); }), h('ul.seats', list), targetPicker(target, t => { target = t; draw(); }),
      people > 1 && h('p.note', 'Al cambiar de persona se tapa la mano para pasar el dispositivo.'),
      h('button.primary', { onclick: () => {
        if (seats[0].kind === 'human' && seats[0].name !== 'Tú') keepName(seats[0].name);
        playLocal({ mode, target, seats: seats.flatMap((s, color) => s.kind === 'off' ? [] : [{ name: s.name.trim() || COLOR_NAMES[color], kind: s.kind === 'human' ? 'human' : 'bot', level: s.kind === 'easy' ? 'easy' : 'normal', color }]) });
      } }, 'Empezar partida'));
  };
  draw();
}
const modePicker = (value, set, disabled) => h('fieldset.modes', { disabled }, h('legend', 'Modalidad'), Object.entries(MODES).map(([k, m]) => h('button', { type: 'button', 'aria-pressed': String(k === value), onclick: () => set(k) }, icon({ amber: 'amber', classic: 'settlement', tides: 'ship' }[k], 'big'), h('span', h('b', m.name), h('small', m.text)))));
const targetPicker = (value, set, disabled) => h('fieldset.pick', { disabled }, h('legend', 'Puntos para ganar'), [8, 10, 12, 15].map(n => h('button', { type: 'button', 'aria-pressed': String(n === value), onclick: () => set(n) }, String(n))));

const screenFor = mode => mode === 'tides' ? TidesGame : Game;
function playLocal({ seats, mode, target, state = null }) {
  stopAll();
  const people = seats.flatMap((s, i) => s.kind === 'human' ? [i] : []);
  let viewer = people.length === 1 ? people[0] : null, covering = false;
  scene.setMode('game');
  const show = () => game?.push(table.view(viewer ?? 0));
  table = new Table({
    seats, state, mode, target, seed: 1 + Math.floor(Math.random() * 2 ** 31),
    onChange: t => {
      localStorage.setItem(LOCAL, JSON.stringify({ seats, state: t.state }));
      if (t.state.phase === 'over') localStorage.removeItem(LOCAL);
      const next = waitingFor(t.state).find(p => people.includes(p));
      if (people.length > 1 && next !== undefined && next !== viewer) {
        // Todo el mundo comparte pantalla: se tapa la mano antes de cambiar de persona
        if (covering) return;
        covering = true;
        dialog(`Le toca a ${seats[next].name}`, close => [h('p', 'Pasa el dispositivo. La mano está tapada hasta que pulses.'),
          h('div.acts', h('button.primary', { onclick: close }, `Soy ${seats[next].name}`))],
          { closable: false, cls: 'cover', onclose: () => { covering = false; if (!game) return; viewer = next; show(); } });
        return;
      }
      if (!covering) show();
    },
  });
  game = new (screenFor(table.state.mode))({
    root: app, scene, colors: i => seats[i].color, hotseat: people.length > 1,
    seatNote: i => seats[i].kind === 'bot' ? 'bot' : '',
    act: (p, a) => { try { table.act(p, a); } catch (e) { if (!(e instanceof RuleError)) throw e; toast(e.message, 'bad'); game.render(); } },
    onExit: home,
    onAgain: () => playLocal({ seats, mode: table.state.mode, target: table.state.target }),
  });
  if (import.meta.env.DEV) Object.assign(window, { __ambar: { scene, get game() { return game; }, get table() { return table; } } });
  table.start();
  welcome(table.state);
}

/** Tres ideas para la primera partida. Solo se enseña una vez. */
function welcome({ target, mode }) {
  if (localStorage.getItem(`ambar.visto${mode === 'tides' ? '.mar' : ''}`)) return;
  localStorage.setItem(`ambar.visto${mode === 'tides' ? '.mar' : ''}`, '1');
  const sea = mode === 'tides', step = (ic, title, text) => h('li', icon(ic, 'huge'), h('div', h('b', title), h('p', text)));
  dialog('Tu primera partida', close => h('div.welcome', h('ul',
    sea ? step('refuge', 'Funda y recoge', 'Cada construcción ocupa una casilla y da su recurso cuando sale su número.') : step('settlement', 'Funda donde haya buenos números', 'Cada casilla da recursos cuando los dados suman su número.'),
    sea ? step('ship', 'Sal a navegar', `Descubre islas, entrega encargos y aborda corsarios. Gana quien llegue a ${target}.`) : step('road', 'Construye con lo que recojas', `${mode === 'classic' ? 'Poblados, villas y faros' : 'Poblados, villas, faros y ofrendas'} dan puntos. Gana quien llegue a ${target}.`),
    step('bulb', 'Pide ayuda cuando quieras', 'Arriba verás qué te toca. El signo ? explica cada acción y la pista te propone una jugada.')),
  h('div.acts', h('button.primary', { onclick: close }, 'Empezar'), h('button', { onclick: () => sea ? showTidesRules(target) : showRules(target, mode) }, 'Leer las reglas'))));
}

// ------------------------------------------------------------------ online
function onlineMenu(code = '') {
  stopAll();
  const name = h('input', { value: myName(), maxlength: 16, placeholder: 'Tu nombre', id: 'name', autocomplete: 'nickname' });
  const room = h('input.code', { value: code, maxlength: 5, placeholder: 'ABCDE', id: 'code', autocomplete: 'off', autocapitalize: 'characters' });
  const go = msg => { keepName(name.value); connect({ ...msg, name: name.value }); };
  screen(back(home), h('h2', code ? `Entrar en la sala ${code}` : 'Jugar online'),
    h('label', { for: 'name' }, 'Tu nombre'), name,
    h('form.join', { onsubmit: e => { e.preventDefault(); if (room.value.trim()) go({ t: 'join', code: room.value }); else room.focus(); } },
      h('label', { for: 'code' }, 'Código de sala'), h('div', room, h(`button${code ? '.primary' : ''}`, 'Entrar'))),
    !code && h('button.primary', { onclick: () => go({ t: 'create' }) }, 'Crear una sala nueva'));
  if (!name.value) name.focus();
}

function connect(first, seat = null) {
  stopAll();
  net = new Net({
    room(m) {
      const was = room; room = m;
      if (was) m.seats.forEach((s, i) => { if (m.playing && was.seats[i]?.online && !s.online) toast(`${s.name} se ha desconectado. Un bot le cubrirá hasta que vuelva.`, 'bad'); });
      if (!m.playing) { game?.destroy(); game = null; lobby(); } else if (game?.view) game.renderPlayers();
    },
    state(m) {
      if (!game) {
        scene.setMode('game');
        game = new (screenFor(m.view.mode))({
          root: app, scene, colors: i => room.seats[i].color,
          seatNote: i => room.seats[i].kind === 'bot' ? 'bot' : room.seats[i].online ? '' : 'ausente',
          act: (p, action) => net.send({ t: 'act', action }),
          onChat: text => net.send({ t: 'chat', text }),
          onExit: force => force ? leave() : dialog('¿Salir de la partida?', close => [h('p', 'Un bot seguirá por ti y no podrás volver a tu asiento.'), h('div.acts', h('button.primary', { onclick: () => { close(); leave(); } }, 'Salir'), h('button', { onclick: close }, 'Seguir jugando'))]),
          onAgain: room.you === room.host ? () => net.send({ t: 'again' }) : null,
        });
      }
      const first = !game.view && !game.queue.length;
      game.push(m.view, m.now);
      if (first) welcome(m.view);
    },
    chat(m) { if (game) game.chat(m); else toast(`${room.seats[m.from].name}: ${m.text}`); },
    error(m) { toast(m.msg, 'bad'); game?.view && game.render(); },
    gone(m) { home(); toast(m.kicked ? 'Te han quitado de la sala.' : 'Esa sala ya no existe.', 'bad'); },
    replaced() { home(); toast('Has abierto la partida en otra pestaña.', 'bad'); },
    online(ok) { document.body.classList.toggle('offline', !ok); if (!ok) toast('Sin conexión. Reintentando…', 'bad'); },
  });
  if (seat) net.rejoin(seat); else { net.seat = null; net.open(first); }
}
function leave() { net?.leave(); net = null; home(); }

function lobby() {
  const host = room.you === room.host, link = `${location.origin}${location.pathname}?sala=${room.code}`;
  const copy = async () => { try { await navigator.clipboard.writeText(link); toast('Enlace copiado.'); } catch { dialog('Enlace de la sala', () => h('input', { value: link, readonly: true, onfocus: e => e.target.select() })); } };
  screen(back(leave), h('h2', 'Sala ', h('span.code', room.code)), h('button', { onclick: copy }, 'Copiar enlace de invitación'),
    h('ul.seats', room.seats.map((s, i) => h('li', { style: { '--c': `var(--p${s.color})` } }, h('b', s.name), h('span', i === room.you ? 'tú' : s.kind === 'bot' ? (s.level === 'easy' ? 'bot fácil' : 'bot') : s.online ? (i === room.host ? 'anfitrión' : 'en la sala') : 'desconectado'),
      host && i !== room.you && h('button.ghost.small', { 'aria-label': `Quitar a ${s.name}`, onclick: () => net.send({ t: 'remove', seat: i }) }, 'Quitar')))),
    host && room.seats.length < 4 && h('div.acts', h('button', { onclick: () => net.send({ t: 'addBot' }) }, 'Añadir bot'), h('button', { onclick: () => net.send({ t: 'addBot', level: 'easy' }) }, 'Añadir bot fácil')),
    modePicker(room.options.mode, mode => net.send({ t: 'options', mode }), !host),
    targetPicker(room.options.target, target => net.send({ t: 'options', target }), !host),
    h('fieldset.pick', { disabled: !host }, h('legend', 'Tiempo por decisión'), [[45, '45 s'], [90, '90 s'], [180, '3 min'], [0, 'Sin límite']].map(([n, t]) => h('button', { type: 'button', 'aria-pressed': String(n === room.options.turnLimit), onclick: () => net.send({ t: 'options', turnLimit: n }) }, t))),
    host ? h('button.primary', { disabled: room.seats.length < 2, onclick: () => net.send({ t: 'start' }) }, room.seats.length < 2 ? 'Falta al menos un jugador' : 'Empezar partida') : h('p.note', `Esperando a que ${room.seats[room.host].name} empiece la partida.`));
}

// ------------------------------------------------------------------ arranque
try {
  scene = new Scene(document.getElementById('stage'));
} catch (e) {
  console.error(e);
  app.replaceChildren(h('div.menu', h('h1', 'Isla de Ámbar'), h('p', 'Este navegador no puede mostrar gráficos 3D. Activa la aceleración por hardware o prueba con otro.')));
}
if (scene) {
  const code = new URLSearchParams(location.search).get('sala')?.toUpperCase().slice(0, 5), here = Net.savedHere();
  home();
  if (here && (!code || here.code === code)) connect(null, here); else if (code) onlineMenu(code);
}
