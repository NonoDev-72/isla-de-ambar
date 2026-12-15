// Pistas del mar: qué jugada propone el bot y cómo se explica.
import { RES_NAME } from '../../../../shared/core/resources.ts';
import type { Action, Res } from '../../../../shared/core/types.ts';
import type { Game } from '../../game/controller.ts';
import { BUILD, ORDER_POINTS } from '../../../../shared/modes/tides/constants.ts';
import { NEAR } from '../../../../shared/modes/tides/chart.ts';
import { resAt, bankRate } from '../../../../shared/modes/tides/queries.ts';
import { EFFECT } from './text.ts';

const low = (r: Res) => RES_NAME[r].toLowerCase();

export function describe(game: Game, a: Action): string | undefined {
  const v = game.view;
  if (a.type === 'place') return v.setup.last === null ? `Prueba aquí: da ${low(resAt(v.hexes[a.at])!)} con un ${v.hexes[a.at].num}.` : 'Bota el barco aquí: es buena salida al mar.';
  if (a.type === 'sail') { const fog = NEAR[a.at].some(n => v.hexes[n].fog), port = NEAR[a.at].some(n => v.hexes[n].kind === 'port'); return fog ? 'Navega hasta aquí: descubrirás tierra y ganarás recursos.' : port ? 'Navega hasta este puerto para poder entregar su encargo.' : 'Navega hacia aquí: te acerca a tu próximo objetivo.'; }
  if (a.type === 'fish') return `Pesca ${low(a.res)}: es lo que más te ayuda ahora.`;
  if (a.type === 'deliver') return `Entrega el encargo: son ${ORDER_POINTS} puntos seguros.`;
  if (a.type === 'board') return 'Aborda al corsario: tienes buenas opciones y recuperas su botín.';
  if (a.type === 'build') return `Construye: ${BUILD[a.piece as keyof typeof BUILD].name}. ${EFFECT[a.piece]}.`;
  if (a.type === 'bankTrade') return `Cambia ${bankRate(v, v.you)} de ${low(a.give)} por 1 de ${low(a.want)} en el banco.`;
}

export function hint(_game: Game, a: Action) {
  const mode = a.type === 'build' ? { kind: a.piece } : a.type === 'sail' ? { kind: 'sail', ship: a.ship, card: true } : null;
  return { mode, spot: a.at };
}
