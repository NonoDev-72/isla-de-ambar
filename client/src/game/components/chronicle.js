// Crónica de la partida y chat. Las líneas comunes se narran aquí; cada modalidad añade las suyas.
import { h, chip, bagChips, toast } from '../../ui/index.js';
import { renderToolbar } from './toolbar.js';

export function buildChronicle(game) {
  const chat = game.onChat && h('form.chat', { onsubmit: e => { e.preventDefault(); const i = e.target.elements.text; if (i.value.trim()) game.onChat(i.value); i.value = ''; } },
    h('input', { name: 'text', maxlength: 200, placeholder: 'Escribe a la mesa', 'aria-label': 'Mensaje', autocomplete: 'off' }), h('button', 'Enviar'));
  return h('section.side', { 'aria-label': 'Crónica' }, game.el.log, chat);
}

export function writeLog(game, e, v) {
  const N = p => h('b', { style: { '--c': `var(--p${game.colors(p)})` } }, v.players[p].name);
  const lines = {
    gain: () => [N(e.p), ' recibe ', bagChips(e.got)],
    bankTrade: () => [N(e.p), ' cambia con el banco ', chip(e.give, e.n), ' por ', chip(e.want, 1)],
    offer: () => [N(e.p), ' ofrece ', bagChips(e.give), ' por ', bagChips(e.want)],
    trade: () => [N(e.p), ' cierra un trato con ', N(e.with)],
    win: () => [N(e.p), ' gana la partida'],
    turn: () => null,
    ...game.variant.logLines(e, N, v),
  };
  const L = lines[e.t]?.();
  if (L) addLine(game, h(`p${e.t === 'roll' ? '.sep' : ''}`, L));
}

function addLine(game, node) {
  const l = game.el.log; l.append(node);
  while (l.children.length > 120) l.firstChild.remove();
  l.scrollTop = l.scrollHeight;
}

export function addChatLine(game, { from, text }) {
  addLine(game, h('p.msg', h('b', { style: { '--c': `var(--p${game.colors(from)})` } }, game.view.players[from].name), ` ${text}`));
  if (!game.chatOpen) { game.unread++; renderToolbar(game); toast(`${game.view.players[from].name}: ${text}`); }
}
