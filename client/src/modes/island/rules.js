// Reglas y tabla de costes de la clásica y de Isla de Ámbar.
import { h, icon, bagChips, chip, dialog } from '../../ui/index.js';
import { MODES } from '../../../../shared/modes/catalog.js';
import { TERRAIN_RES } from '../../../../shared/core/resources.js';
import { costs, CARDS, OFFERING_COST, PIECES, ROUTE_MIN, GUARD_MIN, HAND_LIMIT, HAND_KEEP } from '../../../../shared/modes/island/constants.js';
import { TERRAIN_INFO } from '../../assets3d/index.js';

const ROWS = [
  ['road', 'Camino', 'Une tus poblados y abre paso'],
  ['settlement', 'Poblado', '1 punto · 1 recurso por casilla'],
  ['city', 'Villa', '2 puntos · 2 recursos por casilla'],
  ['lighthouse', 'Faro', '2 puntos · solo en la costa · banco a 3:1 y sin Encapuchado en sus casillas'],
  ['card', 'Expedición', 'Roba una carta'],
];
export const costTable = (target, mode) => h('div.costs',
  ROWS.map(([k, name, text]) => h('div.cost', icon(k, 'big'), h('div', h('b', name), h('small', text)), h('span.chips', bagChips(costs({ mode })[k])))),
  mode !== 'classic' && h('div.cost', icon('offering', 'big'), h('div', h('b', 'Ofrenda'), h('small', '1 punto · hasta 3 por partida')), h('span.chips', OFFERING_COST.map(n => chip('amber', n)))),
  target && h('p.note', `Gana quien llegue a ${target} puntos en su turno.`));

export function showRules(target = 12, mode = 'amber') {
  const amber = mode !== 'classic';
  dialog(`Cómo se juega · ${MODES[mode].name}`, () => h('div.rules',
    h('p', `Sois familias recién llegadas a una isla con una laguna en el centro. Gana la primera que reúna ${target} puntos de prestigio durante su turno.`),
    h('h3', 'Empezar'),
    h('p', `Por turnos, cada familia funda un poblado con un camino; después, en orden inverso, otro más. El segundo poblado entrega un recurso de cada casilla que toca.${amber ? ' Todas empiezan con 1 de ámbar.' : ''} Entre dos poblados tiene que haber siempre al menos un cruce libre.`),
    h('h3', 'Tu turno'),
    h('ol',
      h('li', h('b', 'Tira los dados.'), ' Las casillas con esa suma dan recursos a quien tenga construcciones en sus cruces.'),
      amber && h('li', h('b', 'Pule el destino.'), ' Si quieres, paga 1 de ámbar para subir o bajar en 1 el resultado antes de que cuente.'),
      h('li', h('b', 'Actúa.'), ` Construye, comercia${amber ? ', haz ofrendas' : ''} y juega una carta, en el orden que prefieras.`)),
    h('h3', 'Terrenos'),
    h('div.terrains', Object.entries(TERRAIN_RES).filter(([, r]) => amber || r !== 'amber').map(([t, r]) => h('span', chip(r), TERRAIN_INFO[t].nombre)), !amber && h('span', 'El desierto no produce')),
    h('h3', 'Costes'), costTable(null, mode),
    h('h3', 'El Encapuchado'),
    h('p', `Empieza en la laguna. Con un 7, quien tenga más de ${HAND_LIMIT} recursos descarta hasta quedarse con ${HAND_KEEP}, y quien tiró mueve al Encapuchado: bloquea esa casilla y roba un recurso a un vecino.${amber ? ' Si está en tus tierras, en tu turno puedes pagarle 1 de ámbar para que vuelva a la laguna.' : ''} Nunca entra en casillas con un faro.`),
    h('h3', 'Comercio'),
    h('p', 'El banco cambia 4 recursos iguales por 1. En un muelle 3:1 o con un faro, 3 por 1. En un muelle con símbolo, 2 de ese recurso por 1. También puedes proponer tratos al resto.'),
    h('h3', 'Títulos (2 puntos cada uno)'),
    h('p', h('b', 'Gran Ruta: '), `la ruta continua más larga, de ${ROUTE_MIN} caminos o más. Una construcción rival la corta. `, h('b', 'Guardia de la Isla: '), `quien más Vigías haya jugado, a partir de ${GUARD_MIN}.`),
    h('h3', 'Cartas de expedición'),
    h('p', 'Se juega una por turno, nunca el mismo turno en que se compra.'),
    h('dl', Object.entries(CARDS).filter(([k]) => amber || k !== 'tide').flatMap(([, c]) => [h('dt', `${c.name} ×${c.n}`), h('dd', c.text)])),
    h('p.note', `Piezas por familia: ${PIECES.road} caminos, ${PIECES.settlement} poblados, ${PIECES.city} villas y ${PIECES.lighthouse} faros.`),
  ), { cls: 'wide' });
}
