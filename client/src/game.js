// Pantalla de partida: traduce la vista del motor a paneles y las pulsaciones a acciones.
import { h, icon, chip, bagChips, dialog, toast } from './dom.js';
import { play, muted, setMuted } from './sound.js';
import { costTable, showRules } from './rules.js';
import { HELP } from './help.js';
import { resArt } from './art.js';
import { COLORS } from './scene.js';
import { TERRAIN_INFO } from './assets3d/assets.js';
import { botAction, vertexScore } from '../../shared/bot.js';
import {
  RES, RES_NAME, CARDS, costs, resOf, isClassic, produces, PIECES, PIECE_NAME, OFFERING_COST, ROUTE_MIN, total, covers, targets, victims, bankRate, count,
  waitingFor, currentPlayer, getBoard, TERRAIN_RES, yieldFor, PIPS,
} from '../../shared/engine.js';

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const low = r => RES_NAME[r].toLowerCase();
const list = a => a.length > 1 ? `${a.slice(0, -1).join(', ')} y ${a.at(-1)}` : a[0] ?? '';
const TERRAIN_OF = Object.fromEntries(Object.entries(TERRAIN_RES).map(([t, r]) => [r, t]));
const zero = () => Object.fromEntries(RES.map(r => [r, 0]));

export class Game {
  /** opts: { root, scene, act(p, acción), colors, online, onExit, onAgain, onChat } */
  constructor(opts) {
    Object.assign(this, opts);
    this.view = null; this.seen = 0; this.queue = []; this.busy = false; this.mode = null;
    this.feed = []; this.chatOpen = innerWidth > 1100; this.unread = 0; this.offset = 0;
    this.guide = localStorage.getItem('ambar.guia') !== '0'; this.hint = null; this.tipFor = null;
    this.build();
    this.scene.onHover = i => this.setTip(i);
    this.scene.onFrame = () => this.placeTip();
    this.onKey = e => this.key(e);
    addEventListener('keydown', this.onKey);
    this.clock = setInterval(() => this.tick(), 500);
  }
  destroy() {
    removeEventListener('keydown', this.onKey); clearInterval(this.clock);
    this.dead = true; this.scene.onHover = this.scene.onFrame = null; this.dockSize.disconnect(); this.setTip(null); this.modal?.close(); this.winModal?.close(); this.scene.clearChoice(); this.root.replaceChildren();
  }

  build() {
    this.el = {
      players: h('section.players', { 'aria-label': 'Jugadores' }),
      prompt: h('section.prompt', { 'aria-live': 'polite' }),
      tools: h('nav.tools', { 'aria-label': 'Opciones' }),
      log: h('div.log', { tabindex: 0, 'aria-label': 'Crónica de la partida' }),
      side: null, table: h('section.offer'), dock: h('section.dock', { 'aria-label': 'Tu mano y acciones' }), fly: h('div.fly', { 'aria-hidden': 'true' }), tip: h('div.tip', { hidden: true, role: 'status' }),
    };
    const chat = this.onChat && h('form.chat', { onsubmit: e => { e.preventDefault(); const i = e.target.elements.text; if (i.value.trim()) this.onChat(i.value); i.value = ''; } },
      h('input', { name: 'text', maxlength: 200, placeholder: 'Escribe a la mesa', 'aria-label': 'Mensaje', autocomplete: 'off' }), h('button', 'Enviar'));
    this.el.side = h('section.side', { 'aria-label': 'Crónica' }, this.el.log, chat);
    this.root.replaceChildren(h('div.game', this.el.players, this.el.prompt, this.el.tools, this.el.side, this.el.table, this.el.dock, this.el.tip, this.el.fly));
    // los paneles flotantes se apoyan sobre la mano, cuya altura cambia con las cartas
    this.dockSize = new ResizeObserver(() => { for (const k of ['dock', 'prompt']) this.root.style.setProperty(`--${k}`, `${this.el[k].offsetHeight}px`); });
    this.dockSize.observe(this.el.dock); this.dockSize.observe(this.el.prompt);
    this.renderTools();
  }
  renderTools() {
    const b = (name, label, onclick, badge) => h('button.tool', { onclick, title: label, 'aria-label': label }, icon(name), badge ? h('i', String(badge)) : null);
    this.el.tools.replaceChildren(
      b('chat', this.chatOpen ? 'Ocultar crónica' : 'Ver crónica', () => { this.chatOpen = !this.chatOpen; this.unread = 0; this.renderTools(); }, this.unread),
      b('bulb', this.guide ? 'Ocultar la guía' : 'Mostrar la guía', () => { this.guide = !this.guide; localStorage.setItem('ambar.guia', this.guide ? '1' : '0'); this.renderTools(); if (this.view) this.render(); toast(this.guide ? 'Guía activada.' : 'Guía desactivada. El signo ? sigue disponible.'); }),
      b('hand', 'Costes', () => this.costsDialog()),
      b('book', 'Reglas', () => this.rulesDialog()),
      b(muted ? 'mute' : 'sound', muted ? 'Activar sonido' : 'Silenciar', () => { setMuted(!muted); this.renderTools(); }),
      b('exit', 'Salir', () => this.onExit()));
    this.el.side.hidden = !this.chatOpen;
  }

  // ---------------------------------------------------------------- llegada de estados
  push(view, now) {
    if (now) this.offset = now - Date.now();
    this.queue.push(view);
    this.drain();
  }
  async drain() {
    if (this.busy) return;
    this.busy = true;
    try { while (this.queue.length && !this.dead) await this.take(this.queue.shift()); } finally { this.busy = false; }
  }
  async take(v) {
    const first = !this.view, swapped = !first && this.view.you !== v.you;
    const news = first ? [] : v.log.filter(e => e.id > this.seen);
    if (first) { this.syncBoard(v); if (v.dice) this.scene.setDice(v.dice.v); v.log.forEach(e => this.write(e, v)); }
    this.seen = v.log.at(-1)?.id ?? 0;
    if (swapped) { this.modal?.close(); this.mode = null; }
    const late = this.queue.length > 4; // si se acumulan jugadas, no esperes a las animaciones
    for (const e of news) {
      if (e.t === 'roll' || e.t === 'nudge') {
        play('dice');
        this.say(v, e.t === 'roll' ? `${this.who(v, e.p)} ${e.p === v.you ? 'tiras' : 'tira'} los dados…` : `${this.who(v, e.p)} ${e.p === v.you ? 'pules' : 'pule'} el destino…`);
        if (late) this.scene.setDice(e.v); else await this.scene.rollDice(e.v);
        if (this.dead) return;
      }
      this.write(e, v);
    }
    this.view = v; this.hint = null;
    if (news.some(e => e.t === 'turn' || e.t === 'roll') && v.phase !== 'raider') this.mode = null;
    this.syncBoard(v);
    this.render();
    this.reap(v, news, late);
    for (const e of news) this.effect(e, v);
  }
  /** Anima la producción de esta tirada. */
  reap(v, news, late) {
    if (v.dice?.done && news.some(e => ['roll', 'nudge', 'gain', 'seven'].includes(e.t)) && (news.some(e => e.t === 'gain' || e.t === 'seven') || v.phase === 'main')) this.scene.pulse(v.dice.v[0] + v.dice.v[1]);
    const rolled = news.some(e => e.t === 'gain') && v.dice?.done && !news.some(e => e.t === 'playCard' || e.t === 'build') ? v.dice.v[0] + v.dice.v[1] : null;
    if (rolled && rolled !== 7 && !late) this.harvest(rolled);
  }
  syncBoard(v) { this.scene.sync(v, this.colors); }
  effect(e, v) {
    const fx = { ...this.sounds, build: 'build', raider: 'raider', playCard: 'card', buyCard: 'card', trade: 'trade', bankTrade: 'trade', offering: 'amber', bribe: 'amber', win: 'win' }[e.t];
    if (fx) play(fx);
    if (e.t === 'turn' && e.p === v.you) { play('turn'); this.banner('¡Te toca!'); }
    if (e.t === 'gain') { if (e.p === v.you) play('gain'); this.float(e.p, e.got); }
    if (e.t === 'steal' && e.from === v.you) toast(`${v.players[e.p].name} te roba 1 de ${RES_NAME[e.res].toLowerCase()}.`, 'bad');
    if (e.t === 'steal' && e.p === v.you) toast(`Robas 1 de ${RES_NAME[e.res].toLowerCase()} a ${v.players[e.from].name}.`);
    if (e.t === 'route') toast(`${v.players[e.p].name} consigue la Gran Ruta.`);
    if (e.t === 'guard') toast(`${v.players[e.p].name} consigue la Guardia de la Isla.`);
  }
  float(p, got) {
    const card = this.el.players.children[p]; if (!card) return;
    const r = card.getBoundingClientRect(), small = innerWidth < 760;
    const f = h('div.gain', bagChips(got));
    f.style.left = `${small ? r.left + 6 : r.right + 8}px`; f.style.top = `${small ? r.bottom + 4 : r.top + 10}px`;
    this.el.fly.append(f); setTimeout(() => f.remove(), 1900);
  }

  /** Cada recurso sale volando de su casilla a la mano de quien lo recibe. */
  harvest(sum) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || document.hidden) return;
    const v = this.view; let n = 0;
    for (const t of getBoard(v.seed).tiles) {
      if (t.num !== sum || t.id === v.raider) continue;
      const res = produces(v, t); if (!res) continue;
      const from = this.scene.project(this.scene.tile(t.id));
      for (const x of t.verts) {
        const b = v.buildings[x]; if (!b) continue;
        const to = (b.p === v.you ? this.el.dock.querySelector(`.res.r-${res}`) : this.el.players.children[b.p])?.getBoundingClientRect(); if (!to) continue;
        for (let k = 0; k < (b.type === 'city' ? 2 : 1); k++) {
          const f = h(`span.seed.r-${res}`, icon(res)); this.el.fly.append(f);
          const dx = to.left + to.width / 2 - from.x, dy = to.top + to.height / 2 - from.y;
          const a = f.animate([{ transform: `translate(${from.x}px,${from.y}px) scale(.3)`, opacity: 0 }, { transform: `translate(${from.x}px,${from.y - 46}px) scale(1.25)`, opacity: 1, offset: 0.3 }, { transform: `translate(${from.x + dx}px,${from.y + dy}px) scale(.6)`, opacity: 0.9 }], { duration: 1000, delay: n++ * 90, easing: 'cubic-bezier(.4,0,.3,1)', fill: 'both' });
          a.onfinish = () => f.remove();
        }
      }
    }
  }
  banner(text) { const b = h('div.banner', text); this.el.fly.append(b); setTimeout(() => b.remove(), 1500); }

  // ---------------------------------------------------------------- crónica
  who(v, p) { return p === v.you ? 'Tú' : v.players[p].name; }
  write(e, v) {
    const N = p => h('b', { style: { '--c': `var(--p${this.colors(p)})` } }, v.players[p].name);
    const lines = {
      build: () => [N(e.p), ` construye ${{ road: 'un camino', settlement: 'un poblado', city: 'una villa', lighthouse: 'un faro' }[e.type]}`],
      gain: () => [N(e.p), ' recibe ', bagChips(e.got)],
      roll: () => [N(e.p), ` saca ${e.v[0]} + ${e.v[1]} = ${e.v[0] + e.v[1]}`],
      nudge: () => [N(e.p), ` pule el destino: ahora suma ${e.v[0] + e.v[1]}`],
      seven: () => ['Sale un 7: se mueve el Encapuchado'],
      discard: () => [N(e.p), ` descarta ${plural(e.n, 'recurso', 'recursos')}`],
      raider: () => [N(e.p), ' mueve al Encapuchado'],
      steal: () => [N(e.p), ' roba ', e.res ? chip(e.res, 1) : '1 recurso', ' a ', N(e.from)],
      offering: () => [N(e.p), ` hace su ${['1.ª', '2.ª', '3.ª'][e.n - 1]} ofrenda en la laguna`],
      bribe: () => [N(e.p), ' soborna al Encapuchado, que vuelve a la laguna'],
      buyCard: () => [N(e.p), ' compra una carta de expedición'],
      playCard: () => [N(e.p), ` juega ${CARDS[e.card].name}`],
      bankTrade: () => [N(e.p), ' cambia con el banco ', chip(e.give, e.n), ' por ', chip(e.want, 1)],
      offer: () => [N(e.p), ' ofrece ', bagChips(e.give), ' por ', bagChips(e.want)],
      trade: () => [N(e.p), ' cierra un trato con ', N(e.with)],
      route: () => [N(e.p), ` logra la Gran Ruta (${e.n})`],
      guard: () => [N(e.p), ' logra la Guardia de la Isla'],
      win: () => [N(e.p), ' gana la partida'],
      turn: () => null, ...this.lines?.(e, N, v),
    };
    const L = lines[e.t]?.();
    if (L) this.line(h(`p${e.t === 'roll' ? '.sep' : ''}`, L));
  }
  line(node) {
    const l = this.el.log; l.append(node);
    while (l.children.length > 120) l.firstChild.remove();
    l.scrollTop = l.scrollHeight;
  }
  chat({ from, text }) {
    this.line(h('p.msg', h('b', { style: { '--c': `var(--p${this.colors(from)})` } }, this.view.players[from].name), ` ${text}`));
    if (!this.chatOpen) { this.unread++; this.renderTools(); toast(`${this.view.players[from].name}: ${text}`); }
  }

  // ---------------------------------------------------------------- dibujo
  get mine() { return waitingFor(this.view).includes(this.view.you); }
  get hand() { return this.view.players[this.view.you].hand; }
  do(action) { this.mode = null; this.act(this.view.you, action); }
  setMode(m) { this.hint = null; this.mode = this.mode && m && this.mode.kind === m.kind && !m.card ? null : m; this.render(); }

  render() {
    const key = document.activeElement?.dataset?.k;
    this.renderPlayers(); this.renderPrompt(); this.renderOffer(); this.renderDock(); this.renderTargets(); this.forced();
    if (key) this.root.querySelector(`[data-k="${key}"]`)?.focus({ preventScroll: true });
    if (this.view.phase === 'over' && !this.winModal) this.showWinner();
  }

  stats(p, i, v) {
    return [
        h('span', { title: 'Cartas de expedición' }, icon('card'), String(p.cardCount)),
        h(`span${v.guard === i ? '.title' : ''}`, { title: v.guard === i ? 'Guardia de la Isla: 2 puntos' : 'Vigías jugados' }, icon('shield'), String(p.lookouts)),
        h(`span${v.route === i ? '.title' : ''}`, { title: v.route === i ? 'Gran Ruta: 2 puntos' : 'Ruta más larga' }, icon('road'), String(p.route)),
        !isClassic(v) && h('span', { title: 'Ofrendas' }, icon('offering'), String(p.offerings))];
  }
  renderPlayers() {
    const v = this.view, now = waitingFor(v);
    this.el.players.replaceChildren(...v.players.map((p, i) => h(`button.player${i === currentPlayer(v) && v.phase !== 'over' ? '.active' : ''}`, { 'data-k': `p${i}`, title: `Ver la ficha de ${p.name}`, onclick: () => this.showPlayer(i), style: { '--c': `var(--p${this.colors(i)})`, '--w': `${Math.min(100, p.points / v.target * 100)}%` } },
      h('span.avatar', icon(i === v.you ? 'star' : 'settlement')),
      h('span.who', h('strong', p.name), h('em', now.includes(i) && v.phase !== 'over' ? (i === v.you ? 'te toca' : 'pensando…') : this.seatNote?.(i) || (i === v.you ? 'tú' : ''))),
      h('span.points', { title: `${p.points} de ${v.target} puntos` }, String(p.points), h('small', `/${v.target}`)),
      h('span.bar', h('i')),
      h('span.stats',
        h('span', { title: 'Recursos en la mano' }, icon('hand'), String(p.handCount)),
        this.stats(p, i, v)))));
  }
  showPlayer(i) {
    const v = this.view, p = v.players[i], row = (ic, name, val, note) => h('div.fact', icon(ic, 'big'), h('div', h('b', name), h('small', note)), h('strong', String(val)));
    this.open(p.name, () => h('div.facts',
      row('star', 'Puntos de prestigio', `${p.points} de ${v.target}`, i === v.you ? 'Incluye tus Reliquias secretas' : 'Sin contar posibles Reliquias secretas'),
      row('hand', 'Recursos', p.handCount, p.handCount > 8 ? 'Más de 8: tendrá que descartar si sale un 7' : 'Con más de 8 se descarta al salir un 7'),
      row('card', 'Cartas de expedición', p.cardCount, 'Sin jugar todavía'),
      row('shield', 'Vigías jugados', p.lookouts, v.guard === i ? 'Tiene la Guardia de la Isla: 2 puntos' : 'Desde 3, quien más tenga gana 2 puntos'),
      row('road', 'Ruta más larga', p.route, v.route === i ? 'Tiene la Gran Ruta: 2 puntos' : `Desde ${ROUTE_MIN}, la más larga gana 2 puntos`),
      !isClassic(v) && row('offering', 'Ofrendas', `${p.offerings} de 3`, '1 punto cada una'),
      h('p.note', `En el tablero: ${plural(count(v, i, 'settlement'), 'poblado', 'poblados')}, ${plural(count(v, i, 'city'), 'villa', 'villas')} y ${plural(count(v, i, 'lighthouse'), 'faro', 'faros')}.`)));
  }

  say(v, text) { this.el.prompt.replaceChildren(h('p.now', text)); }
  /** Ficha de ayuda que corresponde a lo que pasa ahora. */
  topic() {
    const v = this.view, me = v.you;
    if (v.phase === 'discard') return v.discards[me] ? 'discard' : 'wait';
    if (v.trade && v.trade.from !== me && v.trade.replies[me] === null) return 'reply';
    if (currentPlayer(v) !== me || v.phase === 'over') return 'wait';
    if (v.phase === 'setup') return v.setup.last === null ? 'setupSettlement' : 'setupRoad';
    if (v.phase === 'main') return v.trade ? 'trade' : this.mode?.kind ?? 'main';
    return v.phase;
  }
  situation(v, btn, { me, cur, name, sum }) {
    let text, extra = [];
    if (v.phase === 'over') { text = `${v.players[v.winner].name} gana la partida`; extra = [btn('res', 'Ver resultado', () => this.showWinner())]; }
    else if (this.mode && cur === me) {
      text = { road: '¿Dónde va el camino?', settlement: '¿Dónde fundas el poblado?', city: '¿Qué poblado crece a villa?', lighthouse: '¿Qué poblado tendrá faro?', raider: '¿Adónde va el Encapuchado?', season: '¿Qué casilla producirá?', shortcut: '¿Dónde va el camino gratis?' }[this.mode.kind];
      extra = [btn('cancel', 'Cancelar', () => this.setMode(null), 'ghost')];
    } else if (v.phase === 'setup') {
      const road = v.setup.last !== null, n = v.setup.i < v.players.length ? 'primer' : 'segundo';
      text = cur === me ? (road ? 'Tiende un camino' : `Funda tu ${n} poblado`) : `${name} coloca su ${n} ${road ? 'camino' : 'poblado'}`;
    } else if (v.phase === 'discard') text = v.discards[me] ? `Descarta ${v.discards[me]}` : `Esperando los descartes de ${list(Object.keys(v.discards).map(i => v.players[i].name))}`;
    else if (cur !== me) text = { roll: `Turno de ${name}`, fate: `${name} saca un ${sum}`, raider: `${name} mueve al Encapuchado`, main: `Turno de ${name}` }[v.phase];
    else if (v.phase === 'roll') { text = 'Te toca: tira los dados'; extra = [h('button.primary.go', { 'data-k': 'roll', onclick: () => this.do({ type: 'roll' }) }, icon('dice'), 'Tirar los dados')]; }
    else if (v.phase === 'fate') {
      text = `Has sacado un ${sum}`;
      const move = delta => { const die = v.dice.v.findIndex(d => d + delta >= 1 && d + delta <= 6); return die < 0 ? null : h('button.fate', { 'data-k': `f${delta}`, onclick: () => this.do({ type: 'fate', die, delta }) }, h('b', `Cambiar a ${sum + delta}`), this.preview(sum + delta), h('small.price', 'cuesta ', chip('amber', 1))); };
      extra = [move(-1), h('button.primary.fate', { 'data-k': 'keep', onclick: () => this.do({ type: 'fate' }) }, h('b', `Dejar el ${sum}`), this.preview(sum), h('small.price', 'gratis')), move(1)];
    } else if (v.phase === 'raider') text = 'Mueve al Encapuchado';
    else { text = v.trade ? 'Esperando respuestas' : v.turn.wind ? 'Viento a favor: banco a 2:1' : 'Elige qué hacer'; extra = v.trade ? [] : [btn('end', 'Terminar turno', () => this.do({ type: 'endTurn' }))]; }

    return { text, extra, at: { roll: 0, fate: 1, discard: 1, raider: 1, main: 2 }[v.phase], names: ['Dados', 'Resultado', 'Acciones'] };
  }
  renderPrompt() {
    const v = this.view, me = v.you, cur = currentPlayer(v), name = v.players[cur].name, sum = v.dice ? v.dice.v[0] + v.dice.v[1] : null;
    const btn = (k, text, onclick, cls = 'primary') => h(`button.${cls}`, { onclick, 'data-k': k }, text);
    const topic = this.topic();
    const { text, extra, at, names } = this.situation(v, btn, { me, cur, name, sum });
    const steps = cur === me && at !== undefined && h('ol.steps', names.map((s, i) => h(`li${i < at ? '.done' : i === at ? '.on' : ''}`, i < at ? icon('check') : h('i', String(i + 1)), s)));
    const aid = v.phase !== 'over' && h('div.aid',
      h('button.ghost.small', { 'data-k': 'why', onclick: () => this.showHelp(topic) }, '? Ayuda'),
      this.mine && !v.trade && !this.mode && v.phase !== 'discard' && v.phase !== 'roll' && h('button.ghost.small', { 'data-k': 'hint', onclick: () => this.askHint() }, icon('bulb'), 'Dame una pista'));
    this.el.prompt.classList.toggle('mine', this.mine);
    this.el.prompt.replaceChildren(...[steps,
      h('p.now', sum && v.phase === 'main' && !this.noSum && h('span.sum', { title: `Dados: ${v.dice.v.join(' + ')}` }, String(sum)), text, h('span.clock')),
      this.guide && this.help[topic]?.lead && v.phase !== 'over' && h('p.lead2', this.help[topic].lead),
      this.badge?.(),
      this.hint && h('div.hint', icon('bulb', 'big'), h('p', this.hint.text), this.hint.run && h('button.primary.small', { 'data-k': 'dohint', onclick: this.hint.run }, this.hint.label ?? 'Hacerlo')),
      extra.length && h('div.acts', extra), aid].filter(Boolean));
    this.tick();
  }

  // ---------------------------------------------------------------- ayuda y pistas
  get help() { return HELP; }
  costOf(k) { return costs(this.view)[k]; }
  rate(r) { return bankRate(this.view, this.view.you, r); }
  bot() { return botAction(this.view, this.view.you); }
  rulesDialog() { showRules(this.view?.target, this.view?.mode); }
  costsDialog() { dialog('Costes', () => costTable(this.view?.target, this.view?.mode)); }
  showHelp(key, more) {
    const x = this.help[key]; if (!x) return;
    this.open(x.title, close => h('div.help', h('div.what', icon(x.icon, 'huge'), h('p', x.what)),
      this.costOf(key) && h('p', 'Cuesta ', h('span.chips', bagChips(this.costOf(key)))),
      more,
      h('h3', 'Cómo se hace'), h('ol', x.how.map(s => h('li', s))), h('p.tipbox', icon('bulb'), h('span', h('b', 'Consejo: '), x.tip)),
      h('div.acts', h('button', { onclick: () => { close(); this.rulesDialog(); } }, 'Ver todas las reglas'))));
  }
  /** Cómo puede conseguir este jugador un recurso, con sus números reales. */
  sources(r) {
    const v = this.view, me = v.you, b = getBoard(v.seed), terrain = TERRAIN_OF[r];
    const mine = b.tiles.filter(t => t.terrain === terrain && t.verts.some(x => v.buildings[x]?.p === me));
    const nums = [...new Set(mine.map(t => t.num))].sort((x, y) => x - y), all = [...new Set(b.tiles.filter(t => t.terrain === terrain).map(t => t.num))].sort((x, y) => x - y);
    const blocked = mine.some(t => t.id === v.raider), rates = RES.filter(x => x !== r && this.hand[x] >= bankRate(v, me, x));
    return h('ul.ways',
      h('li', chip(r), nums.length ? `Recibes ${low(r)} cuando sale ${list(nums)}.` : `Aún no produces ${low(r)}. La da ${TERRAIN_INFO[terrain].nombre} (números ${list(all)}).`),
      blocked && h('li', icon('bribe'), 'El Encapuchado bloquea una de esas casillas.'),
      h('li', icon('trade'), rates.length ? `Puedes cambiar ya con el banco ${list(rates.map(x => `${bankRate(v, me, x)} de ${low(x)}`))} por 1.` : `El banco te da 1 por ${Math.min(...RES.filter(x => x !== r).map(x => bankRate(v, me, x)))} iguales, o puedes proponer un trato a la mesa.`));
  }
  showResource(r) {
    const uses = this.useOf?.(r) ?? Object.entries(costs(this.view)).filter(([, c]) => c[r]).map(([k, c]) => `${PIECE_NAME[k] ?? 'Expedición'} (${c[r]})`);
    if (r === 'amber' && !this.useOf) uses.push('Ofrendas (2, 3 y 4)', 'Pulir el destino (1)', 'Sobornar (1)');
    this.open(RES_NAME[r], () => h('div.help', h('div.bigart', resArt(r), h('b', String(this.hand[r]))), h('h3', 'Para qué sirve'), h('p', `${list(uses)}.`), h('h3', 'Cómo conseguir más'), this.sources(r)));
  }
  lacking(cost) { return RES.filter(r => (cost?.[r] ?? 0) > this.hand[r]).map(r => [r, cost[r] - this.hand[r]]); }

  describe(a) {
    const v = this.view, N = i => v.players[i]?.name;
    if (a.type === 'place') return v.setup.last === null ? `Prueba aquí: ${this.siteText(a.at)}` : 'Este camino apunta hacia el mejor cruce libre cercano.';
    if (a.type === 'fate') { const s = v.dice.v[0] + v.dice.v[1]; return a.die == null ? `Deja el ${s}: cambiarlo no compensa el ámbar.` : `Cámbialo a ${s + a.delta}: te sale a cuenta.`; }
    if (a.type === 'raider') return `Llévalo a esa casilla${a.victim != null ? ` y roba a ${N(a.victim)}` : ''}: es donde más frena a tus rivales.`;
    if (a.type === 'build') return { road: 'Construye este camino para acercarte a un buen sitio.', settlement: `Funda aquí: ${a.piece === 'settlement' ? this.siteText(a.at) : ''}`, city: 'Convierte este poblado en villa: es de los que más produce.', lighthouse: 'Pon un faro aquí: ganas 1 punto más y mejores cambios con el banco.' }[a.piece];
    if (a.type === 'bankTrade') return `Cambia ${bankRate(v, v.you, a.give)} de ${low(a.give)} por 1 de ${low(a.want)} en el banco: te acerca a tu próxima construcción.`;
    if (a.type === 'offer') return `Propón a la mesa 1 de ${low(RES.find(r => a.give[r]))} por 1 de ${low(RES.find(r => a.want[r]))}.`;
    if (a.type === 'playCard') return `Juega tu carta ${CARDS[a.card].name}. ${CARDS[a.card].text}`;
    return { offering: 'Haz una ofrenda: es 1 punto seguro.', buyCard: 'Compra una carta de expedición con lo que te sobra.', bribe: 'Soborna al Encapuchado: bloquea una casilla importante para ti.', endTurn: 'No hay nada mejor ahora. Guarda tus recursos y termina el turno.' }[a.type] ?? 'Sigue adelante.';
  }
  askHint() {
    const v = this.view, a = this.bot(), text = this.describe(a);
    const spot = a.at ?? (a.type === 'raider' ? a.tile : undefined);
    if (a.type === 'build') this.mode = { kind: a.piece };
    this.hint = { text, run: () => this.do(a), label: a.type === 'endTurn' ? 'Terminar turno' : a.type === 'place' ? 'Colocar aquí' : 'Hacerlo' };
    this.render();
    if (spot !== undefined && spot !== null) this.scene.focus(spot);
  }

  // ---------------------------------------------------------------- etiqueta sobre el tablero
  siteText(x) {
    const b = getBoard(this.view.seed), tiles = b.verts[x].tiles.map(t => b.tiles[t]).filter(t => produces(this.view, t));
    const odds = [...new Set(tiles.map(t => t.num))].reduce((n, k) => n + PIPS[k], 0);
    return `da ${list([...new Set(tiles.map(t => low(produces(this.view, t))))])} en ${odds} de cada 36 tiradas.`;
  }
  tipContent(i) {
    const v = this.view, b = getBoard(v.seed), me = v.you;
    const odds = n => `sale en ${plural(PIPS[n], 'tirada', 'tiradas')} de cada 36`;
    const owners = t => [...new Set(t.verts.map(x => v.buildings[x]?.p).filter(p => p !== undefined))];
    const site = x => h('div.yield', b.verts[x].tiles.filter(t => produces(v, b.tiles[t])).map(t => h('span', chip(TERRAIN_RES[b.tiles[t].terrain]), h('b', String(b.tiles[t].num)))));
    if (i.type === 'lagoon') return [h('b', 'Laguna'), h('p', isClassic(v) ? 'El Encapuchado empieza aquí la partida.' : 'Aquí se hacen las ofrendas de ámbar. El Encapuchado vuelve a ella cuando lo sobornan.')];
    if (i.type === 'harbor') { const r = b.harbors[i.id].res; return [h('b', r ? `Muelle de ${low(r)}` : 'Muelle general'), h('p', r ? `Con una construcción en él, cambias 2 de ${low(r)} por 1 de lo que quieras.` : 'Con una construcción en él, cambias 3 recursos iguales por 1.')]; }
    if (i.type === 'tile') {
      const t = b.tiles[i.id], who = owners(t);
      if (!produces(v, t)) return [h('b', 'Desierto'), h('p', 'No produce nada en esta modalidad.')];
      return [h('b', TERRAIN_INFO[t.terrain].nombre, ' ', chip(TERRAIN_RES[t.terrain])), h('p', `Da ${low(TERRAIN_RES[t.terrain])} con un ${t.num}: ${odds(t.num)}.`),
        t.id === v.raider ? h('p.warn', 'Bloqueada por el Encapuchado.') : h('p', who.length ? `Produce para ${list(who.map(p => p === me ? 'ti' : v.players[p].name))}.` : 'Nadie construye aquí todavía.')];
    }
    const kind = v.phase === 'setup' ? (v.setup.last === null ? 'settlement' : 'road') : v.phase === 'raider' ? 'raider' : this.mode?.kind;
    if (kind === 'settlement') {
      const q = b.verts[i.id], power = [...new Set(q.tiles.map(t => b.tiles[t]).filter(t => produces(v, t)).map(t => t.num))].reduce((n, k) => n + PIPS[k], 0);
      return [h('b', power >= 11 ? 'Muy buen sitio' : power >= 8 ? 'Buen sitio' : 'Sitio que produce poco'), site(i.id), h('p', `Cobras en ${power} de cada 36 tiradas.`),
        q.harbor !== undefined && h('p', q.harbor ? `Con muelle: 2 de ${low(q.harbor)} por 1.` : 'Con muelle: 3 iguales por 1.')];
    }
    if (kind === 'city') return [h('b', 'Pasa a producir el doble'), site(i.id), h('p', '+1 punto')];
    if (kind === 'lighthouse') return [h('b', 'Faro en la costa'), h('p', '+1 punto, banco a 3:1 y casillas protegidas. Sigue produciendo 1.')];
    if (kind === 'road' || kind === 'shortcut') {
      const e = b.edges[i.id], free = [e.a, e.b].find(x => !v.buildings[x] && b.verts[x].adj.every(y => !v.buildings[y]));
      return [h('b', free !== undefined ? 'Lleva a un sitio para fundar' : 'Alarga tu ruta'), free !== undefined ? site(free) : h('p', `Tu ruta más larga mide ${v.players[me].route}.`)];
    }
    const t = b.tiles[i.id], who = owners(t);
    if (kind === 'season') { const y = yieldFor(v, null, i.id); return [h('b', TERRAIN_INFO[t.terrain].nombre), who.length ? who.map(p => h('p', `${p === me ? 'Tú recibes' : `${v.players[p].name} recibe`} `, h('span.chips', bagChips(y[p])))) : h('p', 'Nadie recibiría nada.')]; }
    const prey = victims(v, me, i.id);
    return [h('b', `Bloquear ${TERRAIN_INFO[t.terrain].nombre}${produces(v, t) ? ` ${t.num}` : ''}`), h('p', prey.length ? `Robas 1 recurso a ${list(prey.map(p => v.players[p].name)).replace(/ y ([^y]*)$/, ' o $1')}.` : 'No podrás robar a nadie aquí.'), who.includes(me) && h('p.warn', 'Ojo: también bloquea tu producción.')];
  }
  setTip(i) {
    const same = i && this.tipFor && i.type === this.tipFor.type && i.id === this.tipFor.id;
    if (same || (!i && !this.tipFor)) return;
    this.tipFor = i; this.el.tip.hidden = !i || !this.view;
    if (!i || !this.view) return;
    const touch = matchMedia('(hover: none)').matches;
    this.el.tip.classList.toggle('live', i.type === 'mark');
    this.el.tip.replaceChildren(...this.tipContent(i).flat().filter(Boolean), i.type === 'mark' ? (touch ? h('button.primary.small', { onclick: () => this.scene.confirm() }, 'Confirmar') : h('small', 'Pulsa para confirmar')) : '');
    this.placeTip();
  }
  placeTip() {
    if (!this.tipFor || this.el.tip.hidden) return;
    const p = this.scene.spot(this.tipFor); if (!p) return;
    const { x, y } = this.scene.project(p), w = this.el.tip.offsetWidth, ht = this.el.tip.offsetHeight, up = y - ht - 34, top = innerWidth < 761 ? this.el.prompt.getBoundingClientRect().bottom : 0;
    this.el.tip.style.transform = `translate(${Math.round(Math.max(8, Math.min(innerWidth - w - 8, x - w / 2)))}px,${Math.round(up > top + 4 ? up : y + 30)}px)`;
  }
  /** Lo que ganarías tú con esa suma. */
  preview(sum) {
    if (sum === 7) return h('small', 'Encapuchado');
    const got = yieldFor(this.view, sum)[this.view.you];
    return total(got) ? h('span.chips', bagChips(got)) : h('small', 'no te da nada');
  }
  tick() {
    const c = this.el.prompt.querySelector('.clock'); if (!c || !this.view) return;
    const left = this.view.deadline ? Math.max(0, Math.ceil((this.view.deadline - Date.now() - this.offset) / 1000)) : null;
    c.textContent = left === null ? '' : `${left} s`;
    c.classList.toggle('late', left !== null && left <= 10);
  }

  renderOffer() {
    const v = this.view, t = v.trade, box = this.el.table;
    if (!t || (t.from !== v.you && t.replies[v.you] === undefined)) { box.hidden = true; return; }
    box.hidden = false;
    const deal = (a, A, b, B) => h('div.deal', h('div', h('small', a), h('span.chips', bagChips(A))), icon('trade'), h('div', h('small', b), h('span.chips', bagChips(B))));
    if (t.from === v.you) {
      box.replaceChildren(h('h3', 'Tu oferta'), deal('Das', t.give, 'Recibes', t.want),
        h('ul', Object.entries(t.replies).map(([i, r]) => h('li', h('b', v.players[i].name), r === null ? h('span', 'Pensando…') : r ? h('button.primary.small', { onclick: () => this.do({ type: 'closeTrade', with: Number(i) }) }, 'Cerrar trato') : h('span', 'No le interesa')))),
        h('button.ghost', { onclick: () => this.do({ type: 'closeTrade' }) }, 'Retirar oferta'));
    } else {
      const can = covers(this.hand, t.want), done = t.replies[v.you] !== null;
      box.replaceChildren(h('h3', `${v.players[t.from].name} te propone un trato`), deal('Recibes', t.give, 'Das', t.want),
        done ? h('p', t.replies[v.you] ? 'Has aceptado. A ver con quién cierra.' : 'Lo has rechazado.')
          : h('div.acts', h('button.primary', { disabled: !can, 'data-k': 'yes', onclick: () => this.do({ type: 'reply', id: t.id, yes: true }) }, can ? 'Aceptar' : 'No tienes lo que pide'), h('button', { 'data-k': 'no', onclick: () => this.do({ type: 'reply', id: t.id, yes: false }) }, 'Rechazar')));
    }
  }

  actions(action, free) {
    const v = this.view, me = v.you, p = v.players[me];
    const pieces = Object.keys(PIECES).map(k => {
      const why = !(PIECES[k] - count(v, me, k)) ? 'No te quedan piezas' : free && !targets(v, me, k).length ? { lighthouse: 'Necesitas un poblado costero', city: 'Necesitas un poblado', settlement: 'Alarga antes un camino', road: 'No hay sitio' }[k] : '';
      return action(k, PIECE_NAME[k], costs(v)[k], why, () => this.setMode({ kind: k }));
    });
    const next = OFFERING_COST[p.offerings], haunted = v.raider !== null && getBoard(v.seed).tiles[v.raider].verts.some(x => v.buildings[x]?.p === me);
    return [pieces,
      action('card', 'Expedición', costs(v).card, v.deck ? '' : 'No quedan cartas', () => this.do({ type: 'buyCard' })),
      !isClassic(v) && action('offering', 'Ofrenda', next ? { amber: next } : null, next ? '' : 'Ya has hecho las tres', () => this.do({ type: 'offering' })),
      !isClassic(v) && haunted && action('bribe', 'Sobornar', { amber: 1 }, '', () => this.do({ type: 'bribe' })),
      action('trade', 'Comerciar', null, total(p.hand) ? '' : 'No tienes recursos', () => this.showTrade())];
  }
  renderDock() {
    const v = this.view, me = v.you, p = v.players[me], free = v.phase === 'main' && currentPlayer(v) === me && !v.trade, old = this.lastHand;
    const bump = r => old && old.you === me && p.hand[r] > old.hand[r];
    this.lastHand = { you: me, hand: { ...p.hand } };
    const chips = h('div.hand', { role: 'group', 'aria-label': 'Tus recursos' }, resOf(v).map(r => h(`button.res.r-${r}${p.hand[r] ? '' : '.none'}${bump(r) ? '.bump' : ''}`, { 'data-k': `r${r}`, title: `${RES_NAME[r]}: para qué sirve y cómo conseguirlo`, 'aria-label': `${p.hand[r]} de ${RES_NAME[r]}. Ver detalles`, onclick: () => this.showResource(r) },
      resArt(r), h('b', String(p.hand[r])), h('small', RES_NAME[r]))));
    const groups = Object.entries((p.cards ?? []).reduce((m, c) => { (m[c.type] ??= []).push(c); return m; }, {}));
    const canPlay = l => free && !v.turn.played && l.some(c => c.turn < v.turn.n && c.type !== 'relic');
    const cards = groups.length ? h('div.cards', groups.map(([type, l]) => h(`button.xcard${type === 'relic' ? '.relic' : ''}${canPlay(l) ? '.ready' : ''}`, { 'data-k': `c${type}`, onclick: () => this.showCard(type) }, icon(type === 'relic' ? 'star' : type === 'lookout' ? 'shield' : 'card'), h('span', CARDS[type].name, h('small', type === 'relic' ? '+1 punto' : canPlay(l) ? 'Se puede jugar' : 'Más tarde')), l.length > 1 && h('b', `×${l.length}`)))) : null;

    // Clara = se puede usar ya. Oscura = explica qué falta al pulsarla.
    const action = (k, label, cost, why, run, ready0) => {
      const short = this.lacking(cost), lack = short.length ? `Falta ${list(short.map(([r, n]) => `${n} ${low(r)}`))}` : '';
      const status = !free ? (cost ? '' : 'En tu turno') : why || lack || (k === 'trade' ? 'Cambia lo que te sobra' : ready0 ?? '¡Listo!'), ready = free && !why && !lack;
      const explain = () => this.showHelp(k, h('div.state', h(ready ? 'p.ok' : 'p.warn', ready ? 'Puedes hacerlo ahora mismo.' : !free ? `${lack ? `${lack}. ` : ''}Se hace en tu turno, después de tirar los dados.` : `${why || lack}.`), !why && short.map(([r]) => this.sources(r))));
      return h(`div.action${ready ? '.ready' : ''}${this.mode?.kind === k ? '.on' : ''}`,
        h('button.do', { 'data-k': `b${k}`, 'aria-label': `${label}. ${status}`, onclick: ready ? run : explain },
          icon(k, 'big'), h('span', h('b', label), cost && h('span.mini', Object.entries(cost).flatMap(([r, n]) => Array(n).fill(0).map((_, i) => h(`i.r-${r}${p.hand[r] > i ? '' : '.lack'}`, icon(r))))), h('small', status))),
        h('button.q', { 'data-k': `q${k}`, 'aria-label': `Ayuda: ${label}`, title: `Ayuda: ${label}`, onclick: explain }, '?'));
    };
    const scroll = this.el.dock.querySelector('.builds')?.scrollLeft ?? 0;
    this.el.dock.classList.toggle('idle', !free);
    this.el.dock.replaceChildren(h('div.row', chips, cards), h('div.builds', this.actions(action, free)));
    this.el.dock.querySelector('.builds').scrollLeft = scroll;
  }

  /** Marca en el tablero lo que se puede pulsar ahora. */
  renderTargets() {
    const v = this.view, me = v.you;
    let kind = null, pick = null;
    if (currentPlayer(v) === me && v.phase !== 'over') {
      if (v.phase === 'setup') { kind = v.setup.last === null ? 'settlement' : 'road'; pick = at => this.do({ type: 'place', at }); }
      else if (v.phase === 'raider') { kind = 'raider'; pick = tile => this.pickVictim(tile, x => this.do({ type: 'raider', tile, victim: x })); }
      else if (v.phase === 'main' && this.mode) {
        const m = this.mode; kind = m.kind === 'shortcut' ? 'road' : m.kind;
        if (m.kind === 'raider') pick = tile => this.pickVictim(tile, x => this.do({ type: 'playCard', card: 'lookout', tile, victim: x }));
        else if (m.kind === 'season') pick = tile => this.do({ type: 'playCard', card: 'season', tile });
        else if (m.kind === 'shortcut') pick = edge => this.pickResource(res => this.do({ type: 'playCard', card: 'shortcut', edge, res }));
        else pick = at => this.do({ type: 'build', piece: m.kind, at });
      }
    }
    const ids = kind ? targets(v, me, kind) : [];
    if (v.phase === 'raider' && pick && !ids.length) { this.do({ type: 'raider' }); return; } // la isla entera está protegida por faros
    if (!ids.length) { this.scene.clearChoice(); return; }
    const piece = PIECES[kind] ? { type: kind, color: COLORS[this.colors(me)] } : null;
    const stars = this.guide && kind === 'settlement' && ids.length > 3 ? [...ids].sort((a, b) => vertexScore(v, me, b) - vertexScore(v, me, a)).slice(0, 3) : [];
    this.scene.choose({ road: 'edge', raider: 'tile', season: 'tile' }[kind] ?? 'vert', ids, id => pick(id), { ghost: piece, stars });
  }
  key(e) {
    if (e.target.closest?.('input,select,dialog,button')) { if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return; if (e.target.closest('input,select,dialog')) return; }
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { this.scene.step(e.key === 'ArrowRight' ? 1 : -1); document.activeElement?.blur(); }
    else if (e.key === 'Enter') this.scene.confirm();
    else if (e.key === 'Escape' && this.mode) this.setMode(null);
  }

  // ---------------------------------------------------------------- diálogos
  open(...args) { this.modal?.close(); const m = this.modal = dialog(...args); return m; }
  forced() { // el descarte no se puede aplazar
    const v = this.view, n = v.phase === 'discard' ? v.discards[v.you] : 0;
    if (!n) { if (this.discarding) { this.discarding = false; this.modal?.close(); } return; }
    if (this.discarding) return;
    const give = zero(), body = h('div');
    const draw = () => body.replaceChildren(h('p', `Tienes demasiados recursos. Elige ${n} para descartar.`), this.steppers(give, r => this.hand[r], draw, n),
      h('div.acts', h('button', { onclick: () => { Object.assign(give, botAction(v, v.you).give); draw(); } }, icon('bulb'), 'Elige por mí'), h('button.primary', { disabled: total(give) !== n, onclick: () => this.do({ type: 'discard', give }) }, `Descartar ${total(give)} de ${n}`)));
    draw();
    this.open('Descarte', () => body, { closable: false });
    this.discarding = true;
  }
  steppers(bag, max, redraw, cap = Infinity) {
    const step = (r, d) => { bag[r] += d; redraw(); };
    return h('div.steppers', resOf(this.view).map(r => h('div', chip(r), h('span', RES_NAME[r]),
      h('button.small', { disabled: !bag[r], 'aria-label': `Quitar ${RES_NAME[r]}`, onclick: () => step(r, -1) }, '−'), h('b', String(bag[r])),
      h('button.small', { disabled: bag[r] >= max(r) || total(bag) >= cap, 'aria-label': `Añadir ${RES_NAME[r]}`, onclick: () => step(r, 1) }, '+'))));
  }
  pickVictim(tile, done) {
    const v = this.view, list = victims(v, v.you, tile);
    if (list.length < 2) { done(list[0] ?? null); return; }
    this.open('¿A quién robas?', close => h('div.choices', list.map(i => h('button', { style: { '--c': `var(--p${this.colors(i)})` }, onclick: () => { close(); done(i); } }, h('b', v.players[i].name), h('small', plural(v.players[i].handCount, 'recurso', 'recursos'))))));
  }
  pickResource(done) {
    this.open('Elige un recurso', close => h('div.choices', resOf(this.view).map(r => h('button', { disabled: this.view.bank && !this.view.bank[r], onclick: () => { close(); done(r); } }, chip(r), RES_NAME[r]))));
  }
  showCard(type) {
    const v = this.view, me = v.players[v.you], own = me.cards.filter(c => c.type === type);
    const why = type === 'relic' ? 'Ya cuenta en tu puntuación. Nadie más la ve.' : currentPlayer(v) !== v.you || v.phase !== 'main' || v.trade ? 'Podrás jugarla en tu turno, después de tirar.' : v.turn.played ? 'Ya has jugado una carta este turno.' : !own.some(c => c.turn < v.turn.n) ? 'La has comprado este turno. Espera al siguiente.' : '';
    this.open(CARDS[type].name, close => [h('p', CARDS[type].text), why ? h('p.note', why) : h('div.acts', h('button.primary', {
      onclick: () => {
        close();
        if (type === 'lookout') { if (targets(v, v.you, 'raider').length) this.setMode({ kind: 'raider', card: true }); else this.do({ type: 'playCard', card: type }); }
        else if (type === 'season') this.setMode({ kind: 'season', card: true });
        else if (type === 'shortcut') { if (count(v, v.you, 'road') < PIECES.road && targets(v, v.you, 'road').length) this.setMode({ kind: 'shortcut', card: true }); else this.pickResource(res => this.do({ type: 'playCard', card: type, res })); }
        else this.do({ type: 'playCard', card: type });
      } }, 'Jugar carta'))]);
  }
  showTrade() {
    const v = this.view, me = v.you, give = zero(), want = zero(), body = h('div');
    let tab = 'bank', from = RES.find(r => this.hand[r] >= this.rate(r)) ?? null, to = null;
    const draw = () => {
      const tabs = h('div.tabs', { role: 'tablist' }, [['bank', 'Banco y muelles'], ['players', 'Con la mesa']].map(([k, t]) => h('button', { role: 'tab', 'aria-selected': String(tab === k), onclick: () => { tab = k; draw(); } }, t)));
      if (tab === 'bank') {
        const pick = (sel, ok, set, label) => h('div.picks', resOf(v).map(r => h('button', { 'aria-pressed': String(sel === r), disabled: !ok(r), onclick: () => { set(r); draw(); } }, chip(r), h('small', label(r)))));
        body.replaceChildren(tabs, h('h3', 'Entregas'), pick(from, r => this.hand[r] >= this.rate(r), r => { from = r; if (to === r) to = null; }, r => `${this.rate(r)} de ${this.hand[r]}`),
          h('h3', 'Recibes 1'), pick(to, r => r !== from && (!v.bank || v.bank[r] > 0), r => { to = r; }, r => RES_NAME[r]),
          h('div.acts', h('button.primary', { disabled: !from || !to, onclick: () => { this.modal.close(); this.do({ type: 'bankTrade', give: from, want: to }); } }, from && to ? `Cambiar ${this.rate(from)} de ${RES_NAME[from].toLowerCase()} por 1 de ${RES_NAME[to].toLowerCase()}` : 'Elige qué cambias')));
      } else {
        body.replaceChildren(tabs, h('div.two', h('div', h('h3', 'Das'), this.steppers(give, r => want[r] ? 0 : this.hand[r], draw)), h('div', h('h3', 'Pides'), this.steppers(want, r => give[r] ? 0 : 9, draw))),
          h('div.acts', h('button.primary', { disabled: !total(give) || !total(want), onclick: () => { this.modal.close(); this.do({ type: 'offer', give, want }); } }, 'Proponer a la mesa')), h('p.note', `Ofertas de este turno: ${v.turn.offers ?? 0} de 5.`));
      }
    };
    draw();
    this.open('Comerciar', () => body, { cls: 'wide' });
  }
  tally(i) {
    const v = this.view, p = v.players[i];
    return { Poblados: count(v, i, 'settlement'), Villas: count(v, i, 'city') * 2, Faros: count(v, i, 'lighthouse') * 2, ...(isClassic(v) ? {} : { Ofrendas: p.offerings }), Títulos: (v.route === i ? 2 : 0) + (v.guard === i ? 2 : 0), Reliquias: p.cards.filter(c => c.type === 'relic').length };
  }
  showWinner() {
    const v = this.view;
    this.winModal?.close();
    const order = v.players.map((_, i) => i).sort((a, b) => v.players[b].points - v.players[a].points);
    this.winModal = dialog(v.winner === v.you && !this.hotseat ? '¡Has ganado!' : `Gana ${v.players[v.winner].name}`, close => [
      h('div.scroll', h('table', h('thead', h('tr', ['', 'Total', ...Object.keys(this.tally(0))].map(x => h('th', x)))),
        h('tbody', order.map(i => h('tr', { style: { '--c': `var(--p${this.colors(i)})` } }, h('th', v.players[i].name), h('td.tot', String(v.players[i].points)), Object.values(this.tally(i)).map(n => h('td', String(n)))))))),
      h('div.acts', this.onAgain && h('button.primary', { onclick: () => { close(); this.onAgain(); } }, 'Jugar otra'), h('button', { onclick: () => { close(); this.onExit(true); } }, 'Volver al inicio'))], { cls: 'wide' });
  }
}
