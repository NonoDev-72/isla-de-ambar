// Pistas de la isla: qué jugada propone el bot y cómo se explica.
import { RES_NAME } from '../../../../shared/core/resources.js';
import { list } from '../../ui/index.js';
import { getBoard, PIPS } from '../../../../shared/modes/island/board.js';
import { CARDS, produces } from '../../../../shared/modes/island/constants.js';
import { bankRate } from '../../../../shared/modes/island/queries.js';

const low = r => RES_NAME[r].toLowerCase();

/** Cuánto rinde un cruce, en palabras. */
export function siteText(game, x) {
  const b = getBoard(game.view.seed), tiles = b.verts[x].tiles.map(t => b.tiles[t]).filter(t => produces(game.view, t));
  const odds = [...new Set(tiles.map(t => t.num))].reduce((n, k) => n + PIPS[k], 0);
  return `da ${list([...new Set(tiles.map(t => low(produces(game.view, t))))])} en ${odds} de cada 36 tiradas.`;
}

export function describe(game, a) {
  const v = game.view, N = i => v.players[i]?.name;
  if (a.type === 'place') return v.setup.last === null ? `Prueba aquí: ${siteText(game, a.at)}` : 'Este camino apunta hacia el mejor cruce libre cercano.';
  if (a.type === 'fate') { const s = v.dice.v[0] + v.dice.v[1]; return a.die == null ? `Deja el ${s}: cambiarlo no compensa el ámbar.` : `Cámbialo a ${s + a.delta}: te sale a cuenta.`; }
  if (a.type === 'raider') return `Llévalo a esa casilla${a.victim != null ? ` y roba a ${N(a.victim)}` : ''}: es donde más frena a tus rivales.`;
  if (a.type === 'build') return { road: 'Construye este camino para acercarte a un buen sitio.', settlement: `Funda aquí: ${a.piece === 'settlement' ? siteText(game, a.at) : ''}`, city: 'Convierte este poblado en villa: es de los que más produce.', lighthouse: 'Pon un faro aquí: ganas 1 punto más y mejores cambios con el banco.' }[a.piece];
  if (a.type === 'bankTrade') return `Cambia ${bankRate(v, v.you, a.give)} de ${low(a.give)} por 1 de ${low(a.want)} en el banco: te acerca a tu próxima construcción.`;
  if (a.type === 'playCard') return `Juega tu carta ${CARDS[a.card].name}. ${CARDS[a.card].text}`;
  return { offering: 'Haz una ofrenda: es 1 punto seguro.', buyCard: 'Compra una carta de expedición con lo que te sobra.', bribe: 'Soborna al Encapuchado: bloquea una casilla importante para ti.' }[a.type];
}

/** Qué casilla enfocar y si hay que entrar en modo construcción. */
export const hint = (game, a) => ({ mode: a.type === 'build' ? { kind: a.piece } : null, spot: a.at ?? (a.type === 'raider' ? a.tile : undefined) });
