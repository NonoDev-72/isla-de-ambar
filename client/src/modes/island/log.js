// Cómo se narra cada suceso de la isla en la crónica.
import { chip, plural } from '../../ui/index.js';
import { CARDS } from '../../../../shared/modes/island/constants.js';

export const logLines = (e, N) => ({
  build: () => [N(e.p), ` construye ${{ road: 'un camino', settlement: 'un poblado', city: 'una villa', lighthouse: 'un faro' }[e.type]}`],
  roll: () => [N(e.p), ` saca ${e.v[0]} + ${e.v[1]} = ${e.v[0] + e.v[1]}`],
  nudge: () => [N(e.p), ` pule el destino: ahora suma ${e.v[0] + e.v[1]}`],
  seven: () => ['Sale un 7: se mueve el Encapuchado'],
  discard: () => [N(e.p), ` descarta ${plural(e.n, 'recurso', 'recursos')}`],
  raider: () => [N(e.p), ' mueve al Encapuchado'],
  steal: () => [N(e.p), ' roba ', e.res ? chip(e.res, 1) : '1 recurso', ' a ', N(e.from)],
  offering: () => [N(e.p), ` hace su ${['1.ª', '2.ª', '3.ª'][e.n - 1]} ofrenda en la laguna`],
  bribe: () => [N(e.p), ' soborna al Encapuchado, que vuelve a la laguna'],
  buyCard: () => [N(e.p), ' compra una carta de expedición'],
  playCard: () => [N(e.p), ` juega ${CARDS[e.card].name}`],
  route: () => [N(e.p), ` logra la Gran Ruta (${e.n})`],
  guard: () => [N(e.p), ' logra la Guardia de la Isla'],
});
