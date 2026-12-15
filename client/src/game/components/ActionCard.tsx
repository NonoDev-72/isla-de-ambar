// Tarjeta de acción de la mano: clara si se puede usar ya, oscura si explica qué falta.
import { RES, RES_NAME } from '../../../../shared/core/resources.ts';
import type { Cost, Res } from '../../../../shared/core/types.ts';
import { Icon } from '../../ui/icons.tsx';
import { list } from '../../ui/text.ts';
import type { MakeAction } from '../../types.ts';
import type { Game } from '../controller.ts';
import { showHelp } from '../dialogs/Help.tsx';

const low = (r: Res) => RES_NAME[r].toLowerCase();

/** Recursos que faltan para pagar `cost`: [[recurso, cuántos]]. */
export const lacking = (game: Game, cost?: Cost | null): [Res, number][] => RES.filter(r => (cost?.[r] ?? 0) > game.hand[r]).map(r => [r, cost![r]! - game.hand[r]]);

/** Devuelve la función `action(k, etiqueta, coste, motivo, ejecutar, listo)` que usan las modalidades. */
export function makeAction(game: Game, free: boolean): MakeAction {
  const p = game.view.players[game.view.you];
  return (k, label, cost, why, run, ready0) => {
    const short = lacking(game, cost), lack = short.length ? `Falta ${list(short.map(([r, n]) => `${n} ${low(r)}`))}` : '';
    const status = !free ? (cost ? '' : 'En tu turno') : why || lack || (k === 'trade' ? 'Cambia lo que te sobra' : ready0 ?? '¡Listo!'), ready = free && !why && !lack;
    const explain = () => showHelp(game, k, (
      <div className="state">
        <p className={ready ? 'ok' : 'warn'}>{ready ? 'Puedes hacerlo ahora mismo.' : !free ? `${lack ? `${lack}. ` : ''}Se hace en tu turno, después de tirar los dados.` : `${why || lack}.`}</p>
        {!why && short.map(([r]) => <div key={r}>{game.variant.sources(game, r)}</div>)}
      </div>
    ));
    return (
      <div key={k} className={`action${ready ? ' ready' : ''}${game.mode?.kind === k ? ' on' : ''}`}>
        <button className="do" data-k={`b${k}`} aria-label={`${label}. ${status}`} onClick={ready ? run : explain}>
          <Icon name={k} size="big" />
          <span>
            <b>{label}</b>
            {cost && <span className="mini">{Object.entries(cost).flatMap(([r, n]) => Array.from({ length: n as number }, (_, i) => <i key={`${r}${i}`} className={`r-${r}${p.hand[r] > i ? '' : ' lack'}`}><Icon name={r} /></i>))}</span>}
            <small>{status}</small>
          </span>
        </button>
        <button className="q" data-k={`q${k}`} aria-label={`Ayuda: ${label}`} title={`Ayuda: ${label}`} onClick={explain}>?</button>
      </div>
    );
  };
}
