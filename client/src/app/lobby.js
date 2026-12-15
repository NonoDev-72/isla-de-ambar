// Sala de espera: asientos, bots, modalidad, puntos y tiempo por decisión.
import { h, toast, dialog } from '../ui/index.js';
import { screen, back } from './context.js';
import { modePicker, targetPicker } from './pickers.js';

export function showLobby({ room, net, onLeave }) {
  const host = room.you === room.host, link = `${location.origin}${location.pathname}?sala=${room.code}`;
  const copy = async () => { try { await navigator.clipboard.writeText(link); toast('Enlace copiado.'); } catch { dialog('Enlace de la sala', () => h('input', { value: link, readonly: true, onfocus: e => e.target.select() })); } };
  screen(back(onLeave), h('h2', 'Sala ', h('span.code', room.code)), h('button', { onclick: copy }, 'Copiar enlace de invitación'),
    h('ul.seats', room.seats.map((s, i) => h('li', { style: { '--c': `var(--p${s.color})` } }, h('b', s.name), h('span', i === room.you ? 'tú' : s.kind === 'bot' ? (s.level === 'easy' ? 'bot fácil' : 'bot') : s.online ? (i === room.host ? 'anfitrión' : 'en la sala') : 'desconectado'),
      host && i !== room.you && h('button.ghost.small', { 'aria-label': `Quitar a ${s.name}`, onclick: () => net.send({ t: 'remove', seat: i }) }, 'Quitar')))),
    host && room.seats.length < 4 && h('div.acts', h('button', { onclick: () => net.send({ t: 'addBot' }) }, 'Añadir bot'), h('button', { onclick: () => net.send({ t: 'addBot', level: 'easy' }) }, 'Añadir bot fácil')),
    modePicker(room.options.mode, mode => net.send({ t: 'options', mode }), !host),
    targetPicker(room.options.target, target => net.send({ t: 'options', target }), !host),
    h('fieldset.pick', { disabled: !host }, h('legend', 'Tiempo por decisión'), [[45, '45 s'], [90, '90 s'], [180, '3 min'], [0, 'Sin límite']].map(([n, t]) => h('button', { type: 'button', 'aria-pressed': String(n === room.options.turnLimit), onclick: () => net.send({ t: 'options', turnLimit: n }) }, t))),
    host ? h('button.primary', { disabled: room.seats.length < 2, onclick: () => net.send({ t: 'start' }) }, room.seats.length < 2 ? 'Falta al menos un jugador' : 'Empezar partida') : h('p.note', `Esperando a que ${room.seats[room.host].name} empiece la partida.`));
}
