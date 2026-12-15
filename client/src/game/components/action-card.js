// Tarjeta de acción de la mano: clara si se puede usar ya, oscura si explica qué falta.
import { h, icon, list } from '../../ui/index.js';
import { RES, RES_NAME } from '../../../../shared/core/resources.js';
import { showHelp } from '../dialogs/help.js';

const low = r => RES_NAME[r].toLowerCase();

/** Recursos que faltan para pagar `cost`: [[recurso, cuántos]]. */
export const lacking = (game, cost) => RES.filter(r => (cost?.[r] ?? 0) > game.hand[r]).map(r => [r, cost[r] - game.hand[r]]);

/** Devuelve la función `action(k, etiqueta, coste, motivo, ejecutar, listo)` que usan las modalidades. */
export function makeAction(game, free) {
  const p = game.view.players[game.view.you];
  return (k, label, cost, why, run, ready0) => {
    const short = lacking(game, cost), lack = short.length ? `Falta ${list(short.map(([r, n]) => `${n} ${low(r)}`))}` : '';
    const status = !free ? (cost ? '' : 'En tu turno') : why || lack || (k === 'trade' ? 'Cambia lo que te sobra' : ready0 ?? '¡Listo!'), ready = free && !why && !lack;
    const explain = () => showHelp(game, k, h('div.state', h(ready ? 'p.ok' : 'p.warn', ready ? 'Puedes hacerlo ahora mismo.' : !free ? `${lack ? `${lack}. ` : ''}Se hace en tu turno, después de tirar los dados.` : `${why || lack}.`), !why && short.map(([r]) => game.variant.sources(game, r))));
    return h(`div.action${ready ? '.ready' : ''}${game.mode?.kind === k ? '.on' : ''}`,
      h('button.do', { 'data-k': `b${k}`, 'aria-label': `${label}. ${status}`, onclick: ready ? run : explain },
        icon(k, 'big'), h('span', h('b', label), cost && h('span.mini', Object.entries(cost).flatMap(([r, n]) => Array(n).fill(0).map((_, i) => h(`i.r-${r}${p.hand[r] > i ? '' : '.lack'}`, icon(r))))), h('small', status))),
      h('button.q', { 'data-k': `q${k}`, 'aria-label': `Ayuda: ${label}`, title: `Ayuda: ${label}`, onclick: explain }, '?'));
  };
}
