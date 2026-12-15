// Aviso de turno: qué toca ahora, los pasos, la ayuda, la pista y el reloj.
import { h, icon } from '../../ui/index.js';
import { currentPlayer } from '../../../../shared/core/turn.js';
import { showHelp } from '../dialogs/help.js';
import { askHint } from '../hints.js';

export function say(game, text) { game.el.prompt.replaceChildren(h('p.now', text)); }

export function renderPrompt(game) {
  const v = game.view, me = v.you, cur = currentPlayer(v), name = v.players[cur].name, sum = v.dice ? v.dice.v[0] + v.dice.v[1] : null;
  const btn = (k, text, onclick, cls = 'primary') => h(`button.${cls}`, { onclick, 'data-k': k }, text);
  const topic = game.variant.topic(game);
  const { text, extra, at, names } = game.variant.situation(game, v, btn, { me, cur, name, sum });
  const steps = cur === me && at !== undefined && h('ol.steps', names.map((s, i) => h(`li${i < at ? '.done' : i === at ? '.on' : ''}`, i < at ? icon('check') : h('i', String(i + 1)), s)));
  const aid = v.phase !== 'over' && h('div.aid',
    h('button.ghost.small', { 'data-k': 'why', onclick: () => showHelp(game, topic) }, '? Ayuda'),
    game.mine && !v.trade && !game.mode && v.phase !== 'discard' && v.phase !== 'roll' && h('button.ghost.small', { 'data-k': 'hint', onclick: () => askHint(game) }, icon('bulb'), 'Dame una pista'));
  game.el.prompt.classList.toggle('mine', game.mine);
  game.el.prompt.replaceChildren(...[steps,
    h('p.now', sum && v.phase === 'main' && !game.variant.noSum && h('span.sum', { title: `Dados: ${v.dice.v.join(' + ')}` }, String(sum)), text, h('span.clock')),
    game.guide && game.variant.help[topic]?.lead && v.phase !== 'over' && h('p.lead2', game.variant.help[topic].lead),
    game.variant.badge?.(game),
    game.hint && h('div.hint', icon('bulb', 'big'), h('p', game.hint.text), game.hint.run && h('button.primary.small', { 'data-k': 'dohint', onclick: game.hint.run }, game.hint.label ?? 'Hacerlo')),
    extra.length && h('div.acts', extra), aid].filter(Boolean));
  tick(game);
}

/** Cuenta atrás de la decisión, si la sala tiene tiempo límite. */
export function tick(game) {
  const c = game.el.prompt.querySelector('.clock'); if (!c || !game.view) return;
  const left = game.view.deadline ? Math.max(0, Math.ceil((game.view.deadline - Date.now() - game.offset) / 1000)) : null;
  c.textContent = left === null ? '' : `${left} s`;
  c.classList.toggle('late', left !== null && left <= 10);
}
