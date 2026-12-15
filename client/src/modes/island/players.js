// Marcadores, ficha y desglose final de cada jugador de la isla.
import { h, icon, plural } from '../../ui/index.js';
import { count } from '../../../../shared/modes/island/queries.ts';
import { ROUTE_MIN } from '../../../../shared/modes/island/constants.ts';

export const stats = (game, p, i, v) => [
  h('span', { title: 'Cartas de expedición' }, icon('card'), String(p.cardCount)),
  h(`span${v.route === i ? '.title' : ''}`, { title: v.route === i ? 'Gran Ruta: 2 puntos' : 'Ruta más larga' }, icon('road'), String(p.route)),
  h('span', { title: 'Ofrendas' }, icon('offering'), String(p.offerings))];

export function playerFacts(game, i, row) {
  const v = game.view, p = v.players[i];
  return [
    row('star', 'Puntos de prestigio', `${p.points} de ${v.target}`, 'Todo está a la vista'),
    row('hand', 'Recursos', p.handCount, 'Nadie pierde recursos por llevar muchos'),
    row('card', 'Cartas de expedición', p.cardCount, 'Sin jugar todavía'),
    row('road', 'Ruta más larga', p.route, v.route === i ? 'Tiene la Gran Ruta: 2 puntos' : `Desde ${ROUTE_MIN}, la más larga gana 2 puntos`),
    row('offering', 'Ofrendas', `${p.offerings} de 3`, '1 punto cada una'),
    h('p.note', `En el tablero: ${plural(count(v, i, 'settlement'), 'poblado', 'poblados')}, ${plural(count(v, i, 'city'), 'villa', 'villas')} y ${plural(count(v, i, 'lighthouse'), 'faro', 'faros')}.`)];
}

export function tally(game, i) {
  const v = game.view, p = v.players[i];
  return { Poblados: count(v, i, 'settlement'), Villas: count(v, i, 'city') * 2, Faros: count(v, i, 'lighthouse') * 2, Ofrendas: p.offerings, 'Gran Ruta': v.route === i ? 2 : 0 };
}
