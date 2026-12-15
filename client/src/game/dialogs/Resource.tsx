// Ficha de un recurso: para qué sirve y cómo conseguir más.
import { RES_NAME } from '../../../../shared/core/resources.ts';
import type { Res } from '../../../../shared/core/types.ts';
import { ResArt } from '../../ui/ResArt.tsx';
import { list } from '../../ui/text.ts';
import type { Game } from '../controller.ts';

export function showResource(game: Game, r: Res) {
  const uses = game.variant.uses(game, r);
  game.open(RES_NAME[r], () => (
    <div className="help">
      <div className="bigart"><ResArt res={r} /><b>{game.hand[r]}</b></div>
      <h3>Para qué sirve</h3><p>{`${list(uses)}.`}</p>
      <h3>Cómo conseguir más</h3>{game.variant.sources(game, r)}
    </div>
  ));
}
