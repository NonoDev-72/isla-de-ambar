// Cómo se narra cada suceso de la isla en la crónica.
import { chip } from '../../ui/index.js';
import { CARDS } from '../../../../shared/modes/island/constants.ts';

export const logLines = (e, N) => ({
  build: () => [N(e.p), ` construye ${{ road: 'un camino', settlement: 'un poblado', city: 'una villa', lighthouse: 'un faro' }[e.type]}`],
  roll: () => [N(e.p), ` saca ${e.v[0]} + ${e.v[1]} = ${e.v[0] + e.v[1]}`],
  nudge: () => [N(e.p), ` pule el destino: ahora suma ${e.v[0] + e.v[1]}`],
  seven: () => ['Sale un 7: se mueve el Encapuchado'],
  raider: () => [N(e.p), ' mueve al Encapuchado'],
  tribute: () => e.res ? [N(e.p), ' cobra de tributo ', chip(e.res, 1)] : null,
  offering: () => [N(e.p), ` hace su ${['1.ª', '2.ª', '3.ª'][e.n - 1]} ofrenda en la laguna`],
  bribe: () => [N(e.p), ' soborna al Encapuchado, que vuelve a la laguna'],
  buyCard: () => [N(e.p), ' compra una carta de expedición'],
  playCard: () => [N(e.p), ` juega ${CARDS[e.card].name}`],
  route: () => [N(e.p), ` logra la Gran Ruta (${e.n})`],
});
