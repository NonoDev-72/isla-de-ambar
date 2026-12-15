// Ficha de recurso con cantidad opcional.
import { RES_NAME } from '../../../shared/core/resources.ts';
import type { Bag, Res } from '../../../shared/core/types.ts';
import { Icon } from './icons.tsx';

export function Chip({ res, n }: { res: Res; n?: number }) {
  return <span className={`chip r-${res}`} title={RES_NAME[res]} aria-label={`${n ?? ''} ${RES_NAME[res]}`}><Icon name={res} />{n !== undefined && <b>{n}</b>}</span>;
}

/** Una ficha por cada recurso con cantidad. */
export function BagChips({ bag }: { bag: Partial<Bag> }) {
  return <>{(Object.entries(bag) as [Res, number][]).filter(([, n]) => n).map(([r, n]) => <Chip key={r} res={r} n={n} />)}</>;
}

/** Fichas dentro de su contenedor `.chips`. */
export const Chips = ({ bag }: { bag: Partial<Bag> }) => <span className="chips"><BagChips bag={bag} /></span>;
