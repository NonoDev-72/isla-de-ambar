// Cómo se narra cada suceso de la isla en la crónica.
import type { ReactNode } from 'react';
import { CARDS } from '../../../../shared/modes/island/constants.ts';
import { Chip } from '../../ui/Chip.tsx';
import type { LogEvent } from '../../types.ts';

const BUILT: Record<string, string> = { road: 'un camino', settlement: 'un poblado', city: 'una villa', lighthouse: 'un faro' };

export const logLines = (e: LogEvent, N: (p: number) => ReactNode): Record<string, () => ReactNode[] | null> => ({
  build: () => [N(e.p), ` construye ${BUILT[e.type]}`],
  roll: () => [N(e.p), ` saca ${e.v[0]} + ${e.v[1]} = ${e.v[0] + e.v[1]}`],
  nudge: () => [N(e.p), ` pule el destino: ahora suma ${e.v[0] + e.v[1]}`],
  seven: () => ['Sale un 7: se mueve el Encapuchado'],
  raider: () => [N(e.p), ' mueve al Encapuchado'],
  tribute: () => e.res ? [N(e.p), ' cobra de tributo ', <Chip res={e.res} n={1} />] : null,
  offering: () => [N(e.p), ` hace su ${['1.ª', '2.ª', '3.ª'][e.n - 1]} ofrenda en la laguna`],
  bribe: () => [N(e.p), ' soborna al Encapuchado, que vuelve a la laguna'],
  buyCard: () => [N(e.p), ' compra una carta de expedición'],
  playCard: () => [N(e.p), ` juega ${CARDS[e.card as keyof typeof CARDS].name}`],
  route: () => [N(e.p), ` logra la Gran Ruta (${e.n})`],
});
