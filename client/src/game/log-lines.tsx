// Crónica de la partida. Las líneas comunes se narran aquí; cada modalidad añade las suyas.
import { Fragment, type CSSProperties, type ReactNode } from 'react';
import { BagChips, Chip } from '../ui/Chip.tsx';
import type { LogEvent, View } from '../types.ts';
import type { Game } from './controller.ts';

export interface Line { id: number; cls: string; content: ReactNode }
let lineId = 0;

const Name = ({ game, p, v }: { game: Game; p: number; v: View }) => <b style={{ '--c': `var(--p${game.colors(p)})` } as CSSProperties}>{v.players[p].name}</b>;

/** La línea de crónica de un suceso, o null si no se cuenta. */
export function logLine(game: Game, e: LogEvent, v: View): Line | null {
  const N = (p: number) => <Name game={game} p={p} v={v} />;
  const lines: Record<string, () => ReactNode[] | null> = {
    gain: () => [N(e.p), ' recibe ', <BagChips bag={e.got} />],
    bankTrade: () => [N(e.p), ' cambia con el banco ', <Chip res={e.give} n={e.n} />, ' por ', <Chip res={e.want} n={1} />],
    tradeRefused: () => ['Nadie acepta el trato de ', N(e.p), '. No le quedan más ofertas.'],
    offer: () => [N(e.p), ' ofrece ', <BagChips bag={e.give} />, ' por ', <BagChips bag={e.want} />],
    trade: () => [N(e.p), ' cierra un trato con ', N(e.with)],
    win: () => [N(e.p), ' gana la partida'],
    turn: () => null,
    ...game.variant.logLines(e, N, v),
  };
  const parts = lines[e.t]?.();
  return parts ? { id: ++lineId, cls: e.t === 'roll' ? 'sep' : '', content: parts.map((x, i) => <Fragment key={i}>{x}</Fragment>) } : null;
}

export function chatLine(game: Game, { from, text }: { from: number; text: string }): Line {
  return { id: ++lineId, cls: 'msg', content: <><Name game={game} p={from} v={game.view} />{` ${text}`}</> };
}
