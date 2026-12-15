// Etiqueta sobre el tablero de la isla: qué es cada casilla, muelle o sitio elegible.
import { h, chip, bagChips, plural, list } from '../../ui/index.js';
import { RES_NAME, TERRAIN_RES } from '../../../../shared/core/resources.js';
import { getBoard, PIPS } from '../../../../shared/modes/island/board.js';
import { isClassic, produces } from '../../../../shared/modes/island/constants.js';
import { victims, yieldFor } from '../../../../shared/modes/island/queries.js';
import { TERRAIN_INFO } from '../../assets3d/index.js';

const low = r => RES_NAME[r].toLowerCase();

export function tipContent(game, i) {
  const v = game.view, b = getBoard(v.seed), me = v.you;
  const odds = n => `sale en ${plural(PIPS[n], 'tirada', 'tiradas')} de cada 36`;
  const owners = t => [...new Set(t.verts.map(x => v.buildings[x]?.p).filter(p => p !== undefined))];
  const site = x => h('div.yield', b.verts[x].tiles.filter(t => produces(v, b.tiles[t])).map(t => h('span', chip(TERRAIN_RES[b.tiles[t].terrain]), h('b', String(b.tiles[t].num)))));
  if (i.type === 'lagoon') return [h('b', 'Laguna'), h('p', isClassic(v) ? 'El Encapuchado empieza aquí la partida.' : 'Aquí se hacen las ofrendas de ámbar. El Encapuchado vuelve a ella cuando lo sobornan.')];
  if (i.type === 'harbor') { const r = b.harbors[i.id].res; return [h('b', r ? `Muelle de ${low(r)}` : 'Muelle general'), h('p', r ? `Con una construcción en él, cambias 2 de ${low(r)} por 1 de lo que quieras.` : 'Con una construcción en él, cambias 3 recursos iguales por 1.')]; }
  if (i.type === 'tile') {
    const t = b.tiles[i.id], who = owners(t);
    if (!produces(v, t)) return [h('b', 'Desierto'), h('p', 'No produce nada en esta modalidad.')];
    return [h('b', TERRAIN_INFO[t.terrain].nombre, ' ', chip(TERRAIN_RES[t.terrain])), h('p', `Da ${low(TERRAIN_RES[t.terrain])} con un ${t.num}: ${odds(t.num)}.`),
      t.id === v.raider ? h('p.warn', 'Bloqueada por el Encapuchado.') : h('p', who.length ? `Produce para ${list(who.map(p => p === me ? 'ti' : v.players[p].name))}.` : 'Nadie construye aquí todavía.')];
  }
  const kind = v.phase === 'setup' ? (v.setup.last === null ? 'settlement' : 'road') : v.phase === 'raider' ? 'raider' : game.mode?.kind;
  if (kind === 'settlement') {
    const q = b.verts[i.id], power = [...new Set(q.tiles.map(t => b.tiles[t]).filter(t => produces(v, t)).map(t => t.num))].reduce((n, k) => n + PIPS[k], 0);
    return [h('b', power >= 11 ? 'Muy buen sitio' : power >= 8 ? 'Buen sitio' : 'Sitio que produce poco'), site(i.id), h('p', `Cobras en ${power} de cada 36 tiradas.`),
      q.harbor !== undefined && h('p', q.harbor ? `Con muelle: 2 de ${low(q.harbor)} por 1.` : 'Con muelle: 3 iguales por 1.')];
  }
  if (kind === 'city') return [h('b', 'Pasa a producir el doble'), site(i.id), h('p', '+1 punto')];
  if (kind === 'lighthouse') return [h('b', 'Faro en la costa'), h('p', '+1 punto, banco a 3:1 y casillas protegidas. Sigue produciendo 1.')];
  if (kind === 'road' || kind === 'shortcut') {
    const e = b.edges[i.id], free = [e.a, e.b].find(x => !v.buildings[x] && b.verts[x].adj.every(y => !v.buildings[y]));
    return [h('b', free !== undefined ? 'Lleva a un sitio para fundar' : 'Alarga tu ruta'), free !== undefined ? site(free) : h('p', `Tu ruta más larga mide ${v.players[me].route}.`)];
  }
  const t = b.tiles[i.id], who = owners(t);
  if (kind === 'season') { const y = yieldFor(v, null, i.id); return [h('b', TERRAIN_INFO[t.terrain].nombre), who.length ? who.map(p => h('p', `${p === me ? 'Tú recibes' : `${v.players[p].name} recibe`} `, h('span.chips', bagChips(y[p])))) : h('p', 'Nadie recibiría nada.')]; }
  const prey = victims(v, me, i.id);
  return [h('b', `Bloquear ${TERRAIN_INFO[t.terrain].nombre}${produces(v, t) ? ` ${t.num}` : ''}`), h('p', prey.length ? `Robas 1 recurso a ${list(prey.map(p => v.players[p].name)).replace(/ y ([^y]*)$/, ' o $1')}.` : 'No podrás robar a nadie aquí.'), who.includes(me) && h('p.warn', 'Ojo: también bloquea tu producción.')];
}
