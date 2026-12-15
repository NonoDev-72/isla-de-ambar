// Etiqueta sobre el mapa: qué hay en cada casilla.
import { RES_NAME } from '../../../../shared/core/resources.ts';
import type { Res } from '../../../../shared/core/types.ts';
import { currentPlayer } from '../../../../shared/core/turn.ts';
import { BUILD, TIDES, ORDER_POINTS } from '../../../../shared/modes/tides/constants.ts';
import { NEAR } from '../../../../shared/modes/tides/chart.ts';
import { resAt } from '../../../../shared/modes/tides/queries.ts';
import type { Corsair, Hex, Port, Ship } from '../../../../shared/modes/tides/types.ts';
import { Chip, Chips } from '../../ui/Chip.tsx';
import type { Game } from '../../game/controller.ts';
import type { Spot } from '../../types.ts';
import { terrainName } from '../terrain.ts';
import { EFFECT } from './text.ts';

const low = (r: Res) => RES_NAME[r].toLowerCase();

export function tipContent(game: Game, i: Spot) {
  const v = game.view, x: Hex | undefined = v.hexes[i.id], me = v.you; if (!x) return <b>Mar abierto</b>;
  const who = (p: number) => p === me ? 'tuyo' : `de ${v.players[p].name}`, b = v.buildings[i.id], boat: Ship | undefined = v.ships.find((s: Ship) => s.at === i.id), c: (Corsair & { loot: number }) | undefined = v.corsairs.find((k: Corsair) => k.at === i.id);
  const land = () => <>
    <b>{terrainName(x.terrain!)} <Chip res={resAt(x)!} /></b>
    <p>{`Da ${low(resAt(x)!)} cuando el dado claro saca ${x.num}.`}</p>
  </>;
  if (i.type === 'mark') {
    const k = v.phase === 'setup' ? (v.setup.last === null ? 'refuge' : 'ship') : game.mode?.kind;
    if (k === 'refuge') return <>{land()}<p>+1 punto</p></>;
    if (k === 'pickShip') return <b>Mover este barco</b>;
    if (k === 'sail' || k === 'ship') {
      const near = NEAR[i.id], fog = near.filter(n => v.hexes[n].fog).length, port: Port | undefined = v.ports.find((p: Port) => near.includes(p.at)), foe = v.corsairs.some((q: Corsair) => near.includes(q.at)), free = near.filter(n => v.hexes[n].terrain && !v.buildings[n]).length;
      return <>
        <b>{k === 'sail' ? 'Navegar hasta aquí' : 'Botar aquí'}</b>
        {fog > 0 && <p>{`Descubres ${fog === 1 ? '1 casilla' : `${fog} casillas`} con niebla y ganas sus recursos.`}</p>}
        {port && <p>Podrás entregar: <Chips bag={port.order} /></p>}
        {foe && <p>Podrás abordar a un corsario.</p>}
        {free > 0 && <p>Podrás fundar en la costa de al lado.</p>}
        {!fog && !port && !foe && !free && <p>Mar abierto.</p>}
      </>;
    }
    return <><b>{`${BUILD[k as keyof typeof BUILD].name} aquí`}</b><p>{`${EFFECT[k!]}. +1 punto.`}</p><p>{`La casilla sigue dando ${low(resAt(x)!)}.`}</p></>;
  }
  if (c) return <><b>Corsario</b><p>{c.loot ? `Lleva ${c.loot === 1 ? '1 recurso robado' : `${c.loot} recursos robados`}.` : 'Bodega vacía.'}</p><p>Acerca un barco para abordarlo.</p></>;
  if (boat) return <><b>{`Balandra ${who(boat.p).replace('tuyo', 'tuya')}`}</b>{boat.p === me && currentPlayer(v) === me && v.phase === 'main' && <p>{boat.used ? 'Ya ha navegado este turno.' : 'Tócala para navegar.'}</p>}</>;
  if (x.kind === 'port') return <><b>Puerto</b><p>Pide <Chips bag={v.ports.find((p: Port) => p.at === i.id).order} /></p><p>{`Entrégalo con un barco al lado: +${ORDER_POINTS} puntos.`}</p></>;
  if (x.fog) return <><b>Tierra sin descubrir</b><p>Termina un movimiento a su lado para descubrirla y ganar 1 recurso.</p></>;
  if (x.kind === 'sea') return <><b>Mar</b><p>{`Los barcos avanzan ${TIDES[v.tide].range} casillas con esta marea.`}</p></>;
  return <>{land()}{b ? <p>{`${BUILD[b.type as keyof typeof BUILD].name} ${who(b.p)}. ${EFFECT[b.type]}.`}</p> : <p>Sin ocupar.</p>}</>;
}
