// Cómo se narra cada suceso del mar en la crónica.
import type { ReactNode } from 'react';
import { ORDER_POINTS, TIDES } from '../../../../shared/modes/tides/constants.ts';
import type { LogEvent } from '../../types.ts';

const ART: Record<string, string> = { refuge: 'un refugio', farm: 'una hacienda', market: 'una lonja', shipyard: 'un astillero', watch: 'una atalaya', ship: 'una balandra' };

export const logLines = (e: LogEvent, N: (p: number) => ReactNode): Record<string, () => ReactNode[] | null> => ({
  roll: () => [N(e.p), ` saca ${e.v[0]}: producen las casillas ${e.v[0]}`],
  wind: () => [e.kind === 'corsairs' ? 'El viento empuja a los corsarios' : `${TIDES[e.tide].name}: los barcos avanzan ${TIDES[e.tide].range}`],
  build: () => [N(e.p), ` construye ${ART[e.type]}`],
  sail: () => [N(e.p), ' navega'], corsair: () => null,
  explore: () => [N(e.p), ` descubre ${e.n === 1 ? 'una casilla' : `${e.n} casillas`}`],
  plunder: () => ['Los corsarios roban ', `${e.n} a `, N(e.p)],
  board: () => [N(e.p), e.won ? ' vence a un corsario' : ' falla un abordaje'],
  deliver: () => [N(e.p), ` entrega un encargo: ${ORDER_POINTS} puntos`],
});
