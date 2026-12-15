// Contadores + y − por recurso, para descartar o proponer tratos.
import { RES_NAME, total } from '../../../../shared/core/resources.ts';
import type { Bag, Res } from '../../../../shared/core/types.ts';
import { Chip } from '../../ui/Chip.tsx';
import type { Game } from '../controller.ts';

/** Edita `bag` en el sitio y llama a `redraw` tras cada cambio. */
export function Steppers({ game, bag, max, redraw, cap = Infinity }: { game: Game; bag: Bag; max: (r: Res) => number; redraw: () => void; cap?: number }) {
  const step = (r: Res, d: number) => { bag[r] += d; redraw(); };
  return (
    <div className="steppers">
      {game.variant.resources(game.view).map(r => (
        <div key={r}>
          <Chip res={r} /><span>{RES_NAME[r]}</span>
          <button className="small" disabled={!bag[r]} aria-label={`Quitar ${RES_NAME[r]}`} onClick={() => step(r, -1)}>−</button><b>{bag[r]}</b>
          <button className="small" disabled={bag[r] >= max(r) || total(bag) >= cap} aria-label={`Añadir ${RES_NAME[r]}`} onClick={() => step(r, 1)}>+</button>
        </div>
      ))}
    </div>
  );
}
