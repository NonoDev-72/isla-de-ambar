// Reglas y tabla de costes de Mareas y Corsarios.

import { h, icon, bagChips, dialog } from '../../ui/index.js';
import { BUILD, ORDER_POINTS, BOARD_TARGET, HEAVY } from '../../../../shared/modes/tides/constants.js';
import { EFFECT } from './text.js';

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

export const buildTable = () => h('div.costs', Object.entries(BUILD).map(([k, b]) => h('div.cost', icon(k, 'big'), h('div', h('b', b.name), h('small', `${b.points ? `${b.points} ${b.points > 1 ? 'puntos' : 'punto'} · ` : ''}${EFFECT[k]} · máximo ${b.max}`)), h('span.chips', bagChips(b.cost)))));
