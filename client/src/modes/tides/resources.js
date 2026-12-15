// Para qué sirve cada recurso y cómo conseguirlo en el mar.
import { h, icon, chip, list } from '../../ui/index.js';
import { RES_NAME, TERRAIN_RES } from '../../../../shared/core/resources.js';
import { BUILD } from '../../../../shared/modes/tides/constants.js';
import { resAt, bankRate } from '../../../../shared/modes/tides/queries.js';
import { TERRAIN_INFO } from '../../assets3d/index.js';

const low = r => RES_NAME[r].toLowerCase();

export function sources(game, r) {
  const v = game.view, own = v.hexes.filter(x => v.buildings[x.id]?.p === v.you && resAt(x) === r), free = v.hexes.filter(x => x.terrain && !v.buildings[x.id] && resAt(x) === r), rate = bankRate(v, v.you);
  return h('ul.ways', h('li', chip(r), own.length ? `Recoges ${low(r)} cuando el dado claro saca ${list([...new Set(own.map(x => x.num))].sort())}.` : `Aún no recoges ${low(r)}. ${free.length ? `Hay ${free.length === 1 ? 'una casilla libre' : `${free.length} casillas libres`} de ${TERRAIN_INFO[Object.keys(TERRAIN_RES).find(t => TERRAIN_RES[t] === r)].nombre}.` : 'Quizá haya bajo la niebla.'}`),
    h('li', icon('trade'), `El banco te da 1 por ${rate} iguales. También puedes proponer un trato.`), r !== 'amber' && h('li', icon('wave'), 'Si tu tirada no te da nada, puedes pescar 1.'), r === 'amber' && h('li', icon('corsair'), 'Cada corsario vencido da 1 de ámbar.'));
}

export const uses = (game, r) => [...Object.values(BUILD).filter(b => b.cost[r]).map(b => `${b.name} (${b.cost[r]})`), ...(r === 'grain' ? ['Abordar (1)'] : []), 'Encargos de los puertos'];
