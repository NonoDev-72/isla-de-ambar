// Etiqueta sobre el tablero de la isla: qué es cada casilla, muelle o sitio elegible.
import { RES_NAME, TERRAIN_RES } from '../../../../shared/core/resources.ts';
import type { Res } from '../../../../shared/core/types.ts';
import { getBoard, PIPS } from '../../../../shared/modes/island/board.ts';
import { produces } from '../../../../shared/modes/island/constants.ts';
import { yieldFor } from '../../../../shared/modes/island/queries.ts';
import { Chip, Chips } from '../../ui/Chip.tsx';
import { plural, list } from '../../ui/text.ts';
import type { Game } from '../../game/controller.ts';
import type { Spot } from '../../types.ts';
import { terrainName } from '../terrain.ts';

const low = (r: Res) => RES_NAME[r].toLowerCase();

export function tipContent(game: Game, i: Spot) {
  const v = game.view, b = getBoard(v.seed), me = v.you;
  const odds = (n: number) => `sale en ${plural(PIPS[n], 'tirada', 'tiradas')} de cada 36`;
  const owners = (t: { verts: number[] }): number[] => [...new Set(t.verts.map(x => v.buildings[x]?.p).filter((p): p is number => p !== undefined))];
  const site = (x: number) => <div className="yield">{b.verts[x].tiles.filter(t => produces(v, b.tiles[t])).map(t => <span key={t}><Chip res={TERRAIN_RES[b.tiles[t].terrain]} /><b>{b.tiles[t].num}</b></span>)}</div>;
  if (i.type === 'lagoon') return <><b>Laguna</b><p>Aquí se hacen las ofrendas de ámbar. El Encapuchado empieza en ella y vuelve cuando lo sobornan.</p></>;
  if (i.type === 'harbor') {
    const r = b.harbors[i.id].res;
    return <><b>{r ? `Muelle de ${low(r)}` : 'Muelle general'}</b><p>{r ? `Con una construcción en él, cambias 2 de ${low(r)} por 1 de lo que quieras.` : 'Con una construcción en él, cambias 3 recursos iguales por 1.'}</p></>;
  }
  if (i.type === 'tile') {
    const t = b.tiles[i.id], who = owners(t);
    if (!produces(v, t)) return <><b>Desierto</b><p>No produce nada en esta modalidad.</p></>;
    return <>
      <b>{terrainName(t.terrain)} <Chip res={TERRAIN_RES[t.terrain]} /></b>
      <p>{`Da ${low(TERRAIN_RES[t.terrain])} con un ${t.num}: ${odds(t.num)}.`}</p>
      {t.id === v.raider ? <p className="warn">Bloqueada por el Encapuchado.</p> : <p>{who.length ? `Produce para ${list(who.map(p => p === me ? 'ti' : v.players[p].name))}.` : 'Nadie construye aquí todavía.'}</p>}
    </>;
  }
  const kind = v.phase === 'setup' ? (v.setup.last === null ? 'settlement' : 'road') : v.phase === 'raider' ? 'raider' : game.mode?.kind;
  if (kind === 'settlement') {
    const q = b.verts[i.id], power = [...new Set(q.tiles.map(t => b.tiles[t]).filter(t => produces(v, t)).map(t => t.num))].reduce((n, k) => n + PIPS[k], 0);
    return <>
      <b>{power >= 11 ? 'Muy buen sitio' : power >= 8 ? 'Buen sitio' : 'Sitio que produce poco'}</b>{site(i.id)}<p>{`Cobras en ${power} de cada 36 tiradas.`}</p>
      {q.harbor !== undefined && <p>{q.harbor ? `Con muelle: 2 de ${low(q.harbor)} por 1.` : 'Con muelle: 3 iguales por 1.'}</p>}
    </>;
  }
  if (kind === 'city') return <><b>Pasa a producir el doble</b>{site(i.id)}<p>+1 punto</p></>;
  if (kind === 'lighthouse') return <><b>Faro en la costa</b><p>+1 punto, banco a 3:1 y casillas protegidas. Sigue produciendo 1.</p></>;
  if (kind === 'road' || kind === 'shortcut') {
    const e = b.edges[i.id], free = [e.a, e.b].find(x => !v.buildings[x] && b.verts[x].adj.every((y: number) => !v.buildings[y]));
    return <><b>{free !== undefined ? 'Lleva a un sitio para fundar' : 'Alarga tu ruta'}</b>{free !== undefined ? site(free) : <p>{`Tu ruta más larga mide ${v.players[me].route}.`}</p>}</>;
  }
  const t = b.tiles[i.id], who = owners(t);
  if (kind === 'season') {
    const y = yieldFor(v, null, i.id);
    return <><b>{terrainName(t.terrain)}</b>{who.length ? who.map(p => <p key={p}>{`${p === me ? 'Tú recibes' : `${v.players[p].name} recibe`} `}<Chips bag={y[p]} /></p>) : <p>Nadie recibiría nada.</p>}</>;
  }
  return <>
    <b>{`Bloquear ${terrainName(t.terrain)}${produces(v, t) ? ` ${t.num}` : ''}`}</b>
    <p>{produces(v, t) ? `Cobras 1 de ${low(TERRAIN_RES[t.terrain])} del banco.` : 'No cobras nada aquí.'}</p>
    {who.includes(me) && <p className="warn">Ojo: también bloquea tu producción.</p>}
  </>;
}
