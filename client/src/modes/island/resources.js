// Para qué sirve cada recurso y cómo conseguirlo en esta partida.
import { h, icon, chip, list } from '../../ui/index.js';
import { RES, RES_NAME, TERRAIN_RES } from '../../../../shared/core/resources.ts';
import { getBoard } from '../../../../shared/modes/island/board.ts';
import { costs, PIECE_NAME } from '../../../../shared/modes/island/constants.ts';
import { bankRate } from '../../../../shared/modes/island/queries.ts';
import { TERRAIN_INFO } from '../../assets3d/index.js';

const low = r => RES_NAME[r].toLowerCase();
const TERRAIN_OF = Object.fromEntries(Object.entries(TERRAIN_RES).map(([t, r]) => [r, t]));

/** Cómo puede conseguir este jugador un recurso, con sus números reales. */
export function sources(game, r) {
  const v = game.view, me = v.you, b = getBoard(v.seed), terrain = TERRAIN_OF[r];
  const mine = b.tiles.filter(t => t.terrain === terrain && t.verts.some(x => v.buildings[x]?.p === me));
  const nums = [...new Set(mine.map(t => t.num))].sort((x, y) => x - y), all = [...new Set(b.tiles.filter(t => t.terrain === terrain).map(t => t.num))].sort((x, y) => x - y);
  const blocked = mine.some(t => t.id === v.raider), rates = RES.filter(x => x !== r && game.hand[x] >= bankRate(v, me, x));
  return h('ul.ways',
    h('li', chip(r), nums.length ? `Recibes ${low(r)} cuando sale ${list(nums)}.` : `Aún no produces ${low(r)}. La da ${TERRAIN_INFO[terrain].nombre} (números ${list(all)}).`),
    blocked && h('li', icon('bribe'), 'El Encapuchado bloquea una de esas casillas.'),
    h('li', icon('trade'), rates.length ? `Puedes cambiar ya con el banco ${list(rates.map(x => `${bankRate(v, me, x)} de ${low(x)}`))} por 1.` : `El banco te da 1 por ${Math.min(...RES.filter(x => x !== r).map(x => bankRate(v, me, x)))} iguales, o puedes proponer un trato a la mesa.`));
}

export function uses(game, r) {
  const list = Object.entries(costs(game.view)).filter(([, c]) => c[r]).map(([k, c]) => `${PIECE_NAME[k] ?? 'Expedición'} (${c[r]})`);
  if (r === 'amber') list.push('Ofrendas (2, 3 y 4)', 'Pulir el destino (1)', 'Sobornar (1)');
  return list;
}
