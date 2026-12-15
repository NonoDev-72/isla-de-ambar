// Para qué sirve cada recurso y cómo conseguirlo en esta partida.
import { RES, RES_NAME, TERRAIN_RES } from '../../../../shared/core/resources.ts';
import type { Res } from '../../../../shared/core/types.ts';
import { getBoard } from '../../../../shared/modes/island/board.ts';
import { costs, PIECE_NAME } from '../../../../shared/modes/island/constants.ts';
import { bankRate } from '../../../../shared/modes/island/queries.ts';
import { Icon } from '../../ui/icons.tsx';
import { Chip } from '../../ui/Chip.tsx';
import { list, low } from '../../ui/text.ts';
import type { Game } from '../../game/controller.ts';
import { terrainName } from '../terrain.ts';

const TERRAIN_OF = Object.fromEntries(Object.entries(TERRAIN_RES).map(([t, r]) => [r, t]));
const lowRes = (r: Res) => low(RES_NAME[r]);

/** Cómo puede conseguir este jugador un recurso, con sus números reales. */
export function sources(game: Game, r: Res) {
  const v = game.view, me = v.you, b = getBoard(v.seed), terrain = TERRAIN_OF[r];
  const mine = b.tiles.filter(t => t.terrain === terrain && t.verts.some(x => v.buildings[x]?.p === me));
  const nums = [...new Set(mine.map(t => t.num))].sort((x, y) => x - y).map(String), all = [...new Set(b.tiles.filter(t => t.terrain === terrain).map(t => t.num))].sort((x, y) => x - y).map(String);
  const blocked = mine.some(t => t.id === v.raider), rates = RES.filter(x => x !== r && game.hand[x] >= bankRate(v, me, x));
  return (
    <ul className="ways">
      <li><Chip res={r} />{nums.length ? `Recibes ${lowRes(r)} cuando sale ${list(nums)}.` : `Aún no produces ${lowRes(r)}. La da ${terrainName(terrain)} (números ${list(all)}).`}</li>
      {blocked && <li><Icon name="bribe" />El Encapuchado bloquea una de esas casillas.</li>}
      <li><Icon name="trade" />{rates.length ? `Puedes cambiar ya con el banco ${list(rates.map(x => `${bankRate(v, me, x)} de ${lowRes(x)}`))} por 1.` : `El banco te da 1 por ${Math.min(...RES.filter(x => x !== r).map(x => bankRate(v, me, x)))} iguales, o puedes proponer un trato a la mesa.`}</li>
    </ul>
  );
}

export function uses(game: Game, r: Res): string[] {
  const out = Object.entries(costs(game.view)).filter(([, c]) => c[r]).map(([k, c]) => `${PIECE_NAME[k as keyof typeof PIECE_NAME] ?? 'Expedición'} (${c[r]})`);
  if (r === 'amber') out.push('Ofrendas (2, 3 y 4)', 'Pulir el destino (1)', 'Sobornar (1)');
  return out;
}
