// Marcadores, ficha y desglose final de cada jugador de la isla.
import { h, icon, plural } from '../../ui/index.js';
import { count } from '../../../../shared/modes/island/queries.js';
import { isClassic, ROUTE_MIN } from '../../../../shared/modes/island/constants.js';

export const stats = (game, p, i, v) => [
  h('span', { title: 'Cartas de expedición' }, icon('card'), String(p.cardCount)),
  h(`span${v.guard === i ? '.title' : ''}`, { title: v.guard === i ? 'Guardia de la Isla: 2 puntos' : 'Vigías jugados' }, icon('shield'), String(p.lookouts)),
  h(`span${v.route === i ? '.title' : ''}`, { title: v.route === i ? 'Gran Ruta: 2 puntos' : 'Ruta más larga' }, icon('road'), String(p.route)),
  !isClassic(v) && h('span', { title: 'Ofrendas' }, icon('offering'), String(p.offerings))];

export function playerFacts(game, i, row) {
  const v = game.view, p = v.players[i];
  return [
    row('star', 'Puntos de prestigio', `${p.points} de ${v.target}`, i === v.you ? 'Incluye tus Reliquias secretas' : 'Sin contar posibles Reliquias secretas'),
    row('hand', 'Recursos', p.handCount, p.handCount > 8 ? 'Más de 8: tendrá que descartar si sale un 7' : 'Con más de 8 se descarta al salir un 7'),
    row('card', 'Cartas de expedición', p.cardCount, 'Sin jugar todavía'),
    row('shield', 'Vigías jugados', p.lookouts, v.guard === i ? 'Tiene la Guardia de la Isla: 2 puntos' : 'Desde 3, quien más tenga gana 2 puntos'),
    row('road', 'Ruta más larga', p.route, v.route === i ? 'Tiene la Gran Ruta: 2 puntos' : `Desde ${ROUTE_MIN}, la más larga gana 2 puntos`),
    !isClassic(v) && row('offering', 'Ofrendas', `${p.offerings} de 3`, '1 punto cada una'),
    h('p.note', `En el tablero: ${plural(count(v, i, 'settlement'), 'poblado', 'poblados')}, ${plural(count(v, i, 'city'), 'villa', 'villas')} y ${plural(count(v, i, 'lighthouse'), 'faro', 'faros')}.`)];
}

export function tally(game, i) {
  const v = game.view, p = v.players[i];
  return { Poblados: count(v, i, 'settlement'), Villas: count(v, i, 'city') * 2, Faros: count(v, i, 'lighthouse') * 2, ...(isClassic(v) ? {} : { Ofrendas: p.offerings }), Títulos: (v.route === i ? 2 : 0) + (v.guard === i ? 2 : 0), Reliquias: p.cards.filter(c => c.type === 'relic').length };
}
