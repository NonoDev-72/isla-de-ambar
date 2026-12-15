// Diálogos de la isla: elegir un recurso.
import { RES_NAME } from '../../../../shared/core/resources.ts';
import type { Res } from '../../../../shared/core/types.ts';
import { Chip } from '../../ui/Chip.tsx';
import type { Game } from '../../game/controller.ts';

export function pickResource(game: Game, done: (r: Res) => void) {
  game.open('Elige un recurso', close => (
    <div className="choices">
      {game.variant.resources(game.view).map(r => <button key={r} disabled={game.view.bank && !game.view.bank[r]} onClick={() => { close(); done(r); }}><Chip res={r} />{RES_NAME[r]}</button>)}
    </div>
  ));
}
