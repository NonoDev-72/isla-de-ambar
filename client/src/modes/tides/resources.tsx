// Para qué sirve cada recurso y cómo conseguirlo en el mar.
import { RES_NAME, TERRAIN_RES } from '../../../../shared/core/resources.ts';
import type { Res } from '../../../../shared/core/types.ts';
import { BUILD } from '../../../../shared/modes/tides/constants.ts';
import { resAt, bankRate } from '../../../../shared/modes/tides/queries.ts';
import type { Hex } from '../../../../shared/modes/tides/types.ts';
import { Icon } from '../../ui/icons.tsx';
import { Chip } from '../../ui/Chip.tsx';
import { list, low } from '../../ui/text.ts';
import type { Game } from '../../game/controller.ts';
import { terrainName } from '../terrain.ts';

const lowRes = (r: Res) => low(RES_NAME[r]);

export function sources(game: Game, r: Res) {
  const v = game.view, own: Hex[] = v.hexes.filter((x: Hex) => v.buildings[x.id]?.p === v.you && resAt(x) === r), free: Hex[] = v.hexes.filter((x: Hex) => x.terrain && !v.buildings[x.id] && resAt(x) === r), rate = bankRate(v, v.you);
  const terrain = Object.keys(TERRAIN_RES).find(t => TERRAIN_RES[t] === r)!;
  return (
    <ul className="ways">
      <li><Chip res={r} />{own.length ? `Recoges ${lowRes(r)} cuando el dado claro saca ${list([...new Set(own.map(x => String(x.num)))].sort())}.` : `Aún no recoges ${lowRes(r)}. ${free.length ? `Hay ${free.length === 1 ? 'una casilla libre' : `${free.length} casillas libres`} de ${terrainName(terrain)}.` : 'Quizá haya bajo la niebla.'}`}</li>
      <li><Icon name="trade" />{`El banco te da 1 por ${rate} iguales. También puedes proponer un trato.`}</li>
      {r !== 'amber' && <li><Icon name="wave" />Si tu tirada no te da nada, puedes pescar 1.</li>}
      {r === 'amber' && <li><Icon name="corsair" />Cada corsario vencido da 1 de ámbar.</li>}
    </ul>
  );
}

export const uses = (_game: Game, r: Res): string[] => [...Object.values(BUILD).filter(b => b.cost[r]).map(b => `${b.name} (${b.cost[r]})`), ...(r === 'grain' ? ['Abordar (1)'] : []), 'Encargos de los puertos'];
