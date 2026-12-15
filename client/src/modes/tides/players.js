// Marcadores, ficha y desglose final de cada jugador del mar.
import { h, icon } from '../../ui/index.js';
import { BUILD, ORDER_POINTS, HEAVY } from '../../../../shared/modes/tides/constants.ts';
import { pieces } from '../../../../shared/modes/tides/queries.ts';
import { EFFECT } from './text.js';

export const stats = (game, p, i, v) => [
  h('span', { title: 'Construcciones' }, icon('refuge'), String(Object.values(v.buildings).filter(b => b.p === i).length)), h('span', { title: 'Barcos' }, icon('ship'), String(pieces(v, i, 'ship'))),
  h('span', { title: 'Encargos entregados' }, icon('anchor'), String(p.orders)), h('span', { title: 'Corsarios vencidos' }, icon('corsair'), String(p.trophies))];

export function playerFacts(game, i, row) {
  const v = game.view, p = v.players[i];
  return [row('star', 'Puntos', `${p.points} de ${v.target}`, 'Todo está a la vista'),
    row('hand', 'Recursos', p.handCount, p.handCount > HEAVY ? `Más de ${HEAVY}: los corsarios le robarían 2` : 'Los corsarios persiguen a quien más lleva'),
    row('anchor', 'Encargos', p.orders, `${ORDER_POINTS} puntos cada uno`), row('corsair', 'Corsarios vencidos', p.trophies, '1 punto cada uno'),
    Object.entries(BUILD).map(([k, b]) => row(k, b.name, `${pieces(v, i, k)} de ${b.max}`, EFFECT[k]))];
}

export function tally(game, i) {
  const v = game.view, p = v.players[i], n = k => pieces(v, i, k) * BUILD[k].points;
  return { Refugios: n('refuge'), Haciendas: n('farm'), Lonjas: n('market'), Astilleros: n('shipyard'), Atalayas: n('watch'), Encargos: p.orders * ORDER_POINTS, Corsarios: p.trophies };
}
