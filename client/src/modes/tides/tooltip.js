// Etiqueta sobre el mapa: qué hay en cada casilla.
import { h, chip, bagChips } from '../../ui/index.js';
import { RES_NAME } from '../../../../shared/core/resources.ts';
import { currentPlayer } from '../../../../shared/core/turn.ts';
import { BUILD, TIDES, ORDER_POINTS } from '../../../../shared/modes/tides/constants.ts';
import { NEAR } from '../../../../shared/modes/tides/chart.ts';
import { resAt } from '../../../../shared/modes/tides/queries.ts';
import { TERRAIN_INFO } from '../../assets3d/index.js';
import { EFFECT } from './text.js';

const low = r => RES_NAME[r].toLowerCase();

export function tipContent(game, i) {
  const v = game.view, x = v.hexes[i.id], me = v.you; if (!x) return [h('b', 'Mar abierto')];
  const who = p => p === me ? 'tuyo' : `de ${v.players[p].name}`, b = v.buildings[i.id], boat = v.ships.find(s => s.at === i.id), c = v.corsairs.find(k => k.at === i.id);
  const land = () => [h('b', TERRAIN_INFO[x.terrain].nombre, ' ', chip(resAt(x))), h('p', `Da ${low(resAt(x))} cuando el dado claro saca ${x.num}.`)];
  if (i.type === 'mark') {
    const k = v.phase === 'setup' ? (v.setup.last === null ? 'refuge' : 'ship') : game.mode?.kind;
    if (k === 'refuge') return [...land(), h('p', '+1 punto')];
    if (k === 'pickShip') return [h('b', 'Mover este barco')];
    if (k === 'sail' || k === 'ship') {
      const fog = NEAR[i.id].filter(n => v.hexes[n].fog).length, port = v.ports.find(p => NEAR[i.id].includes(p.at)), foe = v.corsairs.some(q => NEAR[i.id].includes(q.at)), free = NEAR[i.id].filter(n => v.hexes[n].terrain && !v.buildings[n]).length;
      return [h('b', k === 'sail' ? 'Navegar hasta aquí' : 'Botar aquí'), fog > 0 && h('p', `Descubres ${fog === 1 ? '1 casilla' : `${fog} casillas`} con niebla y ganas sus recursos.`), port && h('p', 'Podrás entregar: ', h('span.chips', bagChips(port.order))), foe && h('p', 'Podrás abordar a un corsario.'), free > 0 && h('p', 'Podrás fundar en la costa de al lado.'), !fog && !port && !foe && !free && h('p', 'Mar abierto.')];
    }
    return [h('b', `${BUILD[k].name} aquí`), h('p', `${EFFECT[k]}. +1 punto.`), h('p', `La casilla sigue dando ${low(resAt(x))}.`)];
  }
  if (c) return [h('b', 'Corsario'), h('p', c.loot ? `Lleva ${c.loot === 1 ? '1 recurso robado' : `${c.loot} recursos robados`}.` : 'Bodega vacía.'), h('p', 'Acerca un barco para abordarlo.')];
  if (boat) return [h('b', `Balandra ${who(boat.p).replace('tuyo', 'tuya')}`), boat.p === me && currentPlayer(v) === me && v.phase === 'main' && h('p', boat.used ? 'Ya ha navegado este turno.' : 'Tócala para navegar.')];
  if (x.kind === 'port') return [h('b', 'Puerto'), h('p', 'Pide ', h('span.chips', bagChips(v.ports.find(p => p.at === i.id).order))), h('p', `Entrégalo con un barco al lado: +${ORDER_POINTS} puntos.`)];
  if (x.fog) return [h('b', 'Tierra sin descubrir'), h('p', 'Termina un movimiento a su lado para descubrirla y ganar 1 recurso.')];
  if (x.kind === 'sea') return [h('b', 'Mar'), h('p', `Los barcos avanzan ${TIDES[v.tide].range} casillas con esta marea.`)];
  return [...land(), b ? h('p', `${BUILD[b.type].name} ${who(b.p)}. ${EFFECT[b.type]}.`) : h('p', 'Sin ocupar.')];
}
